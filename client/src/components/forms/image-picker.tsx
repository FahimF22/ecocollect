"use client";

import { ImagePlus, RefreshCw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { IMAGE_RULES } from "@/lib/validations/image";
import { cn } from "@/lib/utils";

interface ImagePickerProps {
  id?: string;
  value: File | null;
  onChange: (file: File | null) => void;
  /** Image already saved on the record, shown until a new file is chosen. */
  currentUrl?: string | null;
  invalid?: boolean;
  className?: string;
  /** Aspect ratio of the preview box. */
  aspect?: "video" | "square";
}

/** Choose an image with a live preview. Type and size are validated by the form schema. */
export function ImagePicker({
  id,
  value,
  onChange,
  currentUrl,
  invalid,
  className,
  aspect = "video",
}: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Object URL for the chosen file, created when it is picked and freed when replaced.
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null);
  const pickedRef = useRef(picked);

  useEffect(
    () => () => {
      if (pickedRef.current) URL.revokeObjectURL(pickedRef.current.url);
    },
    [],
  );

  const choose = (file: File | null) => {
    if (pickedRef.current) URL.revokeObjectURL(pickedRef.current.url);
    const next = file ? { file, url: URL.createObjectURL(file) } : null;
    pickedRef.current = next;
    setPicked(next);
    onChange(file);
  };

  // Only show the preview while the form still holds that file (e.g. not after a reset).
  const preview = value && picked?.file === value ? picked.url : null;
  const shown = preview ?? currentUrl ?? null;

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_RULES.accept}
        className="sr-only"
        aria-invalid={invalid}
        onChange={(event) => {
          choose(event.target.files?.[0] ?? null);
          event.target.value = ""; // allow picking the same file again
        }}
      />
      {shown ? (
        <div
          className={cn(
            "relative overflow-hidden rounded-xl border bg-muted",
            aspect === "video" ? "aspect-video" : "aspect-square max-w-40",
            invalid && "border-destructive",
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob previews */}
          <img src={shown} alt="Selected image preview" className="size-full object-cover" />
          <div className="absolute right-2 bottom-2 flex gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => inputRef.current?.click()}
            >
              <RefreshCw />
              Change
            </Button>
            {value && (
              <Button
                type="button"
                size="icon-sm"
                variant="secondary"
                onClick={() => choose(null)}
                aria-label="Remove selected image"
              >
                <X />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/40 px-4 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:bg-secondary/40",
            aspect === "video" ? "aspect-video" : "aspect-square max-w-40",
            invalid && "border-destructive",
          )}
        >
          <ImagePlus className="size-7 text-primary" />
          <span className="font-medium text-foreground">Choose an image</span>
          <span className="text-xs">JPG, PNG or WebP, up to 4 MB</span>
        </button>
      )}
    </div>
  );
}
