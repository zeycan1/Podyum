/**
 * storage/raceHistory.ts
 *
 * TEK İŞİ: tamamlanmış yarışları (RaceResult) kaydetmek ve listelemek.
 * ui/screens/HistoryView bu dosyayı çağırır. stats/ modülü (v2)
 * winRate hesaplarken bu kayıtları okuyacak — henüz o modülü yapmadık
 * ama veri şekli (RaceResult) zaten core/types.ts'te hazır olduğu için
 * stats/ eklerken burası değişmeyecek.
 */

import type { RaceResult } from "../core/types";
import { getDb } from "./db";

const TABLE = "race_history";

function keyOf(userId: string, briefId: string): string {
  // zaman damgası prefix'te değil, finishedAt sort için ayrı tutulur;
  // listByPrefix zaten userId'ye göre filtreler.
  return `${userId}:${briefId}`;
}

export async function saveRaceResult(userId: string, result: RaceResult): Promise<void> {
  await getDb().set<RaceResult>(TABLE, keyOf(userId, result.briefId), result);
}

/** Kullanıcının tüm geçmiş yarışlarını, en yeniden en eskiye sıralı döner. */
export async function listRaceHistory(userId: string): Promise<RaceResult[]> {
  const results = await getDb().listByPrefix<RaceResult>(TABLE, `${userId}:`);
  return results.sort(
    (a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime(),
  );
}

/** Kullanıcının bir yarışı kör seçim yaptıktan sonra "perde açma" anını
 *  kaydetmesi için. selectedLane + revealedAt eklenmiş RaceResult'ı
 *  üzerine yazar. */
export async function markRevealed(
  userId: string,
  result: RaceResult,
  selectedLane: RaceResult["selectedLane"],
): Promise<void> {
  const updated: RaceResult = {
    ...result,
    selectedLane,
    revealedAt: new Date().toISOString(),
  };
  await saveRaceResult(userId, updated);
}
