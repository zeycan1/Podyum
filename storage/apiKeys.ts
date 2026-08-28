/**
 * storage/apiKeys.ts
 *
 * TEK İŞİ: kullanıcının kendi sağladığı AI API key'lerini şifreli
 * saklamak ve gerektiğinde çözüp döndürmek. Şifreleme detayını bilmez
 * (encryption.ts'e devrediyor), DB detayını bilmez (db.ts'e devrediyor).
 */

import type { ProviderId } from "../core/types";
import { encrypt, decrypt, type EncryptedPayload } from "./encryption";
import { getDb } from "./db";

const TABLE = "api_keys";

function keyOf(userId: string, providerId: ProviderId): string {
  return `${userId}:${providerId}`;
}

export async function saveApiKey(
  userId: string,
  providerId: ProviderId,
  rawKey: string,
): Promise<void> {
  const payload = encrypt(rawKey);
  await getDb().set<EncryptedPayload>(TABLE, keyOf(userId, providerId), payload);
}

export async function getApiKey(
  userId: string,
  providerId: ProviderId,
): Promise<string | null> {
  const payload = await getDb().get<EncryptedPayload>(TABLE, keyOf(userId, providerId));
  return payload ? decrypt(payload) : null;
}

export async function deleteApiKey(userId: string, providerId: ProviderId): Promise<void> {
  await getDb().delete(TABLE, keyOf(userId, providerId));
}

/** race-engine'in ihtiyaç duyduğu { providerId: rawKey } map'ini üretir.
 *  Eksik bir key varsa o sağlayıcıyı map'e hiç eklemez —
 *  race-engine zaten eksik key'i kendi hata mesajıyla yakalıyor. */
export async function getApiKeysForRace(
  userId: string,
  providerIds: ProviderId[],
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    providerIds.map(async (id) => [id, await getApiKey(userId, id)] as const),
  );
  return Object.fromEntries(entries.filter(([, key]) => key !== null)) as Record<
    string,
    string
  >;
}
