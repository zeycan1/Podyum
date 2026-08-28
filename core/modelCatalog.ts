/**
 * core/modelCatalog.ts
 *
 * TEK İŞİ: hangi modellerin yarışa girebileceğini tanımlamak.
 * MVP'de sabit bir liste (kullanıcı model seçmiyor, her yarış aynı 4
 * modelle koşuyor). İleride kullanıcıya seçim ekranı açılırsa
 * SADECE bu dosya genişler — api/ ve ui/ dosyaları değişmez.
 */

import type { ModelInfo } from "./types";

export const DEFAULT_MODELS: ModelInfo[] = [
  { id: "gpt-5.2", providerId: "openai", displayName: "GPT-5.2" },
  { id: "claude-sonnet-5", providerId: "anthropic", displayName: "Claude Sonnet 5" },
  { id: "gemini-3-pro", providerId: "google", displayName: "Gemini 3 Pro" },
  { id: "deepseek-v4", providerId: "deepseek", displayName: "DeepSeek V4" },
];
