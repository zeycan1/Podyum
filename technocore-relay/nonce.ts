/**
 * technocore-relay/nonce.ts
 *
 * TEK İŞİ: Technocore kuralı — "nonce, bu DID'in bu odada kullandığı
 * son nonce'tan büyük olmalı" — kuralını yerel olarak garanti etmek.
 * Son kullanılan nonce'u DB'de tutuyoruz; süreç yeniden başlasa bile
 * geriye düşmemek için Date.now() ile karşılaştırıp büyük olanı alıyoruz
 * (bilinen "aynı milisaniyede iki yazma" tuzağına karşı basit bir önlem).
 */

import { getDb } from "../storage/db";

const TABLE = "technocore_nonce";

export async function nextNonce(userId: string, room: string): Promise<number> {
  const key = `${userId}:${room}`;
  const last = (await getDb().get<number>(TABLE, key)) ?? 0;
  const next = Math.max(Date.now(), last + 1);
  await getDb().set<number>(TABLE, key, next);
  return next;
}
