"use client";

import { useCallback, useState } from "react";
import { DownloadButton } from "@/components/DownloadButton";
import { GenerateButton } from "@/components/GenerateButton";
import { HistoryPanel } from "@/components/HistoryPanel";
import { ImagePreview } from "@/components/ImagePreview";
import { ModelViewer } from "@/components/ModelViewer";
import { PromptInput } from "@/components/PromptInput";
import { StatusPanel } from "@/components/StatusPanel";
import { useGenerate } from "@/hooks/useGenerate";
import { useHistory } from "@/hooks/useHistory";
import type { GenerationRecord } from "@/lib/types";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const { items, add, clear } = useHistory();

  const onDone = useCallback(
    (imageUrl: string, modelUrl: string, p: string) => {
      add({ prompt: p, imageUrl, modelUrl });
    },
    [add],
  );

  const gen = useGenerate(onDone);
  const busy =
    gen.stage === "queued" ||
    gen.stage === "generating-image" ||
    gen.stage === "generating-3d";

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    gen.run(prompt.trim());
  };

  const handleSelect = (r: GenerationRecord) => {
    setPrompt(r.prompt);
  };

  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-10 gap-8">
      <header className="text-center max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight">Asset Forge</h1>
        <p className="text-muted mt-2 text-sm">
          Type a prompt. Get a 3D asset. Powered by ERNIE-Image → Hunyuan3D.
        </p>
      </header>

      <section className="w-full max-w-4xl flex flex-col gap-6">
        <div className="panel p-4 flex flex-col gap-3">
          <PromptInput value={prompt} onChange={setPrompt} disabled={busy} />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">
              {prompt.length === 0
                ? "Tip: include style (\"low-poly\"), material, and mood."
                : `${prompt.length} chars`}
            </span>
            <GenerateButton
              onClick={handleGenerate}
              disabled={!prompt.trim()}
              loading={busy}
            />
          </div>
        </div>

        <div className="panel p-4">
          <StatusPanel
            stage={gen.stage}
            message={gen.error ?? gen.message}
            elapsedMs={gen.elapsedMs}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="panel p-4 aspect-square">
            <ImagePreview src={gen.imageUrl} placeholder="Step 1: image will appear here" />
          </div>
          <div className="panel p-4 aspect-square">
            <ModelViewer src={gen.modelUrl} placeholder="Step 2: 3D mesh will appear here" />
          </div>
        </div>

        {gen.modelUrl && (
          <div className="flex flex-wrap items-center gap-3">
            <DownloadButton url={gen.modelUrl} filename={`${slug(prompt) || "asset"}.glb`} />
            <span className="text-xs text-muted">
              Tip: drag the GLB into Blender (File → Import → glTF 2.0) to edit.
            </span>
          </div>
        )}

        <div className="panel p-4">
          <HistoryPanel items={items} onSelect={handleSelect} onClear={clear} />
        </div>
      </section>
    </main>
  );
}

function slug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
