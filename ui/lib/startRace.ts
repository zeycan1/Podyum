/**
 * ui/lib/startRace.ts
 *
 * TEK İŞİ: /api/race'e fetch atmak, SSE akışını ayrıştırıp RaceScreen'in
 * beklediği onStartRace sözleşmesine çevirmek. RaceScreen bu dosyanın
 * içini bilmez — sadece imzayı bilir (bkz. RaceScreen.tsx'teki
 * RaceScreenProps.onStartRace).
 */

import type { TaskType, LaneStreamChunk, RaceResult } from "../../core/types";

export function makeStartRace(userId: string) {
  return async function startRace(
    prompt: string,
    taskType: TaskType,
    onChunk: (chunk: LaneStreamChunk) => void,
  ): Promise<RaceResult> {
    const res = await fetch("/api/race", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, taskType, userId }),
    });

    if (!res.ok || !res.body) {
      throw new Error(`Yarış başlatılamadı: ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalResult: RaceResult | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";

      for (const raw of events) {
        const eventLine = raw.split("\n").find((l) => l.startsWith("event:"));
        const dataLine = raw.split("\n").find((l) => l.startsWith("data:"));
        if (!eventLine || !dataLine) continue;

        const eventName = eventLine.replace("event:", "").trim();
        const data = JSON.parse(dataLine.replace("data:", "").trim());

        if (eventName === "chunk") onChunk(data as LaneStreamChunk);
        if (eventName === "result") finalResult = data as RaceResult;
        if (eventName === "error") throw new Error(data.message);
      }
    }

    if (!finalResult) throw new Error("Sunucudan sonuç alınamadı.");
    return finalResult;
  };
}
