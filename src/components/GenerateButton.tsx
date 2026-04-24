"use client";

type Props = {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export function GenerateButton({ onClick, disabled, loading }: Props) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className="rounded-lg px-5 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {loading ? "Generating…" : "Generate"}
    </button>
  );
}
