/**
 * race-engine/assignLanes.ts
 *
 * TEK İŞİ: seçilen modelleri A/B/C/D kulvarlarına rastgele dağıtmak.
 * "Kör test" kuralı fiziksel olarak burada uygulanıyor — bu fonksiyonun
 * ürettiği eşleşme, perde açılana kadar UI katmanına asla gönderilmez
 * (bkz. race-engine/runRace.ts'te ayrılan public/private ayrımı).
 */

import type { ModelInfo, LaneAssignment, LaneLabel } from "../core/types";

const LANES: LaneLabel[] = ["A", "B", "C", "D"];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 2-4 model alır, her birine rastgele bir kulvar etiketi verir. */
export function assignLanes(models: ModelInfo[]): LaneAssignment[] {
  if (models.length < 2 || models.length > 4) {
    throw new Error("Yarış için 2 ile 4 arası model gerekir.");
  }
  const shuffledLabels = shuffle(LANES).slice(0, models.length);
  return models.map((model, i) => ({ lane: shuffledLabels[i], model }));
}
