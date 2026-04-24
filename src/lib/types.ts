export type GenerationStage =
  | "idle"
  | "queued"
  | "generating-image"
  | "generating-3d"
  | "done"
  | "error";

export type ProgressEvent =
  | { stage: "queued" }
  | { stage: "generating-image"; message?: string }
  | { stage: "generating-image:complete"; imageUrl: string }
  | { stage: "generating-3d"; message?: string }
  | { stage: "generating-3d:complete"; modelUrl: string }
  | { stage: "done"; imageUrl: string; modelUrl: string }
  | { stage: "error"; message: string };

export type GenerationRecord = {
  id: string;
  prompt: string;
  imageUrl: string;
  modelUrl: string;
  createdAt: number;
};
