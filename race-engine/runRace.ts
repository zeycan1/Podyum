/**
 * race-engine/runRace.ts
 *
 * TEK İŞİ: verilen kulvar atamalarını paralel çalıştırmak, her kulvardan
 * gelen metin parçalarını onChunk callback'iyle UI'a iletmek, ve yarış
 * bitince tam bir RaceResult döndürmek.
 *
 * Bu dosya providers/'ın İÇİNİ bilmez — sadece getProvider(id).stream()
 * çağırır. providers/ değişse bile burası değişmez.
 */

import type {
  Brief,
  LaneAssignment,
  LaneStreamChunk,
  LaneOutput,
  RaceResult,
} from "../core/types";
import { getProvider } from "../providers";

export interface RunRaceOptions {
  brief: Brief;
  assignments: LaneAssignment[];        // assignLanes()'ten gelir
  apiKeys: Record<string, string>;       // providerId -> kullanıcının kendi key'i
  onChunk: (chunk: LaneStreamChunk) => void;
  signal?: AbortSignal;
}

/** Tek bir kulvarı sonuna kadar çalıştırır, kulvarın LaneOutput'unu döndürür.
 *  Hata olursa fırlatmaz — errorMessage ile chunk gönderip boş çıktı döner,
 *  böylece bir modelin çökmesi diğer kulvarları etkilemez. */
async function runLane(
  assignment: LaneAssignment,
  brief: Brief,
  apiKey: string,
  onChunk: RunRaceOptions["onChunk"],
  signal?: AbortSignal,
): Promise<LaneOutput> {
  const start = performance.now();
  const provider = getProvider(assignment.model.providerId);
  let fullText = "";

  try {
    for await (const delta of provider.stream({
      apiKey,
      model: assignment.model.id,
      prompt: brief.prompt,
      signal,
    })) {
      fullText += delta;
      onChunk({ lane: assignment.lane, textDelta: delta, done: false });
    }
    onChunk({ lane: assignment.lane, textDelta: "", done: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bilinmeyen hata";
    onChunk({ lane: assignment.lane, textDelta: "", done: true, errorMessage: message });
  }

  return {
    lane: assignment.lane,
    fullText,
    latencyMs: Math.round(performance.now() - start),
  };
}

/** Tüm kulvarları aynı anda başlatır, hepsi bitince RaceResult üretir.
 *  assignments (hangi kulvarda hangi model olduğu) SONUÇTA dönüyor —
 *  UI bunu bilerek "revealedAt" set edilene kadar ekranda göstermemeli. */
export async function runRace(opts: RunRaceOptions): Promise<RaceResult> {
  const outputs = await Promise.all(
    opts.assignments.map((assignment) => {
      const apiKey = opts.apiKeys[assignment.model.providerId];
      if (!apiKey) {
        throw new Error(`${assignment.model.providerId} için API anahtarı eksik.`);
      }
      return runLane(assignment, opts.brief, apiKey, opts.onChunk, opts.signal);
    }),
  );

  return {
    briefId: opts.brief.id,
    assignments: opts.assignments,
    outputs,
    finishedAt: new Date().toISOString(),
  };
}
