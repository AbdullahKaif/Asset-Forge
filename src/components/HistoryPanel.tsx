"use client";

import type { GenerationRecord } from "@/lib/types";

type Props = {
  items: GenerationRecord[];
  onSelect: (record: GenerationRecord) => void;
  onClear: () => void;
};

export function HistoryPanel({ items, onSelect, onClear }: Props) {
  if (items.length === 0) {
    return (
      <div className="text-muted text-xs">No history yet. Generated assets will appear here.</div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Recent ({items.length})</h2>
        <button
          onClick={onClear}
          className="text-xs text-muted hover:text-[var(--danger)] transition-colors"
        >
          Clear
        </button>
      </div>
      <ul className="grid grid-cols-5 gap-2">
        {items.map((r) => (
          <li key={r.id}>
            <button
              onClick={() => onSelect(r)}
              title={r.prompt}
              className="relative w-full aspect-square rounded-md overflow-hidden border border-[var(--panel-border)] hover:border-[var(--accent)] transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={r.imageUrl}
                alt={r.prompt}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
