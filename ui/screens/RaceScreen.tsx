"use client";

/**
 * ui/screens/RaceScreen.tsx
 *
 * TEK İŞİ: üç alt ekranı (BriefForm -> RaceTrack -> PodiumReveal) doğru
 * sırada göstermek ve aralarındaki state'i (seçilen kulvar, akan metinler,
 * sonuç) yönetmek.
 *
 * BİLİNÇLİ TASARIM KARARI: bu bileşen race-engine'i DOĞRUDAN import etmez.
 * runRace, providers'a gerçek API key'lerle ulaşması gereken, sunucu
 * tarafında çalışması gereken bir fonksiyon (secret key'ler client
 * bundle'ına asla girmemeli). Bu yüzden "onStartRace" prop'u olarak
 * dışarıdan enjekte ediliyor — gerçek projede bu prop'u dolduran şey
 * bir Next.js API route / server action olacak (ayrı bir modül, henüz
 * yapmadık). RaceScreen bunun içini bilmeden test edilebilir kalıyor.
 */

import { useState, useRef } from "react";
import type { TaskType, LaneLabel, LaneStreamChunk, RaceResult } from "../../core/types";
import { BriefForm } from "./BriefForm";
import { RaceTrack, type LaneViewState } from "./RaceTrack";
import { PodiumReveal } from "./PodiumReveal";

type ScreenPhase = "form" | "racing" | "revealed";

export interface RaceScreenProps {
  /** Sunucu tarafında runRace()'i tetikleyip chunk'ları onChunk ile,
   *  bitince RaceResult'ı döndüren fonksiyon. UI bunun implementasyonunu
   *  bilmiyor — sadece sözleşmeyi biliyor. */
  onStartRace: (
    prompt: string,
    taskType: TaskType,
    onChunk: (chunk: LaneStreamChunk) => void,
  ) => Promise<RaceResult>;
}

export function RaceScreen({ onStartRace }: RaceScreenProps) {
  const [phase, setPhase] = useState<ScreenPhase>("form");
  const [laneStates, setLaneStates] = useState<Record<LaneLabel, LaneViewState>>(
    {} as Record<LaneLabel, LaneViewState>,
  );
  const [pickedLane, setPickedLane] = useState<LaneLabel | null>(null);
  const resultRef = useRef<RaceResult | null>(null);

  function handleChunk(chunk: LaneStreamChunk) {
    setLaneStates((prev) => {
      const existing = prev[chunk.lane] ?? { lane: chunk.lane, text: "", done: false };
      return {
        ...prev,
        [chunk.lane]: {
          ...existing,
          text: existing.text + chunk.textDelta,
          done: chunk.done,
          errorMessage: chunk.errorMessage,
        },
      };
    });
  }

  async function handleSubmit(prompt: string, taskType: TaskType) {
    setPhase("racing");
    setLaneStates({} as Record<LaneLabel, LaneViewState>);
    setPickedLane(null);
    const result = await onStartRace(prompt, taskType, handleChunk);
    resultRef.current = result;
  }

  function handlePick(lane: LaneLabel) {
    setPickedLane(lane);
    // Kısa bir gecikme: kullanıcı seçimin "kayda geçtiğini" görsün,
    // sonra perde açılsın (prototipteki 700ms'lik geçişle aynı hissi verir).
    setTimeout(() => setPhase("revealed"), 700);
  }

  return (
    <div>
      {phase === "form" && <BriefForm onSubmit={handleSubmit} />}

      {phase !== "form" && (
        <RaceTrack
          lanes={Object.values(laneStates)}
          pickedLane={pickedLane}
          onPick={handlePick}
        />
      )}

      {phase === "revealed" && resultRef.current && pickedLane && (
        <PodiumReveal result={resultRef.current} selectedLane={pickedLane} />
      )}
    </div>
  );
}
