"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition, type ReactNode } from "react";
import { submitRegistration } from "@/app/(site)/daftar/actions";
import { ArrowIcon, Button } from "@/components/ui/button";
import {
  footOptions,
  PHOTO_MAX_BYTES,
  PHOTO_TYPES,
  positionOptions,
  REASON_MAX_LENGTH,
  validateRegistration,
  type FieldErrors,
  type RegistrationField,
} from "@/lib/registration";
import { cn } from "@/lib/utils";
import { APPLICANT_STORAGE_KEY } from "@/lib/registration";



type TextValues = Record<Exclude<RegistrationField, "photo">, string>;

const emptyValues: TextValues = {
  fullName: "",
  whatsapp: "",
  birthDate: "",
  city: "",
  position: "",
  dominantFoot: "",
  reason: "",
};

const fieldOrder: RegistrationField[] = ["fullName", "whatsapp", "birthDate", "city", "position", "dominantFoot", "photo", "reason"];

export function RegistrationForm() {
  const router = useRouter();
  const [values, setValues] = useState<TextValues>(emptyValues);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Free the photo preview's memory when the photo changes or the page closes
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const update = (field: keyof TextValues) => (value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onPhotoChange = (file: File | null) => {
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
    if (errors.photo) setErrors((current) => ({ ...current, photo: undefined }));
  };

  const focusFirstError = (fieldErrors: FieldErrors) => {
    const first = fieldOrder.find((field) => fieldErrors[field]);
    if (first) document.getElementById(`field-${first}`)?.focus();
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormMessage(null);

    // 1) Check in the browser first so errors appear immediately
    const { errors: clientErrors } = validateRegistration(
      { ...values, photo: photo ? { size: photo.size, type: photo.type } : null },
      new Date(),
    );
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormMessage("Periksa lagi isian yang ditandai.");
      focusFirstError(clientErrors);
      return;
    }

    // 2) Send to the server; the server checks everything again
    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) formData.set(key, value);
    if (photo) formData.set("photo", photo);

    startTransition(async () => {
      try {
        const result = await submitRegistration(formData);
        if (result.status === "error") {
          setErrors(result.errors);
          setFormMessage(result.message ?? "Periksa lagi isian yang ditandai.");
          focusFirstError(result.errors);
          return;
        }
        try {
          sessionStorage.setItem(APPLICANT_STORAGE_KEY, result.applicantName);
        } catch {
          // sessionStorage blocked (e.g. private mode): the confirmation page will still show a message
        }
        router.push("/daftar/berhasil");
      } catch {
        setFormMessage("Gagal mengirim formulir. Periksa koneksi internet lalu coba lagi.");
      }
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8" aria-describedby={formMessage ? "form-message" : undefined}>
      {formMessage && (
        <p id="form-message" role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {formMessage}
        </p>
      )}

      <FieldGroup title="Data diri">
        <TextField id="fullName" label="Nama lengkap" value={values.fullName} onChange={update("fullName")} error={errors.fullName} autoComplete="name" required />
        <TextField
          id="whatsapp"
          label="Nomor WhatsApp"
          hint="Contoh: 0812 3456 7890"
          value={values.whatsapp}
          onChange={update("whatsapp")}
          error={errors.whatsapp}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField id="birthDate" label="Tanggal lahir" value={values.birthDate} onChange={update("birthDate")} error={errors.birthDate} type="date" autoComplete="bday" required />
          <TextField id="city" label="Kota / domisili" value={values.city} onChange={update("city")} error={errors.city} autoComplete="address-level2" required />
        </div>
      </FieldGroup>

      <FieldGroup title="Di lapangan">
        <ChoiceField id="position" label="Posisi bermain" options={positionOptions} value={values.position} onChange={update("position")} error={errors.position} />
        <ChoiceField id="dominantFoot" label="Kaki dominan" options={footOptions} value={values.dominantFoot} onChange={update("dominantFoot")} error={errors.dominantFoot} />
      </FieldGroup>

      <FieldGroup title="Foto profil">
        <PhotoField preview={photoPreview} fileName={photo?.name} onChange={onPhotoChange} error={errors.photo} />
      </FieldGroup>

      <FieldGroup title="Tambahan">
        <div>
          <FieldLabel htmlFor="field-reason" optional>
            Alasan bergabung
          </FieldLabel>
          <textarea
            id="field-reason"
            value={values.reason}
            onChange={(event) => update("reason")(event.target.value)}
            maxLength={REASON_MAX_LENGTH}
            rows={4}
            aria-invalid={errors.reason ? true : undefined}
            aria-describedby="reason-count"
            className={inputClasses(Boolean(errors.reason), "py-3")}
          />
          <div className="mt-1.5 flex justify-between text-xs text-mute">
            <ErrorText id="reason-error" message={errors.reason} />
            <span id="reason-count" className="ml-auto tabular-nums">
              {values.reason.length}/{REASON_MAX_LENGTH}
            </span>
          </div>
        </div>
      </FieldGroup>

      <div className="flex flex-col gap-4 border-t border-paper-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-mute">Data pribadimu (nomor HP, tanggal lahir) tidak ditampilkan di halaman publik.</p>
        <Button type="submit" disabled={isPending} className="min-w-52">
          {isPending ? "Mengirim…" : (
            <>
              Kirim pendaftaran <ArrowIcon />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

/* ---------- Small form building blocks ---------- */

function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-6 rounded-2xl border border-paper-line bg-white p-5 sm:p-7">
      <legend className="px-2 font-display text-2xl uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}

function FieldLabel({ htmlFor, children, optional = false }: { htmlFor?: string; children: ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-sm font-semibold">
      {children}
      {optional && <span className="ml-2 font-normal text-mute">(opsional)</span>}
    </label>
  );
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={id} className="block text-sm font-medium text-red-700">
      {message}
    </span>
  );
}

const inputClasses = (invalid: boolean, extra = "") =>
  cn(
    "block w-full rounded-xl border bg-paper px-4 text-base text-night placeholder:text-mute/70 focus:border-night focus:outline-none focus:ring-2 focus:ring-brand/40",
    invalid ? "border-red-600" : "border-paper-line",
    extra || "h-12",
  );

function TextField({
  id,
  label,
  hint,
  value,
  onChange,
  error,
  required,
  ...inputProps
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id">) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <FieldLabel htmlFor={`field-${id}`}>{label}</FieldLabel>
      <input
        id={`field-${id}`}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        className={inputClasses(Boolean(error))}
        {...inputProps}
      />
      {hint && !error && (
        <span id={`${id}-hint`} className="mt-1.5 block text-xs text-mute">
          {hint}
        </span>
      )}
      <div className="mt-1.5">
        <ErrorText id={`${id}-error`} message={error} />
      </div>
    </div>
  );
}

function ChoiceField({
  id,
  label,
  options,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const groupId = useId();
  return (
    <div role="radiogroup" aria-labelledby={groupId} aria-describedby={error ? `${id}-error` : undefined} aria-invalid={error ? true : undefined}>
      <p id={groupId} className="mb-2 text-sm font-semibold">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option, index) => (
          <label
            key={option.value}
            className={cn(
              "inline-flex h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
              value === option.value ? "border-night bg-night text-paper" : "border-paper-line bg-paper hover:border-night/40",
              error && value !== option.value && "border-red-300",
            )}
          >
            <input
              id={index === 0 ? `field-${id}` : undefined}
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
      <div className="mt-1.5">
        <ErrorText id={`${id}-error`} message={error} />
      </div>
    </div>
  );
}

function PhotoField({
  preview,
  fileName,
  onChange,
  error,
}: {
  preview: string | null;
  fileName?: string;
  onChange: (file: File | null) => void;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-paper-line bg-paper-2">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of a file that hasn't been uploaded yet
          <img src={preview} alt="Pratinjau foto profil" className="size-full object-cover" />
        ) : (
          <svg viewBox="0 0 24 24" className="size-9 text-mute" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <circle cx="12" cy="9" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
        )}
      </div>
      <div>
        <label
          htmlFor="field-photo"
          className="inline-flex h-11 cursor-pointer items-center rounded-full border border-night/25 px-5 text-sm font-bold uppercase tracking-[0.1em] hover:border-night has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"
        >
          {fileName ? "Ganti foto" : "Pilih foto"}
          <input
            id="field-photo"
            type="file"
            accept={PHOTO_TYPES.join(",")}
            onChange={(event) => onChange(event.target.files?.[0] ?? null)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "photo-error photo-hint" : "photo-hint"}
            className="sr-only"
          />
        </label>
        <p id="photo-hint" className="mt-2 text-xs text-mute">
          {fileName ? `${fileName} · ` : ""}JPG, PNG, atau WEBP, maksimal {PHOTO_MAX_BYTES / 1024 / 1024} MB. Wajah terlihat jelas.
        </p>
        <div className="mt-1.5">
          <ErrorText id="photo-error" message={error} />
        </div>
      </div>
    </div>
  );
}
