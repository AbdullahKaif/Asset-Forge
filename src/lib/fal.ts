import { fal } from "@fal-ai/client";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  const key = process.env.FAL_KEY;
  if (!key) {
    throw new Error("FAL_KEY is not set. Copy .env.example to .env.local and add your fal.ai API key.");
  }
  fal.config({ credentials: key });
  configured = true;
}

export const IMAGE_MODEL = process.env.FAL_IMAGE_MODEL ?? "fal-ai/ernie-image/turbo";
export const MODEL_3D = process.env.FAL_3D_MODEL ?? "fal-ai/hunyuan3d/v2";

type QueueLog = { message: string };

function falError(err: unknown, stage: string): Error {
  const e = err as { status?: number; body?: unknown; message?: string };
  const body = e?.body as { detail?: unknown } | undefined;
  const detail = body?.detail;
  let message: string | undefined;
  if (typeof detail === "string") message = detail;
  else if (Array.isArray(detail)) message = detail.map((d) => (d as { msg?: string })?.msg ?? JSON.stringify(d)).join("; ");
  else if (detail) message = JSON.stringify(detail);
  else message = e?.message;
  const status = e?.status ? ` (HTTP ${e.status})` : "";
  return new Error(`${stage}${status}: ${message ?? "Unknown error"}`);
}

export async function generateImage(
  prompt: string,
  onLog?: (msg: string) => void,
): Promise<string> {
  ensureConfigured();
  let result;
  try {
    result = await fal.subscribe(IMAGE_MODEL, {
      input: {
        prompt,
        image_size: "square_hd",
        num_inference_steps: 8,
        enable_prompt_expansion: true,
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS" && onLog) {
          (update.logs as QueueLog[] | undefined)?.forEach((l) => onLog(l.message));
        }
      },
    });
  } catch (err) {
    throw falError(err, "Image generation failed");
  }
  const images = (result.data as { images?: { url: string }[] })?.images;
  const url = images?.[0]?.url;
  if (!url) throw new Error("Image generation returned no image URL");
  return url;
}

export async function generate3D(
  imageUrl: string,
  onLog?: (msg: string) => void,
): Promise<string> {
  ensureConfigured();
  let result;
  try {
    result = await fal.subscribe(MODEL_3D, {
      input: {
        input_image_url: imageUrl,
        textured_mesh: false,
        num_inference_steps: 50,
        octree_resolution: 256,
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS" && onLog) {
          (update.logs as QueueLog[] | undefined)?.forEach((l) => onLog(l.message));
        }
      },
    });
  } catch (err) {
    throw falError(err, "3D generation failed");
  }
  const data = result.data as { model_mesh?: { url: string } };
  const url = data?.model_mesh?.url;
  if (!url) throw new Error("3D generation returned no model URL");
  return url;
}
