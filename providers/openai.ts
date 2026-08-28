/**
 * providers/openai.ts
 *
 * OpenAI'ye özgü tüm detaylar (endpoint, SSE ayrıştırma, hata formatı)
 * SADECE burada yaşar. Diğer dosyalar bunun içini bilmez.
 * Not: OpenAI API'sinin tam istek/yanıt şekli zamanla değişebilir —
 * production'a almadan önce güncel dokümantasyonla doğrulayın.
 */

import type { Provider, StreamOptions } from "./types";

async function* stream(opts: StreamOptions) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${opts.apiKey}`,
    },
    body: JSON.stringify({
      model: opts.model,
      stream: true,
      messages: [{ role: "user", content: opts.prompt }],
    }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`OpenAI hata: ${res.status} ${res.statusText}`);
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
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") return;

      try {
        const json = JSON.parse(payload);
        const delta: string | undefined = json.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // yarım gelen JSON parçası — bir sonraki chunk'ta tamamlanır, yut ve devam et
      }
    }
  }
}

export const openaiProvider: Provider = { id: "openai", stream };
