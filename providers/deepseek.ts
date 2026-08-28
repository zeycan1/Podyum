/**
 * providers/deepseek.ts
 *
 * DeepSeek'in API'si OpenAI ile aynı şekli kullanıyor (chat/completions,
 * aynı SSE formatı). Yine de OpENAI dosyasından kopya kod yerine ayrı
 * tutuyoruz: endpoint veya auth şekli değişirse sadece bu dosya bozulur,
 * openai.ts'e dokunmamız gerekmez.
 * Not: Güncel endpoint/model adlarını platform.deepseek.com'dan doğrulayın.
 */

import type { Provider, StreamOptions } from "./types";

async function* stream(opts: StreamOptions) {
  const res = await fetch("https://api.deepseek.com/chat/completions", {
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
    throw new Error(`DeepSeek hata: ${res.status} ${res.statusText}`);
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
        // yarım JSON parçası, yut ve devam et
      }
    }
  }
}

export const deepseekProvider: Provider = { id: "deepseek", stream };
