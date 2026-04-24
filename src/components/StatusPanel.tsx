"use client";

import type { GenerationStage } from "@/lib/types";

type Props = {
  stage: GenerationStage;
  message?: string;
  elapsedMs?: number;
};

const LABEL: Record<GenerationStage, string> = {
  idle: "Ready",
  queued: "Queued",
  "generating-image": "Generating image (ERNIE-Image Turbo)…",
  "generating-3d": "Generating 3D mesh (Hunyuan3D)… this takes 30–120s",
  done: "Done",
  error: "Error",
};

function formatElapsed(ms?: number) {
  if (!ms) return "";
  const s = Math.floor(ms / 1000);
  return `${s}s`;
}

export function StatusPanel({ stage, message, elapsedMs }: Props) {
  const isError = stage === "error";
  const isWorking =
    stage === "queued" || stage === "generating-image" || stage === "generating-3d";

  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className={`h-2.5 w-2.5 rounded-full ${
          isError
            ? "bg-[var(--danger)]"
            : isWorking
            ? "bg-[var(--accent)] animate-pulse"
            : stage === "done"
            ? "bg-green-400"
            : "bg-[var(--muted)]"
        }`}
      />
      <div className="flex-1">
        <div className="text-sm font-medium">{LABEL[stage]}</div>
        {message && (
          <div className="text-xs text-muted mt-0.5 truncate">{message}</div>
        )}
      </div>
      {elapsedMs ? (
        <div className="text-xs text-muted tabular-nums">{formatElapsed(elapsedMs)}</div>
      ) : null}
    </div>
  );
}
