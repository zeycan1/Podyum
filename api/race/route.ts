/**
 * api/race/route.ts  (Next.js App Router: app/api/race/route.ts altına konur)
 *
 * TEK İŞİ: gelen brief'i alıp, kullanıcının şifreli key'lerini storage'dan
 * çekip, race-engine'i çalıştırıp, sonucu Server-Sent Events (SSE) olarak
 * client'a akıtmak. Bu, secret key'lerin tarayıcıya hiç gitmediği tek
 * güvenli nokta.
 *
 * BAĞIMLILIK YÖNÜ: core/ + providers/ + race-engine/ + storage/ hepsini
 * kullanır ama hiçbiri bunu bilmez — tek yönlü bağımlılık.
 */

import type { Brief, LaneStreamChunk } from "../../core/types";
import { DEFAULT_MODELS } from "../../core/modelCatalog";
import { assignLanes } from "../../race-engine/assignLanes";
import { runRace } from "../../race-engine/runRace";
import { getApiKeysForRace } from "../../storage/apiKeys";
import { saveRaceResult } from "../../storage/raceHistory";

export async function POST(req: Request) {
  const body = await req.json();
  const { prompt, taskType, userId } = body as {
    prompt: string;
    taskType: Brief["taskType"];
    userId: string;
  };

  if (!prompt?.trim() || !userId) {
    return new Response(JSON.stringify({ error: "prompt ve userId zorunlu." }), {
      status: 400,
    });
  }

  const brief: Brief = {
    id: crypto.randomUUID(),
    prompt: prompt.trim(),
    taskType: taskType ?? "general",
    userId,
    createdAt: new Date().toISOString(),
  };

  const assignments = assignLanes(DEFAULT_MODELS);
  const providerIds = [...new Set(assignments.map((a) => a.model.providerId))];
  const apiKeys = await getApiKeysForRace(userId, providerIds);

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      function sendEvent(event: string, data: unknown) {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      }

      const onChunk = (chunk: LaneStreamChunk) => sendEvent("chunk", chunk);

      try {
        const result = await runRace({ brief, assignments, apiKeys, onChunk });
        await saveRaceResult(userId, result);
        sendEvent("result", result);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Bilinmeyen sunucu hatası";
        sendEvent("error", { message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
