/**
 * technocore-relay/publishContribution.ts
 *
 * TEK İŞİ: Podyum'un bir katkısını (repo/PR linki + açıklama) Technocore'a
 * imzalı olarak kaydetmek. "Kanıt izi" (public evidence trail) burada
 * oluşuyor — technocore-did-starter tutorial'ındaki Path A/B akışının
 * tek fonksiyona sıkıştırılmış hali.
 *
 * did.ts + sign.ts + nonce.ts + client.ts'i birbirine bağlayan TEK yer.
 * Bu dosyanın dışında hiçbir modül bu dördünü aynı anda import etmemeli.
 */

import { loadIdentity } from "./did";
import { normalizeText, signMessage } from "./sign";
import { nextNonce } from "./nonce";
import { postSigned } from "./client";

export interface ContributionRecord {
  room: string;
  seq: number;
  did: string;
  nonce: number;
  text: string;
}

const CONTRIBUTION_ROOM = "technocore";

export async function publishContribution(
  userId: string,
  contributionUrl: string,
  topic: string,
): Promise<ContributionRecord> {
  const identity = await loadIdentity(userId);
  const text = normalizeText(
    `Podyum katkısı yayınlandı: ${contributionUrl}. Bu ${topic} konusunu anlamaya yardımcı oluyor. @flop_labs`,
  );

  const nonce = await nextNonce(userId, CONTRIBUTION_ROOM);
  const signature = signMessage(identity.privateKeyRaw, CONTRIBUTION_ROOM, nonce, text);
  const { seq } = await postSigned(CONTRIBUTION_ROOM, identity.did, signature, nonce, text);

  return { room: CONTRIBUTION_ROOM, seq, did: identity.did, nonce, text };
}
