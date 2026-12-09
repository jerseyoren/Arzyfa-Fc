"use client";

import { useEffect, useState } from "react";
import { teamColorPresets } from "@/lib/match-format";
import { cn } from "@/lib/utils";

export interface TeamDraft {
  name: string;
  /** Internal team color (#RRGGBB) */
  color: string;
  /** Logo currently saved for this team (opponents) */
  logoUrl?: string;
}

const inputClasses =
  "block h-11 w-full rounded-xl border bg-white px-4 text-sm text-night focus:border-night focus:outline-none focus:ring-2 focus:ring-brand/40";

/** One team row in the match form: name + (opponent) logo or (internal) color. */
export function TeamField({
  index,
  label,
  team,
  internal,
  locked,
  libraryLogo,
  error,
  onChange,
}: {
  index: number;
  label: string;
  team: TeamDraft;
  internal: boolean;
  locked: boolean;
  /** Logo from the library for this name (if any) */
  libraryLogo?: string;
  error?: string;
  onChange: (patch: Partial<TeamDraft>) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [remove, setRemove] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const shownLogo = preview ?? (remove ? null : (libraryLogo ?? team.logoUrl ?? null));

  return (
    <div className="rounded-xl border border-paper-line bg-paper p-3">
      <label htmlFor={`team-${index}`} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-3">
        {/* Visual marker: logo / color */}
        {!locked &&
          (internal ? (
            <span className="size-11 shrink-0 rounded-full border border-night/15" style={{ backgroundColor: team.color }} aria-hidden="true" />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-paper-line bg-white">
              {shownLogo ? (
                // eslint-disable-next-line @next/next/no-img-element -- local preview / Supabase Storage logo
                <img src={shownLogo} alt={`Logo ${team.name || "tim lawan"}`} className="size-[86%] object-contain" />
              ) : (
                <span className="text-[10px] text-mute">Logo</span>
              )}
            </span>
          ))}
        <input
          id={`team-${index}`}
          name={`team:${index}`}
          value={team.name}
          readOnly={locked}
          required
          list={internal ? "internal-teams" : "opponent-teams"}
          placeholder={internal ? "mis. Orange" : "Nama tim lawan"}
          aria-invalid={error ? true : undefined}
          onChange={(event) => onChange({ name: event.target.value })}
          className={cn(inputClasses, error ? "border-red-600" : "border-paper-line", locked && "bg-paper-2")}
        />
      </div>

      {internal && !locked && (
        <div className="mt-3">
          <input type="hidden" name={`teamColor:${index}`} value={team.color} />
          <p className="mb-1.5 text-xs text-mute">Warna tim</p>
          <div className="flex flex-wrap items-center gap-1.5">
            {teamColorPresets.map((preset) => (
              <button
                key={preset.hex}
                type="button"
                title={preset.name}
                aria-label={`Warna ${preset.name}`}
                aria-pressed={team.color.toUpperCase() === preset.hex}
                onClick={() => onChange({ color: preset.hex })}
                className={cn(
                  "size-7 rounded-full border transition-transform",
                  team.color.toUpperCase() === preset.hex ? "scale-110 ring-2 ring-night ring-offset-2" : "border-night/15 hover:scale-105",
                )}
                style={{ backgroundColor: preset.hex }}
              />
            ))}
            <label className="ml-1 flex cursor-pointer items-center gap-1.5 rounded-full border border-paper-line bg-white px-2.5 py-1 text-xs font-semibold">
              Lainnya
              <input
                type="color"
                value={team.color}
                onChange={(event) => onChange({ color: event.target.value.toUpperCase() })}
                className="size-5 cursor-pointer rounded border-0 bg-transparent p-0"
                aria-label="Pilih warna lain"
              />
            </label>
          </div>
        </div>
      )}

      {!internal && !locked && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
          <label className="cursor-pointer rounded-full border border-night/25 px-3 py-1.5 font-semibold hover:border-night has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
            {shownLogo ? "Ganti logo" : "Unggah logo"}
            <input
              type="file"
              name={`teamLogo:${index}`}
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setFileError(null);
                if (file && file.size > 1.5 * 1024 * 1024) {
                  setFileError("Logo maksimal 1,5 MB.");
                  event.target.value = "";
                  setPreview(null);
                  return;
                }
                setRemove(false);
                setPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
          </label>
          {shownLogo && !preview && (
            <button type="button" onClick={() => setRemove(true)} className="font-semibold text-red-700 hover:underline">
              Hapus logo
            </button>
          )}
          <input type="hidden" name={`teamLogoRemove:${index}`} value={remove ? "1" : "0"} />
          <span className="text-mute">
            {libraryLogo && !preview && !remove ? "Logo tersimpan untuk nama ini dipakai otomatis." : "PNG/JPG/WEBP, maks 1,5 MB."}
          </span>
        </div>
      )}

      {(fileError || error) && <p className="mt-1.5 text-sm font-medium text-red-700">{fileError ?? error}</p>}
    </div>
  );
}
