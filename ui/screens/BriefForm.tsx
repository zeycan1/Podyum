"use client";

/**
 * ui/screens/BriefForm.tsx
 *
 * TEK İŞİ: kullanıcıdan görev metni + tipi almak, "Yarıştır" dendiğinde
 * onSubmit ile yukarı bildirmek. Race-engine'i, provider'ları, hiçbirini
 * bilmez — sadece bir form.
 */

import { useState } from "react";
import type { TaskType } from "../../core/types";
import "../styles/screens.css";

export interface BriefFormProps {
  onSubmit: (prompt: string, taskType: TaskType) => void;
  disabled?: boolean;
}

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: "text", label: "Metin" },
  { value: "code", label: "Kod" },
  { value: "analysis", label: "Analiz" },
  { value: "general", label: "Genel" },
];

export function BriefForm({ onSubmit, disabled }: BriefFormProps) {
  const [prompt, setPrompt] = useState("");
  const [taskType, setTaskType] = useState<TaskType>("general");

  function handleSubmit() {
    if (!prompt.trim()) return;
    onSubmit(prompt.trim(), taskType);
  }

  return (
    <div className="brief-form">
      <textarea
        className="brief-form__textarea"
        placeholder="Görevini yaz... ör: '30 yaş üstü kadınlara yönelik cilt bakım ürünü için Instagram reklam metni'"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        disabled={disabled}
      />
      <div className="brief-form__row">
        <select
          className="brief-form__select"
          value={taskType}
          onChange={(e) => setTaskType(e.target.value as TaskType)}
          disabled={disabled}
        >
          {TASK_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <button
          className="brief-form__submit"
          onClick={handleSubmit}
          disabled={disabled || !prompt.trim()}
        >
          Yarıştır
        </button>
      </div>
    </div>
  );
}
