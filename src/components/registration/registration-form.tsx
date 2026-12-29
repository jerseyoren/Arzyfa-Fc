"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition, type ReactNode } from "react";
import { submitRegistration } from "@/app/(site)/daftar/actions";
import { ArrowIcon, Button } from "@/components/ui/button";
import {
  JERSEY_NAME_MAX,
  formatRupiah,
  jerseySizes,
  jerseyTypeOptions,
  orderTotal,
  serviceFee,
  type MembershipOffer,
} from "@/lib/membership";
import {
  APPLICANT_STORAGE_KEY,
  footOptions,
  PHOTO_MAX_BYTES,
  PHOTO_TYPES,
  positionOptions,
  REASON_MAX_LENGTH,
  validateApplication,
  type FieldErrors,
  type RegistrationField,
} from "@/lib/registration";
import { cn } from "@/lib/utils";

const emptyValues = {
  categoryId: "",
  memberCode: "",
  paymentMethod: "",
  fullName: "",
  whatsapp: "",
  birthDate: "",
  city: "",
  position: "",
  dominantFoot: "",
  reason: "",
  jerseyType: "",
  jerseySize: "",
  jerseyName: "",
  jerseyNumber: "",
};
type TextValues = typeof emptyValues;

const fieldOrder: RegistrationField[] = [
  "category",
  "memberCode",
  "fullName",
  "whatsapp",
  "birthDate",
  "city",
  "position",
  "dominantFoot",
  "photo",
  "jerseyType",
  "jerseySize",
  "jerseyName",
  "jerseyNumber",
  "reason",
  "paymentMethod",
];

export function RegistrationForm({ offer }: { offer: MembershipOffer }) {
  const router = useRouter();
  const [values, setValues] = useState<TextValues>(emptyValues);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const category = offer.categories.find((item) => item.id === values.categoryId) ?? null;
  const method = offer.methods.find((item) => item.code === values.paymentMethod) ?? null;
  const totals = category && method ? orderTotal(category, method) : null;

  // Free the photo preview's memory when the photo changes or the page closes
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const update = (field: keyof TextValues) => (value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    const errorKey = field === "categoryId" ? "category" : field;
    if (errors[errorKey as RegistrationField]) setErrors((current) => ({ ...current, [errorKey]: undefined }));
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
    const { errors: clientErrors } = validateApplication(
      { ...values, photo: photo ? { size: photo.size, type: photo.type } : null },
      offer,
      new Date(),
    );
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormMessage("Periksa lagi isian yang ditandai.");
      focusFirstError(clientErrors);
      return;
    }
    if (!agreed) {
      setFormMessage("Centang persetujuan ketentuan member terlebih dahulu.");
      document.getElementById("field-agree")?.focus();
      return;
    }

    // 2) Send to the server; the server checks everything again and computes the price itself
    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) formData.set(key, value);
    if (photo && !category?.isRenewal) formData.set("photo", photo);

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
          sessionStorage.setItem(APPLICANT_STORAGE_KEY, JSON.stringify(result.summary));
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
      <FieldGroup title="1. Pilih kategori">
        <div role="radiogroup" aria-label="Kategori member" aria-describedby={errors.category ? "category-error" : undefined} className="grid gap-3 sm:grid-cols-2">
          {offer.categories.map((item, index) => {
            const selected = item.id === values.categoryId;
            return (
              <label
                key={item.id}
                className={cn(
                  "relative flex cursor-pointer flex-col rounded-2xl border-2 p-5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
                  selected ? "border-brand bg-brand/5" : "border-paper-line bg-paper hover:border-night/40",
                )}
              >
                <input
                  id={index === 0 ? "field-category" : undefined}
                  type="radio"
                  name="categoryId"
                  aria-label={`${item.name}, ${formatRupiah(item.price)}`}
                  value={item.id}
                  checked={selected}
                  onChange={() => update("categoryId")(item.id)}
                  className="sr-only"
                />
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-2xl uppercase leading-none">{item.name}</span>
                  <span
                    aria-hidden="true"
                    className={cn("mt-0.5 size-5 shrink-0 rounded-full border-2", selected ? "border-brand bg-brand shadow-[inset_0_0_0_3px_white]" : "border-paper-line bg-white")}
                  />
                </span>
                <span className="mt-2 font-display text-3xl text-brand-text">{formatRupiah(item.price)}</span>
                <span className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-mute">
                  {item.isRenewal ? "Member lama · tanpa jersey" : item.includesJersey ? "Termasuk jersey" : "Tanpa jersey"}
                </span>
                {item.includes.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {item.includes.map((thing) => (
                      <li key={thing} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium ring-1 ring-paper-line">
                        {thing}
                      </li>
                    ))}
                  </ul>
                )}
              </label>
            );
          })}
        </div>
        <ErrorText id="category-error" message={errors.category} />
        {offer.settings.terms.length > 0 && (
          <ul className="space-y-1.5 border-t border-paper-line pt-5 text-sm text-mute">
            {offer.settings.terms.map((term) => (
              <li key={term} className="flex gap-2">
                <span aria-hidden="true" className="text-brand">
                  •
                </span>
                {term}
              </li>
            ))}
          </ul>
        )}
      </FieldGroup>

      {category?.isRenewal && (
        <FieldGroup title="2. Data member lama">
          <TextField
            id="memberCode"
            label="Nomor member lama"
            hint="Tertulis di kartu member, contoh ARZYFA-00012"
            value={values.memberCode}
            onChange={update("memberCode")}
            error={errors.memberCode}
            autoCapitalize="characters"
            required
          />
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
        </FieldGroup>
      )}

      {category && !category.isRenewal && (
        <>
          <FieldGroup title="2. Data diri">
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
            <ChoiceField id="position" label="Posisi bermain" options={positionOptions} value={values.position} onChange={update("position")} error={errors.position} />
            <ChoiceField id="dominantFoot" label="Kaki dominan" options={footOptions} value={values.dominantFoot} onChange={update("dominantFoot")} error={errors.dominantFoot} />
            <div>
              <p className="mb-3 text-sm font-semibold">Foto profil</p>
              <PhotoField preview={photoPreview} fileName={photo?.name} onChange={onPhotoChange} error={errors.photo} />
            </div>
          </FieldGroup>

          {category.includesJersey && (
            <FieldGroup title="3. Jersey">
              <ChoiceField id="jerseyType" label="Jenis jersey" options={[...jerseyTypeOptions]} value={values.jerseyType} onChange={update("jerseyType")} error={errors.jerseyType} />
              <ChoiceField
                id="jerseySize"
                label="Ukuran"
                options={jerseySizes.map((size) => ({ value: size, label: size }))}
                value={values.jerseySize}
                onChange={update("jerseySize")}
                error={errors.jerseySize}
              />
              <div className="grid gap-6 sm:grid-cols-[2fr_1fr]">
                <TextField
                  id="jerseyName"
                  label="Nama punggung"
                  hint={`Maksimal ${JERSEY_NAME_MAX} huruf, dicetak huruf besar`}
                  value={values.jerseyName}
                  onChange={(value) => update("jerseyName")(value.toUpperCase())}
                  error={errors.jerseyName}
                  maxLength={JERSEY_NAME_MAX}
                  autoCapitalize="characters"
                  required
                />
                <TextField
                  id="jerseyNumber"
                  label="Nomor punggung"
                  hint="0–99"
                  value={values.jerseyNumber}
                  onChange={(value) => update("jerseyNumber")(value.replace(/\D/g, "").slice(0, 2))}
                  error={errors.jerseyNumber}
                  inputMode="numeric"
                  required
                />
              </div>
            </FieldGroup>
          )}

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
                rows={3}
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
        </>
      )}

      {category && (
        <FieldGroup title="Pembayaran">
          <div role="radiogroup" aria-label="Metode pembayaran" aria-describedby={errors.paymentMethod ? "paymentMethod-error" : undefined} className="grid gap-2">
            {offer.methods.map((item, index) => {
              const selected = item.code === values.paymentMethod;
              const fee = serviceFee(category.price, item);
              return (
                <label
                  key={item.code}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
                    selected ? "border-night bg-night text-paper" : "border-paper-line bg-paper hover:border-night/40",
                  )}
                >
                  <input
                    id={index === 0 ? "field-paymentMethod" : undefined}
                    type="radio"
                    name="paymentMethod"
                    aria-label={item.label}
                    value={item.code}
                    checked={selected}
                    onChange={() => update("paymentMethod")(item.code)}
                    className="sr-only"
                  />
                  <span className="flex-1 text-sm font-semibold">{item.label}</span>
                  <span className={cn("text-xs tabular-nums", selected ? "text-mute-dark" : "text-mute")}>
                    {fee > 0 ? `+ ${formatRupiah(fee)} biaya layanan` : "Tanpa biaya layanan"}
                  </span>
                </label>
              );
            })}
          </div>
          <ErrorText id="paymentMethod-error" message={errors.paymentMethod} />

          <dl className="space-y-2 rounded-xl bg-paper-2 p-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt>Member {category.name}</dt>
              <dd className="tabular-nums">{formatRupiah(category.price)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-mute">
              <dt>Biaya layanan pembayaran</dt>
              <dd className="tabular-nums">{totals ? formatRupiah(totals.fee) : "pilih metode"}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-paper-line pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-3xl tabular-nums">{totals ? formatRupiah(totals.total) : "–"}</dd>
            </div>
          </dl>

          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              id="field-agree"
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-[#FF6600]"
            />
            <span>
              Saya sudah membaca dan menyetujui ketentuan member musim {offer.settings.season},{" "}
              <a href="/syarat-ketentuan" target="_blank" className="font-semibold underline underline-offset-4">
                Syarat & Ketentuan
              </a>
              , dan{" "}
              <a href="/kebijakan-refund" target="_blank" className="font-semibold underline underline-offset-4">
                Kebijakan Refund
              </a>
              .
            </span>
          </label>
        </FieldGroup>
      )}

      {formMessage && (
        <p id="form-message" role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {formMessage}
        </p>
      )}

      {category && (
        <div className="flex flex-col gap-4 border-t border-paper-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-mute">Data pribadimu (nomor HP, tanggal lahir) tidak ditampilkan di halaman publik.</p>
          <Button type="submit" disabled={isPending} className="min-w-52">
            {isPending ? (
              "Mengirim…"
            ) : (
              <>
                Kirim pendaftaran <ArrowIcon />
              </>
            )}
          </Button>
        </div>
      )}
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
