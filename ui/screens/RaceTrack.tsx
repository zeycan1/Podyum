"use client";

/**
 * ui/screens/RaceTrack.tsx
 *
 * TEK İŞİ: kulvarları ekranda göstermek, kullanıcı bir tanesini seçtiğinde
 * onPick ile yukarı bildirmek. BİLEREK model bilgisi almaz (sadece lane
 * label + akan metin) — kör test kuralı prop seviyesinde de korunuyor.
 * Perde açma işi PodiumReveal'e ait, burada değil.
 */

import type { LaneLabel } from "../../core/types";
import "../styles/screens.css";

export interface LaneViewState {
  lane: LaneLabel;
  text: string;
  done: boolean;
  errorMessage?: string;
}

export interface RaceTrackProps {
  lanes: LaneViewState[];
  pickedLane: LaneLabel | null;
  onPick: (lane: LaneLabel) => void;
}

export function RaceTrack({ lanes, pickedLane, onPick }: RaceTrackProps) {
  return (
    <div className="race-track">
      {lanes.map((laneState) => {
        const isPicked = pickedLane === laneState.lane;
        const isFaded = pickedLane !== null && !isPicked;
        const className = [
          "lane",
          isPicked ? "lane--picked" : "",
          isFaded ? "lane--faded" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div className={className} key={laneState.lane}>
            <div className="lane__head">
              <div className="lane__name">{laneState.lane}</div>
              <div className="lane__status">
                {laneState.errorMessage
                  ? "hata"
                  : laneState.done
                  ? "tamamlandı"
                  : "yazıyor…"}
              </div>
            </div>
            <div className="lane__body">
              {laneState.errorMessage ?? laneState.text}
            </div>
            <button
              className="lane__pick-btn"
              disabled={pickedLane !== null || !laneState.done}
              onClick={() => onPick(laneState.lane)}
            >
              Bu cevabı seç
            </button>
          </div>
        );
      })}
    </div>
  );
}
