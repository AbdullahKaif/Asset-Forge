import { generate3D, generateImage } from "@/lib/fal";
import type { ProgressEvent } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

function encode(evt: ProgressEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(evt)}\n\n`);
}

export async function POST(req: Request) {
  const { prompt } = (await req.json().catch(() => ({}))) as { prompt?: string };

  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    return new Response(JSON.stringify({ error: "prompt is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (evt: ProgressEvent) => controller.enqueue(encode(evt));

      try {
        send({ stage: "queued" });

        send({ stage: "generating-image" });
        const imageUrl = await generateImage(prompt.trim(), (msg) =>
          send({ stage: "generating-image", message: msg }),
        );
        send({ stage: "generating-image:complete", imageUrl });

        send({ stage: "generating-3d" });
        const modelUrl = await generate3D(imageUrl, (msg) =>
          send({ stage: "generating-3d", message: msg }),
        );
        send({ stage: "generating-3d:complete", modelUrl });

        send({ stage: "done", imageUrl, modelUrl });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        send({ stage: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
