/**
 * providers/types.ts
 *
 * Her sağlayıcı dosyası (openai.ts, anthropic.ts, ...) bu sözleşmeyi uygular.
 * race-engine SADECE bu arayüzü bilir — hangi sağlayıcıyla konuştuğunu bilmez.
 * Yeni bir sağlayıcı eklemek = bu arayüzü uygulayan yeni bir dosya + index.ts'e
 * bir satır eklemek. Var olan hiçbir dosyaya dokunmadan yapılır.
 */

import type { ProviderId } from "../core/types";

export interface StreamOptions {
  apiKey: string;
  model: string;          // sağlayıcıya özgü model adı, ör: "gpt-5.2"
  prompt: string;
  signal?: AbortSignal;    // kullanıcı yarışı iptal ederse
}

/** Her sağlayıcı, prompt gönderip metin parçalarını (delta) sırayla
 *  üreten bir async generator döndürür. race-engine bunu tüketip
 *  LaneStreamChunk'a çevirir. */
export type StreamFn = (opts: StreamOptions) => AsyncGenerator<string, void, unknown>;

export interface Provider {
  id: ProviderId;
  stream: StreamFn;
}
