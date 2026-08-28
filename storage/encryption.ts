/**
 * storage/encryption.ts
 *
 * TEK İŞİ: metni şifrelemek/çözmek. TechnoQueue'nun master-key yaklaşımına
 * benzer bir mantık: bir ana anahtar (env değişkeninden) her kullanıcı
 * key'ini AES-256-GCM ile şifreler. Ana anahtar asla koda veya DB'ye
 * yazılmaz, sadece ortam değişkeninde durur.
 *
 * Diğer hiçbir modül crypto işini kendi yapmamalı — hepsi buradan geçer.
 */

import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";

function getMasterKey(): Buffer {
  const key = process.env.PODYUM_MASTER_KEY;
  if (!key) {
    throw new Error(
      "PODYUM_MASTER_KEY tanımlı değil. 32 byte'lık base64 bir anahtar üretip .env.local'e ekleyin.",
    );
  }
  const buf = Buffer.from(key, "base64");
  if (buf.length !== 32) {
    throw new Error("PODYUM_MASTER_KEY 32 byte (base64) olmalı.");
  }
  return buf;
}

export interface EncryptedPayload {
  iv: string;         // base64
  authTag: string;    // base64
  ciphertext: string; // base64
}

export function encrypt(plaintext: string): EncryptedPayload {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getMasterKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: ciphertext.toString("base64"),
  };
}

export function decrypt(payload: EncryptedPayload): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getMasterKey(),
    Buffer.from(payload.iv, "base64"),
  );
  decipher.setAuthTag(Buffer.from(payload.authTag, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final(),
  ]);
  return plaintext.toString("utf8");
}
