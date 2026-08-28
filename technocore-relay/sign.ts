/**
 * technocore-relay/sign.ts
 *
 * TEK İŞİ: Technocore'un imza kuralını uygulamak — `<room>|<nonce>|<text>`
 * payload'ını Ed25519 ile imzalamak, base64url (padsız) döndürmek.
 * Ham private key byte'larından geçici bir KeyObject kurar, imzalar,
 * bırakır — hiçbir yerde saklamaz.
 */

import crypto from "crypto";

// Ed25519 private key'ler için sabit PKCS8 DER header'ı (16 byte).
// Node'un createPrivateKey'i ham 32 byte'ı doğrudan kabul etmediği için
// bu sabit header'ı önüne ekleyip "gerçek" bir DER anahtarı gibi sunuyoruz.
const PKCS8_ED25519_HEADER = Buffer.from("302e020100300506032b657004220420", "hex");

/** Technocore'un "single-line sweep" dediği normalizasyon: birden fazla
 *  boşluk/satır sonunu tek boşluğa indirir, baştan/sondan kırpar.
 *  İmzalanan bayt dizisi bu haliyle sunucuya giden metinle birebir
 *  eşleşmeli, yoksa imza doğrulaması başarısız olur. */
export function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function toKeyObject(rawPrivateKey: Buffer): crypto.KeyObject {
  const der = Buffer.concat([PKCS8_ED25519_HEADER, rawPrivateKey]);
  return crypto.createPrivateKey({ key: der, format: "der", type: "pkcs8" });
}

/** `room|nonce|normalized-text` payload'ını imzalar. */
export function signMessage(
  rawPrivateKey: Buffer,
  room: string,
  nonce: number,
  text: string,
): string {
  const normalized = normalizeText(text);
  const payload = `${room}|${nonce}|${normalized}`;
  const key = toKeyObject(rawPrivateKey);
  const signature = crypto.sign(null, Buffer.from(payload, "utf8"), key);
  return signature.toString("base64url");
}
