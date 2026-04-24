# Asset Forge

Type a prompt, get a 3D asset. Asset Forge chains two hosted AI models to turn text into a previewable, downloadable GLB mesh:

```
"low-poly medieval tavern"
        │
        ▼   ERNIE-Image Turbo  (Baidu, text → image, ~15s)
   [generated image]
        │
        ▼   Hunyuan3D v2       (Tencent, image → GLB, ~60s)
   [GLB mesh] → <model-viewer> preview + download
```

Built with Next.js 14 (App Router), TypeScript, Tailwind, and the `@fal-ai/client` SDK. One deployment, one API key.

---

## Setup

Requires Node 20+.

```bash
# 1. Install
npm install

# 2. Add your fal.ai API key
cp .env.example .env.local
# edit .env.local and set FAL_KEY=...

# 3. Run
npm run dev
```

Get a fal.ai key at <https://fal.ai/dashboard/keys>. New accounts get free credits.

Open <http://localhost:3000>, type a prompt, hit **Generate**.

---

## How it works

- `POST /api/generate` opens a Server-Sent Events stream. It runs the image step, emits the image URL, then runs the 3D step, emits the GLB URL. The client hook (`useGenerate`) parses each frame and updates the UI in place.
- `POST /api/generate-image` and `POST /api/generate-3d` exist as standalone endpoints if you want to test one stage in isolation (e.g. with `curl`).
- History is stored in `localStorage` — last 10 generations, clickable thumbnails.

### Project layout

```
src/
  app/
    api/
      generate/route.ts        # SSE orchestrator
      generate-image/route.ts  # text → image URL
      generate-3d/route.ts     # image URL → GLB URL
    page.tsx                   # single-page UI
    layout.tsx
    globals.css
  components/                  # UI primitives
  hooks/
    useGenerate.ts             # SSE client
    useHistory.ts              # localStorage
  lib/
    fal.ts                     # server-side fal.ai wrapper
    types.ts                   # shared event contract
```

---

## Cost per generation

Using the defaults (fal.ai, ernie-image turbo + hunyuan3d/v2 **white mesh**):

| Step | Model | Price |
| --- | --- | --- |
| Text → image | `fal-ai/ernie-image/turbo` | ~$0.02 |
| Image → 3D (white) | `fal-ai/hunyuan3d/v2` | $0.16 |
| **Total** | | **~$0.18** |

End-to-end latency: ~45–90s.

### Switching to textured meshes

Edit `src/lib/fal.ts` and flip `textured_mesh: false` → `true`. fal.ai charges $0.48 per textured generation (3× the white-mesh price).

### Switching to a different 3D model

Override with env vars in `.env.local`:

```bash
FAL_3D_MODEL=fal-ai/hunyuan3d-v3/image-to-3d
```

Hunyuan3D v3 has a "LowPoly" mode that matches stylized prompts well. Pricing differs — check <https://fal.ai/models>.

---

## Opening in Blender

1. Click **Download GLB**.
2. In Blender: **File → Import → glTF 2.0 (.glb/.gltf)**.
3. Select the downloaded file. The mesh lands at the origin.

---

## Rules of the road

- No auth. No database. Local dev only.
- History is per-browser (`localStorage`). Clearing site data wipes it.
- The `FAL_KEY` is **server-side only** — it never ships to the browser.
