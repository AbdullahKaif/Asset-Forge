# Asset Forge

**A text-to-3D asset generator in the browser.** Type a short description — get back a textured, downloadable GLB mesh you can inspect in the page, drop into Blender, or load into a game engine. Asset Forge is a thin, readable orchestration layer over two state-of-the-art open-weight diffusion models, exposed as a single-page Next.js app.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Pipeline](#pipeline)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Cost and Latency](#cost-and-latency)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [Deployment Notes](#deployment-notes)
- [Roadmap](#roadmap)
- [Credits](#credits)
- [License](#license)

---

## Overview

Modern text-to-3D is not a single model — it is a pipeline. The best open-weight results today come from chaining a strong text-to-image generator with a separate image-to-3D reconstructor, rather than training a joint text-to-3D model from scratch. Asset Forge codifies that pattern:

1. A text prompt is turned into a high-quality 1024×1024 image by **ERNIE-Image Turbo**, an 8B-parameter Diffusion Transformer from Baidu, distilled down to 8 sampling steps.
2. That image is fed into **Hunyuan3D 2.0** from Tencent, which performs image-to-3D reconstruction and emits a watertight GLB mesh.
3. The GLB is previewed in-browser with Google's `<model-viewer>` web component and exposed as a one-click download.

Both model calls are served by [fal.ai](https://fal.ai), a serverless inference platform, so no local GPU is required. Total cost per generation is roughly **\$0.18**; total wall-clock time is **45–90 seconds** on a warm queue.

## Features

- **Single-prompt generation.** One text box, one button. No multi-step wizards.
- **Progressive UI.** A Server-Sent Events stream pushes per-stage progress to the client, so the intermediate image appears immediately while the 3D mesh is still being generated.
- **In-page 3D preview.** Orbit, auto-rotate, lighting via `<model-viewer>`.
- **Clean GLB download.** Filename slugified from the prompt (`low-poly-medieval-tavern.glb`).
- **Prompt history.** Last ten generations persist in `localStorage` with clickable thumbnails — click to reload a prompt, clear to wipe.
- **Actionable errors.** Upstream error bodies (`body.detail` from fal.ai) surface directly in the UI instead of generic `Forbidden` / `500` text.
- **Typed contracts.** The progress-event schema is a shared TypeScript discriminated union, so the SSE producer and consumer cannot drift.

## Pipeline

```
  user prompt
      │
      ▼
┌────────────────────────────────────────────┐
│  POST /api/generate   (SSE stream)         │
│  ├── stage: queued                         │
│  ├── stage: generating-image  →  fal.ai    │
│  │      └── fal-ai/ernie-image/turbo       │
│  ├── stage: generating-image:complete      │◄─── imageUrl pushed
│  ├── stage: generating-3d     →  fal.ai    │
│  │      └── fal-ai/hunyuan3d/v2            │
│  ├── stage: generating-3d:complete         │◄─── modelUrl (GLB) pushed
│  └── stage: done  { imageUrl, modelUrl }   │
└────────────────────────────────────────────┘
      │                │
      ▼                ▼
  <ImagePreview>   <model-viewer src={modelUrl}>
```

Each `stage` event is parsed by the `useGenerate` hook on the client and applied to local React state. The UI can therefore render the intermediate image at ~15s and the full mesh at ~60–90s, instead of showing an opaque spinner for the full duration.

## Technology Stack

### Frontend

| Technology | Role | Why it was chosen |
| --- | --- | --- |
| [Next.js 14](https://nextjs.org) (App Router) | React framework + API routes | Single deployment serves both UI and backend; route-level streaming support makes SSE trivial. |
| [TypeScript](https://www.typescriptlang.org) | Static typing | The SSE event union guarantees the client and server cannot disagree on payload shapes. |
| [Tailwind CSS](https://tailwindcss.com) | Styling | Utility-first keeps component files self-contained; no cascade surprises. |
| [React 18](https://react.dev) | UI runtime | Hooks compose cleanly with streaming responses. |
| [`@google/model-viewer`](https://modelviewer.dev) | 3D preview web component | Production-grade GLB viewer built on Three.js. Dramatically less setup than hand-rolling a Three.js scene for an MVP; drop-in web component with `camera-controls` and `auto-rotate` out of the box. |

### Backend / Inference

| Technology | Role | Why it was chosen |
| --- | --- | --- |
| [fal.ai](https://fal.ai) | Serverless GPU inference provider | Hosts both models, one API key, built-in queue with log streaming. Cheaper for short bursts than self-deploying Cog images on Replicate. |
| [`@fal-ai/client`](https://www.npmjs.com/package/@fal-ai/client) | Official fal.ai SDK | Handles queue submission, long-poll fallback, and log forwarding via `onQueueUpdate`. |
| Node.js runtime (Next.js route handlers) | Host for API routes | The fal SDK requires Node primitives; running the routes on the Edge runtime would prevent streaming-with-SDK. |

### Models

| Model | Task | Reason for selection |
| --- | --- | --- |
| **ERNIE-Image Turbo** ([Baidu](https://huggingface.co/baidu/ERNIE-Image-Turbo)) | Text → 1024×1024 image | 8B-parameter DiT, distilled to 8 inference steps via Distribution Matching Distillation. State-of-the-art open-weight quality among fast models; strong prompt following and text rendering for stylized prompts like "low-poly medieval tavern". |
| **Hunyuan3D 2.0** ([Tencent](https://huggingface.co/tencent/Hunyuan3D-2)) | Image → GLB mesh | Open-weight octree-based 3D reconstruction with configurable resolution. The white-mesh variant at fal.ai is one-third the cost of textured; still produces clean, watertight topology suitable for retexturing downstream. |

> **Note on HY-World-2.0.** An earlier draft of this project targeted `HY-World-2.0`, Tencent's open-weight *world* model. That model generates navigable 360° scenes as Gaussian splats — not single assets — and has no hosted inference endpoint at the time of writing. Hunyuan3D 2.0 is the correct sibling for single-asset GLB output.

### Development

| Tool | Role |
| --- | --- |
| ESLint + `eslint-config-next` | Catches obvious React / Next.js anti-patterns. |
| TypeScript `--noEmit` | Fast type check without a build. |
| `next dev` | Hot-reloading dev server with env re-reads on `.env.local` change. |

## Getting Started

### Prerequisites

- **Node.js ≥ 20** ([download](https://nodejs.org/))
- **A fal.ai account with balance** — sign up at <https://fal.ai>, add a payment method at <https://fal.ai/dashboard/billing>, top up $1 (enough for ~5 generations)
- **An API key** from <https://fal.ai/dashboard/keys>

### Install and run

```bash
# 1. clone
git clone https://github.com/AbdullahKaif/asset-forge.git
cd asset-forge

# 2. install
npm install

# 3. configure
cp .env.example .env.local
# edit .env.local and paste your key after FAL_KEY=

# 4. run
npm run dev
```

Open <http://localhost:3000>, type a prompt, and press **Generate**.

## Configuration

All configuration is via environment variables in `.env.local` (already gitignored).

| Variable | Default | Description |
| --- | --- | --- |
| `FAL_KEY` | *(required)* | fal.ai API key, format `<uuid>:<secret>` |
| `FAL_IMAGE_MODEL` | `fal-ai/ernie-image/turbo` | Image model endpoint |
| `FAL_3D_MODEL` | `fal-ai/hunyuan3d/v2` | 3D model endpoint |

### Swapping models

To try Hunyuan3D v3's LowPoly preset (better for stylized prompts, pricier):

```bash
# in .env.local
FAL_3D_MODEL=fal-ai/hunyuan3d-v3/image-to-3d
```

Then edit `src/lib/fal.ts` to match v3's input schema (it accepts `image_url` and a `generation_type: "LowPoly"` parameter).

### Turning on textured meshes

In `src/lib/fal.ts`, flip:

```ts
textured_mesh: false  →  textured_mesh: true
```

fal.ai charges 3× the white-mesh price ($0.48 vs $0.16) for textured output.

## API Reference

All three routes accept `POST` and return JSON (or SSE). All require `FAL_KEY` to be set.

### `POST /api/generate` — orchestrator, Server-Sent Events

Request:

```json
{ "prompt": "low-poly medieval tavern" }
```

Response: `text/event-stream` with frames of the form:

```
data: {"stage":"queued"}

data: {"stage":"generating-image"}

data: {"stage":"generating-image:complete","imageUrl":"https://fal.media/..."}

data: {"stage":"generating-3d"}

data: {"stage":"generating-3d:complete","modelUrl":"https://fal.media/....glb"}

data: {"stage":"done","imageUrl":"...","modelUrl":"..."}
```

Errors stream as `{"stage":"error","message":"..."}` and then close the stream.

### `POST /api/generate-image` — text → image only

Request: `{ "prompt": string }` → Response: `{ "imageUrl": string }` or `{ "error": string }` (status 500).

Useful for testing the first stage in isolation, e.g.:

```bash
curl -X POST http://localhost:3000/api/generate-image \
  -H "Content-Type: application/json" \
  -d '{"prompt":"a red apple on marble"}'
```

### `POST /api/generate-3d` — image → GLB only

Request: `{ "imageUrl": string }` → Response: `{ "modelUrl": string }` or `{ "error": string }` (status 500).

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── generate/route.ts           # SSE orchestrator (the interesting one)
│   │   ├── generate-image/route.ts     # thin wrapper for stage 1
│   │   └── generate-3d/route.ts        # thin wrapper for stage 2
│   ├── fonts/                          # Geist Sans + Mono
│   ├── globals.css                     # CSS variables + tailwind directives
│   ├── layout.tsx                      # HTML shell + metadata
│   └── page.tsx                        # single-page app
├── components/
│   ├── PromptInput.tsx                 # textarea
│   ├── GenerateButton.tsx              # submit button with loading state
│   ├── StatusPanel.tsx                 # stage label + pulse dot + elapsed
│   ├── ImagePreview.tsx                # stage-1 image
│   ├── ModelViewer.tsx                 # stage-2 GLB via <model-viewer>
│   ├── DownloadButton.tsx              # GLB download link
│   └── HistoryPanel.tsx                # localStorage thumbnails
├── hooks/
│   ├── useGenerate.ts                  # SSE reader + state machine
│   └── useHistory.ts                   # localStorage wrapper (max 10)
└── lib/
    ├── fal.ts                          # server-only fal.ai client + error helper
    └── types.ts                        # shared ProgressEvent union
```

## How It Works

### Streaming with Server-Sent Events, not polling

The obvious approach to a long-running two-stage job is to `POST` to start it and then *poll* `GET /status/:id` on an interval. That works, but it is chatty and has a minimum latency equal to the poll interval. Asset Forge uses SSE instead because:

1. Next.js App Router supports returning a `ReadableStream` directly from a route handler.
2. Browsers stream-decode `text/event-stream` natively — no `EventSource` library needed.
3. The fal.ai SDK already surfaces queue logs via an `onQueueUpdate` callback, so we can forward every log line to the client as a keepalive while a single generation is in flight.

The producer (`src/app/api/generate/route.ts`) creates a `ReadableStream` whose `start()` function awaits `generateImage` and `generate3D` sequentially, calling `controller.enqueue(...)` with a typed `ProgressEvent` at each transition. The consumer (`src/hooks/useGenerate.ts`) uses `fetch` + `response.body.getReader()` to consume the stream, splitting on `\n\n` (the SSE frame delimiter) and parsing each `data: {...}` payload into the same `ProgressEvent` type.

### Client/server type safety

`ProgressEvent` is a discriminated union on `stage`:

```ts
type ProgressEvent =
  | { stage: "queued" }
  | { stage: "generating-image"; message?: string }
  | { stage: "generating-image:complete"; imageUrl: string }
  | { stage: "generating-3d"; message?: string }
  | { stage: "generating-3d:complete"; modelUrl: string }
  | { stage: "done"; imageUrl: string; modelUrl: string }
  | { stage: "error"; message: string };
```

Both the SSE producer and the hook import the same type. Narrowing on `stage` in the hook's switch gives the correct payload fields for each case — adding a new stage fails the build on both sides until both are updated.

### `<model-viewer>` SSR dance

`@google/model-viewer` registers a custom element at module load, which references `window`. Naively importing it breaks Next.js's SSR. The `ModelViewer` component dynamic-imports it inside `useEffect` and only renders the `<model-viewer>` tag once loaded, with a placeholder in between.

### Cancellation

`useGenerate` holds an `AbortController` so that if the user kicks off a new generation before the previous one finishes, the old `fetch` is aborted. The elapsed-time ticker is a plain `setInterval` cleared in `finally`.

## Cost and Latency

Measured on warm queues, US East, default settings:

| Step | Model | fal.ai price | Typical latency |
| --- | --- | --- | --- |
| Text → image | `fal-ai/ernie-image/turbo` | ≈ \$0.02 | 10–20 s |
| Image → 3D (white mesh) | `fal-ai/hunyuan3d/v2` | \$0.16 | 30–90 s |
| Image → 3D (textured) | `fal-ai/hunyuan3d/v2` (`textured_mesh: true`) | \$0.48 | 60–120 s |
| **Total (default)** | | **≈ \$0.18 / run** | **≈ 45–90 s** |

Cold starts add 10–30 s on the first call of the day.

## Troubleshooting

### `Forbidden` or `403` when you click Generate

Almost always a billing issue — fal.ai refuses to run models for accounts with zero balance. Confirm by hitting fal directly:

```bash
curl -s -X POST https://queue.fal.run/fal-ai/ernie-image/turbo \
  -H "Authorization: Key $YOUR_FAL_KEY" \
  -H "Content-Type: application/json" \
  -d '{"prompt":"test"}'
```

If you see `"User is locked. Reason: Exhausted balance."` — top up at <https://fal.ai/dashboard/billing>.

### `FAL_KEY is not set`

Your `.env.local` is missing or empty. `cp .env.example .env.local`, paste your key, and **restart `npm run dev`** (env vars are read at boot, though Next does auto-reload `.env.local` changes in newer versions).

### The 3D preview panel stays on "Loading viewer…"

`@google/model-viewer` failed to load. Check the browser console for a 404 or CSP block. Clearing `.next/` and restarting usually helps.

### Generation succeeds but the GLB won't open in Blender

Confirm the file downloaded fully (not a 0-byte error page). In Blender: **File → Import → glTF 2.0**, then select the file. If the mesh is tiny or huge, use `N → Item → Scale` to adjust — Hunyuan3D does not guarantee a specific unit scale.

## Development

```bash
npm run dev         # dev server on :3000 with HMR
npm run build       # production build
npm run start       # run the production build
npm run lint        # ESLint (runs next lint)
npx tsc --noEmit    # type check without emitting
```

## Deployment Notes

Asset Forge is **local-dev only** in its current form. There is no deployment config committed (no `vercel.json`, no Dockerfile). The stack is Vercel-friendly — a `vercel deploy` would likely work — but the `/api/generate` route's wall-clock time (up to ~120s) exceeds the free-tier serverless function timeout. A production deployment would need either:

- A paid Vercel plan (Pro: 300s timeout), **or**
- A move to a long-running runtime (Fly.io, Railway, a bare-metal Node process)

Auth, rate limiting, and abuse protection are also not implemented — do not expose this publicly without them.

## Roadmap

Near-term candidates:

- [ ] Hunyuan3D v3 LowPoly mode as a user-selectable quality toggle
- [ ] Textured vs. white-mesh toggle in the UI (instead of env var)
- [ ] Resume in-flight generation on page refresh (store `requestId` in `sessionStorage`)
- [ ] Download the intermediate image, not just the GLB
- [ ] Export history as a shareable gallery
- [ ] Rate limiting + simple auth before any public deploy

## Credits

- **ERNIE-Image** by the ERNIE team at Baidu — [paper / weights](https://huggingface.co/baidu/ERNIE-Image-Turbo)
- **Hunyuan3D 2.0** by Tencent Hunyuan — [paper / weights](https://huggingface.co/tencent/Hunyuan3D-2)
- **fal.ai** for hosted inference — <https://fal.ai>
- **`<model-viewer>`** by Google — <https://modelviewer.dev>

## License

No license file committed yet. Until one is added, default copyright applies — all rights reserved by the author. An MIT or Apache-2.0 license is planned.
