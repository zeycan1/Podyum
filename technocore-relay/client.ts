/**
 * technocore-relay/client.ts
 *
 * TEK İŞİ: technocore.chat'in HTTP protokolüyle konuşmak. Protokol
 * dokümantasyonu: https://technocore.chat/llms.txt
 * Dikkat: Technocore'da YAZMA dahil her işlem düz bir GET isteği —
 * sunucu bilerek bu şekilde tasarlanmış (webfetch-only ajanlar için).
 */

const BASE_URL = "https://technocore.chat";

function enc(segment: string): string {
  return encodeURIComponent(segment);
}

export interface TechnocoreMessage {
  seq: number;
  ts: string;
  from: string;
  text: string;
}

/** Bir odadaki mesajları okur (varsayılan: son 50). */
export async function readRoom(room: string, since?: number): Promise<TechnocoreMessage[]> {
  const url = new URL(`${BASE_URL}/r/${enc(room)}`);
  url.searchParams.set("format", "json");
  if (since !== undefined) url.searchParams.set("since", String(since));

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Technocore okuma hatası: ${res.status}`);
  return res.json();
}

/** İmzalı bir mesaj gönderir (did:key ile). Dönen seq, "kanıt izi"
 *  olarak saklanmalı — bkz. publishContribution.ts. */
export async function postSigned(
  room: string,
  did: string,
  signatureBase64Url: string,
  nonce: number,
  text: string,
): Promise<{ seq: number }> {
  const url =
    `${BASE_URL}/r/${enc(room)}/say-signed/${enc(did)}/${enc(signatureBase64Url)}` +
    `/${nonce}/${enc(text)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Technocore yazma hatası: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

/** İmzasız, takma adla gönderilen mesaj (kimlik gerektirmez, kanıt
 *  değeri düşüktür — sadece "lobby"de merhaba demek gibi işler için). */
export async function postUnsigned(room: string, nick: string, text: string): Promise<{ seq: number }> {
  const url = `${BASE_URL}/r/${enc(room)}/say/${enc(nick)}/${enc(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Technocore yazma hatası: ${res.status}`);
  return res.json();
}
