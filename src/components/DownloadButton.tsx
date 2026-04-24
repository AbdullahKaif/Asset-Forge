"use client";

type Props = {
  url: string | null;
  filename?: string;
};

export function DownloadButton({ url, filename = "asset.glb" }: Props) {
  if (!url) return null;
  return (
    <a
      href={url}
      download={filename}
      className="inline-flex items-center gap-2 rounded-lg px-4 py-2 border border-[var(--panel-border)] hover:bg-[var(--panel)] text-sm font-medium transition-colors"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path
          d="M8 2v8m0 0l-3-3m3 3l3-3M3 13h10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Download GLB
    </a>
  );
}
