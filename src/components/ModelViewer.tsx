"use client";

import { useEffect, useState } from "react";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          alt?: string;
          "camera-controls"?: boolean | "";
          "auto-rotate"?: boolean | "";
          "shadow-intensity"?: string | number;
          "environment-image"?: string;
          exposure?: string | number;
          ar?: boolean | "";
        },
        HTMLElement
      >;
    }
  }
}

type Props = {
  src: string | null;
  placeholder?: string;
};

export function ModelViewer({ src, placeholder = "3D model will appear here" }: Props) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    import("@google/model-viewer").then(() => {
      if (!cancelled) setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!src) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-muted text-sm">{placeholder}</span>
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-muted text-sm">Loading viewer…</span>
      </div>
    );
  }

  return (
    <model-viewer
      src={src}
      alt="Generated 3D asset"
      camera-controls
      auto-rotate
      shadow-intensity="1"
      exposure="1"
      style={{ width: "100%", height: "100%", background: "transparent" }}
    />
  );
}
