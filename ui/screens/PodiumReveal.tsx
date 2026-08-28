"use client";

/**
 * ui/screens/PodiumReveal.tsx
 *
 * TEK İŞİ: yarış bittikten ve kullanıcı seçim yaptıktan SONRA çağrılır.
 * Model isimlerinin ekranda gösterildiği TEK yer burasıdır — bilerek.
 * Sıralama kuralı: kullanıcının seçtiği kulvar her zaman #1. Geri kalanlar
 * yanıt süresine (latencyMs) göre sıralanır — daha hızlı yanıt, daha
 * üst sıra. Bu basit bir varsayılan kural; ileride "hakem AI" modu
 * eklenirse buradaki sıralama mantığı değişecek, bileşenin geri kalanı
 * aynı kalacak.
 */

import type { RaceResult, LaneLabel } from "../../core/types";
import "../styles/screens.css";

export interface PodiumRevealProps {
  result: RaceResult;
  selectedLane: LaneLabel;
}

const RANK_LABELS = ["#1", "#2", "#3", "#4"];
const BAR_CLASSES = ["podium__bar--1", "podium__bar--2", "podium__bar--3", "podium__bar--4"];

export function PodiumReveal({ result, selectedLane }: PodiumRevealProps) {
  const others = result.assignments
    .filter((a) => a.lane !== selectedLane)
    .map((a) => ({
      assignment: a,
      output: result.outputs.find((o) => o.lane === a.lane),
    }))
    .sort((a, b) => (a.output?.latencyMs ?? 0) - (b.output?.latencyMs ?? 0));

  const selectedAssignment = result.assignments.find((a) => a.lane === selectedLane);
  const ranking = selectedAssignment ? [{ assignment: selectedAssignment, output: undefined }, ...others] : others;

  return (
    <div>
      <div className="podium">
        {ranking.map((entry, idx) => (
          <div className={`podium__bar ${BAR_CLASSES[idx]}`} key={entry.assignment.lane}>
            <div className="podium__rank">{RANK_LABELS[idx]}</div>
            <div className="podium__model">
              {entry.assignment.model.displayName}
              <br />
              <span style={{ opacity: 0.6, fontWeight: 400 }}>
                (Kulvar {entry.assignment.lane})
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="podium__note">
        Kör seçiminiz Kulvar {selectedLane} idi — perde açılınca{" "}
        {selectedAssignment?.model.displayName} olduğu ortaya çıktı.
      </div>
    </div>
  );
}
