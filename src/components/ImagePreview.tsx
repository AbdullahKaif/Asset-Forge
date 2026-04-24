"use client";

type Props = {
  src: string | null;
  placeholder?: string;
};

export function ImagePreview({ src, placeholder = "Image will appear here" }: Props) {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt="Generated image"
          className="max-w-full max-h-full object-contain rounded-lg"
        />
      ) : (
        <span className="text-muted text-sm">{placeholder}</span>
      )}
    </div>
  );
}
