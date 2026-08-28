/**
 * providers/index.ts
 *
 * Tek giriş kapısı. race-engine ve UI SADECE buradan import eder,
 * openai.ts / anthropic.ts / vb. dosyaları doğrudan hiç görmez.
 *
 * Yeni sağlayıcı eklerken: yeni dosyayı yaz, aşağıya iki satır ekle.
 * Var olan hiçbir dosyaya dokunulmaz.
 */

import type { Provider } from "./types";
import type { ProviderId } from "../core/types";
import { openaiProvider } from "./openai";
import { anthropicProvider } from "./anthropic";
import { googleProvider } from "./google";
import { deepseekProvider } from "./deepseek";

const registry: Record<ProviderId, Provider> = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
  google: googleProvider,
  deepseek: deepseekProvider,
};

export function getProvider(id: ProviderId): Provider {
  const provider = registry[id];
  if (!provider) throw new Error(`Bilinmeyen sağlayıcı: ${id}`);
  return provider;
}

export type { Provider, StreamOptions, StreamFn } from "./types";
