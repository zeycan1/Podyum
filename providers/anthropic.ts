/**
 * providers/anthropic.ts
 *
 * Anthropic'e özgü detaylar (farklı SSE event formatı, header'lar) SADECE
 * burada. OpenAI dosyasıyla neredeyse hiç kod paylaşmıyor çünkü SSE
 * event şekilleri farklı — ortak bir "base" a zorlamak yerine ayrı
 * tutmak, birini bozmadan diğerini değiştirmeyi kolaylaştırıyor.
 * Not: Güncel istek şeklini docs.claude.com'dan doğrulayın.
 */

import type { Provider, StreamOptions } from "./types";

async function* stream(opts: StreamOptions) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": opts.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: opts.model,
      max_tokens: 1024,
      stream: true,
      messages: [{ role: "user", content: opts.prompt }],
    }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Anthropic hata: ${res.status} ${res.statusText}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;

      try {
        const json = JSON.parse(trimmed.slice(5).trim());
        if (json.type === "content_block_delta" && json.delta?.text) {
          yield json.delta.text as string;
        }
        if (json.type === "message_stop") return;
      } catch {
        // yarım JSON parçası, sıradaki chunk'ta tamamlanır
      }
    }
  }
}

export const anthropicProvider: Provider = { id: "anthropic", stream };
