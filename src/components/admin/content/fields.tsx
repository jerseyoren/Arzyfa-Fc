"use client";

import { useRef, useState, type ReactNode } from "react";
import { resolveImage } from "@/lib/content/static-media";
import { cn } from "@/lib/utils";

/** New image picked in the browser, not uploaded yet */
export interface PendingImage {
  blob: Blob;
  kind: "photo" | "logo";
  previewUrl: string;
}

export type PendingImages = Record<string, PendingImage>;

/** URL for showing an image in the editor (bundled, uploaded, or still pending) */
export function previewUrl(ref: string | null | undefined, pending: PendingImages): string | null {
  if (!ref) return null;
  if (ref.startsWith("upload:")) return pending[ref.slice(7)]?.previewUrl ?? null;
  const src = resolveImage(ref, process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!src) return null;
  return typeof src === "string" ? src : src.src;
}

/**
 * Shrink the image in the browser before upload (fast & within the upload limit).
 * Photos → JPEG max 2000px. Logos → PNG max 800x400 (transparency kept).
 */
export async function prepareImage(file: File, kind: "photo" | "logo"): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Format foto tidak didukung. Gunakan JPG, PNG, atau WEBP (foto iPhone: ubah ke JPG dulu).");
  }
  const [maxW, maxH] = kind === "photo" ? [2000, 2000] : [800, 400];
  const scale = Math.min(1, maxW / bitmap.width, maxH / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, kind === "photo" ? "image/jpeg" : "image/png", 0.85));
  if (!blob) throw new Error("Foto gagal diproses. Coba file lain.");
  return blob;
}

const baseInput =
  "block w-full rounded-xl border bg-white px-4 text-sm text-night focus:border-night focus:outline-none focus:ring-2 focus:ring-brand/40";

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={cn("tabular-nums", value.length > max ? "font-semibold text-red-700" : "text-mute")}>
      {value.length}/{max}
    </span>
  );
}

export function TextField({ label, value, max, onChange, error, hint, required = true }: { label: string; value: string; max: number; onChange: (value: string) => void; error?: string; hint?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span>
          {label}
          {!required && <span className="ml-1.5 font-normal text-mute">(opsional)</span>}
        </span>
        <span className="text-xs font-normal">
          <Counter value={value} max={max} />
        </span>
      </span>
      <input value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} className={cn(baseInput, "h-11", error ? "border-red-600" : "border-paper-line")} />
      {error ? <span className="mt-1 block text-sm font-medium text-red-700">{error}</span> : hint ? <span className="mt-1 block text-xs text-mute">{hint}</span> : null}
    </label>
  );
}

export function TextAreaField({ label, value, max, onChange, error, rows = 4 }: { label: string; value: string; max: number; onChange: (value: string) => void; error?: string; rows?: number }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold">
        {label}
        <span className="text-xs font-normal">
          <Counter value={value} max={max} />
        </span>
      </span>
      <textarea value={value} rows={rows} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} className={cn(baseInput, "py-3", error ? "border-red-600" : "border-paper-line")} />
      {error && <span className="mt-1 block text-sm font-medium text-red-700">{error}</span>}
    </label>
  );
}

/** Pick a photo/logo; shows a preview. onPick receives the prepared (shrunk) image. */
export function ImageField({
  label,
  value,
  pending,
  kind,
  onPick,
  onRemove,
  error,
  hint,
}: {
  label: string;
  value: string | null;
  pending: PendingImages;
  kind: "photo" | "logo";
  onPick: (image: PendingImage) => void;
  onRemove?: () => void;
  error?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const url = previewUrl(value, pending);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);
    setBusy(true);
    try {
      const blob = await prepareImage(file, kind);
      onPick({ blob, kind, previewUrl: URL.createObjectURL(blob) });
    } catch (problem) {
      setLocalError(problem instanceof Error ? problem.message : "Foto gagal diproses.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-4">
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-paper-line",
            kind === "photo" ? "h-28 w-44 bg-paper-2" : "h-16 w-40 bg-night",
          )}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img src={url} alt="" className={cn("size-full", kind === "photo" ? "object-cover" : "object-contain p-2")} />
          ) : (
            <span className={cn("text-xs", kind === "photo" ? "text-mute" : "text-mute-dark")}>{kind === "photo" ? "Belum ada foto" : "Tanpa logo"}</span>
          )}
        </div>
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="rounded-full border border-night/25 px-4 py-2 text-xs font-bold uppercase tracking-[0.1em] hover:border-night disabled:opacity-50"
          >
            {busy ? "Memproses…" : url ? (kind === "photo" ? "Ganti foto" : "Ganti logo") : kind === "photo" ? "Pilih foto" : "Unggah logo"}
          </button>
          {onRemove && url && (
            <button type="button" onClick={onRemove} className="text-xs font-semibold text-red-700 hover:underline">
              Hapus {kind === "photo" ? "foto" : "logo"}
            </button>
          )}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(event) => onFile(event.target.files?.[0])} />
        </div>
      </div>
      {(localError || error) && <p className="mt-1.5 text-sm font-medium text-red-700">{localError ?? error}</p>}
      {hint && !localError && !error && <p className="mt-1.5 text-xs text-mute">{hint}</p>}
    </div>
  );
}

/** List of rows with move up/down & delete */
export function ListEditor<T>({
  items,
  onChange,
  renderItem,
  newItem,
  addLabel,
  max,
  itemLabel,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, index: number, update: (patch: Partial<T>) => void) => ReactNode;
  newItem?: () => T;
  addLabel?: string;
  max: number;
  itemLabel: (item: T, index: number) => string;
}) {
  const move = (index: number, delta: number) => {
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(index + delta, 0, moved!);
    onChange(next);
  };
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-paper-line bg-paper p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-mute">
              {index + 1}. {itemLabel(item, index)}
            </p>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Naikkan" disabled={index === 0} onClick={() => move(index, -1)} className="size-8 rounded-full border border-paper-line bg-white text-sm disabled:opacity-30">
                ↑
              </button>
              <button type="button" aria-label="Turunkan" disabled={index === items.length - 1} onClick={() => move(index, 1)} className="size-8 rounded-full border border-paper-line bg-white text-sm disabled:opacity-30">
                ↓
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                className="ml-1 rounded-full px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                Hapus
              </button>
            </div>
          </div>
          {renderItem(item, index, (patch) => onChange(items.map((value, i) => (i === index ? { ...value, ...patch } : value))))}
        </div>
      ))}
      {newItem && items.length < max && (
        <button type="button" onClick={() => onChange([...items, newItem()])} className="h-10 rounded-full bg-night px-5 text-xs font-bold uppercase tracking-[0.1em] text-paper">
          + {addLabel ?? "Tambah"}
        </button>
      )}
      {items.length >= max && <p className="text-xs text-mute">Maksimal {max} item.</p>}
    </div>
  );
}
