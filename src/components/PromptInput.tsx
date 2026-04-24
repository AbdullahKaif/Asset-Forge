"use client";

type Props = {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
};

export function PromptInput({ value, onChange, disabled }: Props) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      rows={3}
      placeholder="low-poly medieval tavern, warm lantern lighting, wooden beams"
      className="w-full bg-transparent resize-none outline-none placeholder:text-muted text-base leading-relaxed disabled:opacity-50"
    />
  );
}
