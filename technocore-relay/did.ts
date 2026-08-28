/**
 * technocore-relay/did.ts
 *
 * TEK İŞİ: Ed25519 anahtar çifti üretmek, did:key:z6Mk... formatına
 * kodlamak, private key'i storage/encryption.ts ile şifreli saklamak.
 * Diğer technocore-relay dosyaları private key'i asla doğrudan görmez —
 * sadece loadIdentity() üzerinden, kullanılacağı anda alırlar.
 */

import crypto from "crypto";
import bs58 from "bs58";
import { encrypt, decrypt, type EncryptedPayload } from "../storage/encryption";
import { getDb } from "../storage/db";

// did:key multicodec prefix'i: Ed25519 public key için sabit 2 byte (0xed, 0x01).
const ED25519_MULTICODEC_PREFIX = Buffer.from([0xed, 0x01]);
const TABLE = "technocore_identity";

export interface TechnocoreIdentity {
  did: string;            // did:key:z6Mk...
  privateKeyRaw: Buffer;  // sadece sign.ts'e verilir, hiçbir yere yazılmaz
}

function publicKeyToDid(rawPublicKey: Buffer): string {
  const prefixed = Buffer.concat([ED25519_MULTICODEC_PREFIX, rawPublicKey]);
  return `did:key:z${bs58.encode(prefixed)}`;
}

/** Yeni bir kimlik üretir ve şifreli kaydeder. Kullanıcı başına SADECE
 *  BİR KEZ çağrılmalı — tekrar çağırmak eski kimliği unutulmaz şekilde
 *  değiştirir (bkz. technocore-did-starter'ın "Do not run init again" uyarısı). */
export async function createIdentity(userId: string): Promise<string> {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  // Node'un SPKI/PKCS8 DER çıktısı sabit bir header + son 32 byte ham anahtar içerir.
  const rawPublic = Buffer.from(publicKey.export({ type: "spki", format: "der" })).subarray(-32);
  const rawPrivate = Buffer.from(privateKey.export({ type: "pkcs8", format: "der" })).subarray(-32);

  const did = publicKeyToDid(rawPublic);
  const payload = encrypt(rawPrivate.toString("base64"));
  await getDb().set<EncryptedPayload & { did: string }>(TABLE, userId, { ...payload, did });
  return did;
}

/** Var olan kimliği okuyup private key'i çözer. */
export async function loadIdentity(userId: string): Promise<TechnocoreIdentity> {
  const stored = await getDb().get<EncryptedPayload & { did: string }>(TABLE, userId);
  if (!stored) {
    throw new Error(
      "Bu kullanıcı için Technocore kimliği yok. Önce createIdentity(userId) çağırın.",
    );
  }
  const rawPrivateBase64 = decrypt(stored);
  return { did: stored.did, privateKeyRaw: Buffer.from(rawPrivateBase64, "base64") };
}

export async function getDidOnly(userId: string): Promise<string | null> {
  const stored = await getDb().get<{ did: string }>(TABLE, userId);
  return stored?.did ?? null;
}
