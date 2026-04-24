"use client";

import { useCallback, useRef, useState } from "react";
import type { GenerationStage, ProgressEvent } from "@/lib/types";

type State = {
  stage: GenerationStage;
  message?: string;
  imageUrl: string | null;
  modelUrl: string | null;
  error: string | null;
  elapsedMs: number;
};

const INITIAL: State = {
  stage: "idle",
  imageUrl: null,
  modelUrl: null,
  error: null,
  elapsedMs: 0,
};

export function useGenerate(onDone?: (imageUrl: string, modelUrl: string, prompt: string) => void) {
  const [state, setState] = useState<State>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);
  const startRef = useRef<number>(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTick = useCallback(() => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const run = useCallback(
    async (prompt: string) => {
      abortRef.current?.abort();
      stopTick();

      const controller = new AbortController();
      abortRef.current = controller;
      startRef.current = Date.now();
      setState({ ...INITIAL, stage: "queued" });

      tickRef.current = setInterval(() => {
        setState((s) => ({ ...s, elapsedMs: Date.now() - startRef.current }));
      }, 500);

      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => "");
          throw new Error(text || `Request failed (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finalImageUrl = "";
        let finalModelUrl = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split("\n\n");
          buffer = parts.pop() ?? "";
          for (const part of parts) {
            const line = part.split("\n").find((l) => l.startsWith("data: "));
            if (!line) continue;
            const payload = line.slice(6);
            if (!payload) continue;
            const evt = JSON.parse(payload) as ProgressEvent;

            if (evt.stage === "generating-image:complete") {
              finalImageUrl = evt.imageUrl;
              setState((s) => ({ ...s, imageUrl: evt.imageUrl }));
            } else if (evt.stage === "generating-3d:complete") {
              finalModelUrl = evt.modelUrl;
              setState((s) => ({ ...s, modelUrl: evt.modelUrl }));
            } else if (evt.stage === "done") {
              finalImageUrl = evt.imageUrl;
              finalModelUrl = evt.modelUrl;
              setState((s) => ({
                ...s,
                stage: "done",
                imageUrl: evt.imageUrl,
                modelUrl: evt.modelUrl,
              }));
            } else if (evt.stage === "error") {
              setState((s) => ({ ...s, stage: "error", error: evt.message }));
            } else {
              setState((s) => ({
                ...s,
                stage: evt.stage,
                message: "message" in evt ? evt.message : undefined,
              }));
            }
          }
        }

        if (finalImageUrl && finalModelUrl) {
          onDone?.(finalImageUrl, finalModelUrl, prompt);
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setState((s) => ({
          ...s,
          stage: "error",
          error: (err as Error).message,
        }));
      } finally {
        stopTick();
      }
    },
    [onDone, stopTick],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    stopTick();
    setState(INITIAL);
  }, [stopTick]);

  return { ...state, run, cancel };
}
