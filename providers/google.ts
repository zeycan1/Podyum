/**
 * providers/google.ts
 *
 * Gemini'nin streaming yanıt şekli diğerlerinden farklı (candidates[].content.parts[]).
 * Bu fark yüzünden bilerek ayrı dosyada tutuluyor.
 * Not: Güncel endpoint/model adlarını ai.google.dev'den doğrulayın.
 */

import type { Provider, StreamOptions } from "./types";

async function* stream(opts: StreamOptions) {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:streamGenerateContent` +
    `?alt=sse&key=${opts.apiKey}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
    }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Google hata: ${res.status} ${res.statusText}`);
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
        const parts = json.candidates?.[0]?.content?.parts ?? [];
        for (const part of parts) {
          if (part.text) yield part.text as string;
        }
      } catch {
        // yarım JSON parçası, yut ve devam et
      }
    }
  }
}

export const googleProvider: Provider = { id: "google", stream };
