"use client";

import { useState, useTransition } from "react";
import { resetContent, saveContent, type ContentActionState } from "@/app/admin/content-actions";
import { FormMessage } from "@/components/admin/form-controls";
import { Button } from "@/components/ui/button";
import {
  LIMITS,
  logoSizeLabels,
  type ClubFactsContent,
  type ClubIntroContent,
  type AffiliationsContent,
  type ContactContent,
  type ContentKey,
  type GalleryContent,
  type HeroContent,
  type JoinContent,
  type LogoSize,
  type PastPartnersContent,
  type SiteContent,
  type SponsorsContent,
} from "@/lib/content/schema";
import { ImageField, ListEditor, TextAreaField, TextField, type PendingImage, type PendingImages } from "./fields";

/** Vercel accepts max ~4.5 MB per upload; keep a margin */
const MAX_BATCH_BYTES = 4 * 1024 * 1024;

let tokenCounter = 0;
const newToken = () => `t${Date.now().toString(36)}${(tokenCounter++).toString(36)}`;

export function ContentEditor<K extends ContentKey>({ sectionKey, initial, isCustom }: { sectionKey: K; initial: SiteContent[K]; isCustom: boolean }) {
  const [draft, setDraft] = useState<SiteContent[K]>(initial);
  const [pending, setPending] = useState<PendingImages>({});
  const [state, setState] = useState<ContentActionState>(null);
  const [isPending, startTransition] = useTransition();
  const errors = state?.errors ?? {};

  /** Store a new image and return its temporary reference "upload:<token>" */
  const addImage = (image: PendingImage): string => {
    const token = newToken();
    setPending((current) => ({ ...current, [token]: image }));
    return `upload:${token}`;
  };

  const onSave = () => {
    const payload = JSON.stringify(draft);
    const used = Object.entries(pending).filter(([token]) => payload.includes(`upload:${token}`));
    const total = used.reduce((sum, [, image]) => sum + image.blob.size, 0);
    if (total > MAX_BATCH_BYTES) {
      setState({ ok: false, message: "Foto baru terlalu banyak untuk sekali simpan. Simpan sebagian dulu, lalu tambahkan sisanya." });
      return;
    }
    const formData = new FormData();
    formData.set("payload", payload);
    for (const [token, image] of used) {
      formData.set(`file:${token}`, image.blob, `${token}.${image.kind === "photo" ? "jpg" : "png"}`);
      formData.set(`kind:${token}`, image.kind);
    }
    startTransition(async () => {
      const result = await saveContent(sectionKey, formData);
      setState(result);
      if (result?.ok) setPending({});
    });
  };

  const onReset = () => {
    if (!confirm("Kembalikan bagian ini ke isi awal? Perubahan yang pernah disimpan akan hilang.")) return;
    startTransition(async () => {
      const result = await resetContent(sectionKey);
      setState(result);
      if (result?.ok) window.location.reload();
    });
  };

  const common = { pending, addImage, errors };

  return (
    <div className="space-y-6">
      <FormMessage state={state} />
      <section className="space-y-5 rounded-2xl border border-paper-line bg-white p-5 sm:p-6">
        {sectionKey === "hero" && <HeroForm value={draft as HeroContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "club_intro" && <ClubIntroForm value={draft as ClubIntroContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "club_facts" && <ClubFactsForm value={draft as ClubFactsContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "sponsors" && <SponsorsForm value={draft as SponsorsContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "past_partners" && <PastPartnersForm value={draft as PastPartnersContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "gallery" && <GalleryForm value={draft as GalleryContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "join" && <JoinForm value={draft as JoinContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "affiliations" && <AffiliationsForm value={draft as AffiliationsContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
        {sectionKey === "contact" && <ContactForm value={draft as ContactContent} onChange={(value) => setDraft(value as SiteContent[K])} {...common} />}
      </section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-paper-line bg-paper-2/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <Button onClick={onSave} disabled={isPending}>
          {isPending ? "Menyimpan…" : "Simpan & tampilkan"}
        </Button>
        {isCustom && (
          <button type="button" onClick={onReset} disabled={isPending} className="px-3 text-sm font-semibold text-red-700 hover:underline">
            Kembalikan ke isi awal
          </button>
        )}
        <a href="/" target="_blank" rel="noopener" className="ml-auto text-sm font-semibold underline underline-offset-4">
          Lihat situs ↗
        </a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Per-section forms                                                   */
/* ------------------------------------------------------------------ */

interface FormProps<T> {
  value: T;
  onChange: (value: T) => void;
  pending: PendingImages;
  addImage: (image: PendingImage) => string;
  errors: Record<string, string>;
}

function HeroForm({ value, onChange, pending, addImage, errors }: FormProps<HeroContent>) {
  const set = (patch: Partial<HeroContent>) => onChange({ ...value, ...patch });
  return (
    <>
      <TextField label="Label kecil (di atas judul)" value={value.kicker} max={LIMITS.kicker} onChange={(kicker) => set({ kicker })} error={errors.kicker} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Judul baris 1" value={value.titleLine1} max={LIMITS.titleLine} onChange={(titleLine1) => set({ titleLine1 })} error={errors.titleLine1} />
        <TextField label="Judul baris 2" value={value.titleLine2} max={LIMITS.titleLine} onChange={(titleLine2) => set({ titleLine2 })} error={errors.titleLine2} required={false} />
      </div>
      <TextAreaField label="Kalimat pembuka" value={value.intro} max={LIMITS.intro} onChange={(intro) => set({ intro })} error={errors.intro} rows={3} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Tombol oranye (ke Daftar member)" value={value.primaryCta} max={LIMITS.cta} onChange={(primaryCta) => set({ primaryCta })} error={errors.primaryCta} />
        <TextField label="Tombol kedua (ke Hasil pertandingan)" value={value.secondaryCta} max={LIMITS.cta} onChange={(secondaryCta) => set({ secondaryCta })} error={errors.secondaryCta} />
      </div>
      <ImageField label="Foto latar" value={value.image} pending={pending} kind="photo" onPick={(image) => set({ image: addImage(image) })} error={errors.image} hint="Disarankan foto mendatar (landscape). Bagian atas-tengah foto paling terlihat." />
      <TextField label="Deskripsi foto (untuk pembaca layar)" value={value.imageAlt} max={LIMITS.alt} onChange={(imageAlt) => set({ imageAlt })} error={errors.imageAlt} />
    </>
  );
}

function ClubIntroForm({ value, onChange, pending, addImage, errors }: FormProps<ClubIntroContent>) {
  const set = (patch: Partial<ClubIntroContent>) => onChange({ ...value, ...patch });
  return (
    <>
      <TextField label="Label kecil" value={value.kicker} max={LIMITS.kicker} onChange={(kicker) => set({ kicker })} error={errors.kicker} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Judul baris 1" value={value.titleLine1} max={LIMITS.titleLine} onChange={(titleLine1) => set({ titleLine1 })} error={errors.titleLine1} />
        <TextField label="Judul baris 2" value={value.titleLine2} max={LIMITS.titleLine} onChange={(titleLine2) => set({ titleLine2 })} error={errors.titleLine2} required={false} />
      </div>
      <TextAreaField label="Paragraf" value={value.paragraph} max={LIMITS.paragraph} onChange={(paragraph) => set({ paragraph })} error={errors.paragraph} rows={5} />
      <ImageField label="Foto" value={value.image} pending={pending} kind="photo" onPick={(image) => set({ image: addImage(image) })} error={errors.image} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Deskripsi foto" value={value.imageAlt} max={LIMITS.alt} onChange={(imageAlt) => set({ imageAlt })} error={errors.imageAlt} />
        <TextField label="Keterangan di bawah foto" value={value.caption} max={LIMITS.caption} onChange={(caption) => set({ caption })} error={errors.caption} required={false} />
      </div>
    </>
  );
}

function ClubFactsForm({ value, onChange, errors }: FormProps<ClubFactsContent>) {
  return (
    <>
      {errors.items && <p className="text-sm font-medium text-red-700">{errors.items}</p>}
      <ListEditor
        items={value.items}
        max={LIMITS.maxFacts}
        addLabel="Tambah baris"
        newItem={() => ({ label: "", value: "" })}
        itemLabel={(item) => item.label || "Baris baru"}
        onChange={(items) => onChange({ items })}
        renderItem={(item, index, update) => (
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
            <TextField label="Judul" value={item.label} max={LIMITS.factLabel} onChange={(label) => update({ label })} error={errors[`items.${index}.label`]} />
            <TextField label="Isi" value={item.value} max={LIMITS.factValue} onChange={(text) => update({ value: text })} error={errors[`items.${index}.value`]} />
          </div>
        )}
      />
    </>
  );
}

const sizeOptions = (Object.keys(logoSizeLabels) as LogoSize[]).map((size) => ({ value: size, label: logoSizeLabels[size] }));

function SponsorsForm({ value, onChange, pending, addImage, errors }: FormProps<SponsorsContent>) {
  return (
    <>
      <TextField label="Musim (tampil sebagai “Sponsor resmi …”)" value={value.season} max={LIMITS.season} onChange={(season) => onChange({ ...value, season })} error={errors.season} hint="Contoh: 2025–2026" />
      <ListEditor
        items={value.items}
        max={LIMITS.maxSponsors}
        addLabel="Tambah sponsor"
        newItem={() => ({ name: "", logo: null, size: "md" as LogoSize })}
        itemLabel={(item) => item.name || "Sponsor baru"}
        onChange={(items) => onChange({ ...value, items })}
        renderItem={(item, index, update) => (
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="space-y-4">
              <TextField label="Nama sponsor" value={item.name} max={LIMITS.name} onChange={(name) => update({ name })} error={errors[`items.${index}.name`]} />
              <label className="block text-sm font-semibold">
                Ukuran logo di strip
                <select value={item.size} onChange={(event) => update({ size: event.target.value as LogoSize })} className="mt-1.5 block h-11 w-full rounded-xl border border-paper-line bg-white px-3 text-sm">
                  {sizeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <ImageField label="Logo" value={item.logo} pending={pending} kind="logo" onPick={(image) => update({ logo: addImage(image) })} onRemove={() => update({ logo: null })} hint="PNG transparan paling bagus. Tanpa logo, nama sponsor tampil sebagai teks." />
          </div>
        )}
      />
    </>
  );
}

function PastPartnersForm({ value, onChange, pending, addImage, errors }: FormProps<PastPartnersContent>) {
  return (
    <>
      <TextField label="Judul bagian" value={value.title} max={LIMITS.title} onChange={(title) => onChange({ ...value, title })} error={errors.title} />
      <ListEditor
        items={value.items}
        max={LIMITS.maxPartners}
        addLabel="Tambah partner"
        newItem={() => ({ name: "", logo: null })}
        itemLabel={(item) => item.name || "Partner baru"}
        onChange={(items) => onChange({ ...value, items })}
        renderItem={(item, index, update) => (
          <div className="grid gap-4 lg:grid-cols-2">
            <TextField label="Nama partner" value={item.name} max={LIMITS.name} onChange={(name) => update({ name })} error={errors[`items.${index}.name`]} />
            <ImageField label="Logo (opsional)" value={item.logo} pending={pending} kind="logo" onPick={(image) => update({ logo: addImage(image) })} onRemove={() => update({ logo: null })} />
          </div>
        )}
      />
    </>
  );
}

function GalleryForm({ value, onChange, pending, addImage, errors }: FormProps<GalleryContent>) {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Label kecil" value={value.kicker} max={LIMITS.kicker} onChange={(kicker) => onChange({ ...value, kicker })} error={errors.kicker} />
        <TextField label="Judul" value={value.title} max={LIMITS.title} onChange={(title) => onChange({ ...value, title })} error={errors.title} />
      </div>
      <p className="text-xs text-mute">Foto pertama tampil paling besar. Urutkan dengan tombol ↑ ↓.</p>
      <ListEditor
        items={value.items}
        max={LIMITS.maxGallery}
        itemLabel={(item) => item.caption || "Foto"}
        onChange={(items) => onChange({ ...value, items })}
        renderItem={(item, index, update) => (
          <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
            <ImageField label="Foto" value={item.image} pending={pending} kind="photo" onPick={(image) => update({ image: addImage(image) })} error={errors[`items.${index}.image`]} />
            <div className="space-y-4">
              <TextField label="Keterangan" value={item.caption} max={LIMITS.caption} onChange={(caption) => update({ caption })} error={errors[`items.${index}.caption`]} required={false} />
              <TextField label="Deskripsi foto" value={item.alt} max={LIMITS.alt} onChange={(alt) => update({ alt })} error={errors[`items.${index}.alt`]} />
            </div>
          </div>
        )}
      />
      {value.items.length < LIMITS.maxGallery &&
        (adding ? (
          <div className="rounded-xl border border-dashed border-paper-line p-4">
            <ImageField
              label="Foto baru"
              value={null}
              pending={pending}
              kind="photo"
              onPick={(image) => {
                onChange({ ...value, items: [...value.items, { image: addImage(image), alt: "Foto Arzyfa FC", caption: "" }] });
                setAdding(false);
              }}
            />
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="h-10 rounded-full bg-night px-5 text-xs font-bold uppercase tracking-[0.1em] text-paper">
            + Tambah foto
          </button>
        ))}
    </>
  );
}

function AffiliationsForm({ value, onChange }: FormProps<AffiliationsContent>) {
  const options: Array<{ key: keyof AffiliationsContent; label: string }> = [
    { key: "showArzyfaRaja", label: "Tampilkan PT Arzyfa Raja Indoteknik" },
    { key: "showSwanz", label: "Tampilkan Swanz Men's Barbershop" },
  ];
  return (
    <>
      <p className="text-sm text-mute">Berlaku untuk bagian Afiliasi di beranda dan halaman Klub, baris Afiliasi di Profil klub, dan bagian bawah situs.</p>
      {options.map(({ key, label }) => (
        <label key={key} className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
          <input type="checkbox" checked={value[key]} onChange={(event) => onChange({ ...value, [key]: event.target.checked })} className="size-5 shrink-0 accent-[#FF6600]" />
          {label}
        </label>
      ))}
      <p className="text-xs text-mute">Logo Swanz di strip sponsor diatur terpisah di bagian Sponsor resmi.</p>
    </>
  );
}

function ContactForm({ value, onChange, errors }: FormProps<ContactContent>) {
  const set = (patch: Partial<ContactContent>) => onChange({ ...value, ...patch });
  return (
    <>
      <p className="text-sm text-mute">Semua isian di sini tampil untuk umum. Kolom yang kosong tidak ditampilkan.</p>
      <TextField label="Nama pemilik / penanggung jawab" value={value.ownerName} max={LIMITS.name} onChange={(ownerName) => set({ ownerName })} error={errors.ownerName} hint="Samakan dengan KTP dan rekening yang didaftarkan ke iPaymu." required={false} />
      <TextAreaField label="Alamat operasional (opsional)" value={value.address} max={LIMITS.address} onChange={(address) => set({ address })} error={errors.address} rows={2} />
      <TextField label="Email" value={value.email} max={LIMITS.url} onChange={(email) => set({ email })} error={errors.email} />
      <TextField label="Tautan Instagram" value={value.instagram} max={LIMITS.url} onChange={(instagram) => set({ instagram })} error={errors.instagram} hint="Contoh: https://instagram.com/namaakun" required={false} />
      <TextField label="Jam layanan" value={value.hours} max={LIMITS.title} onChange={(hours) => set({ hours })} error={errors.hours} hint="Contoh: Senin–Sabtu, 09.00–17.00 WIB" required={false} />
    </>
  );
}

function JoinForm({ value, onChange, pending, addImage, errors }: FormProps<JoinContent>) {
  const set = (patch: Partial<JoinContent>) => onChange({ ...value, ...patch });
  return (
    <>
      <TextField label="Label kecil" value={value.kicker} max={LIMITS.kicker} onChange={(kicker) => set({ kicker })} error={errors.kicker} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Judul baris 1" value={value.titleLine1} max={LIMITS.titleLine} onChange={(titleLine1) => set({ titleLine1 })} error={errors.titleLine1} />
        <TextField label="Judul baris 2 (oranye)" value={value.titleHighlight} max={LIMITS.titleLine} onChange={(titleHighlight) => set({ titleHighlight })} error={errors.titleHighlight} required={false} />
      </div>
      <TextAreaField label="Kalimat" value={value.subtitle} max={LIMITS.intro} onChange={(subtitle) => set({ subtitle })} error={errors.subtitle} rows={2} />
      <TextField label="Teks tombol" value={value.cta} max={LIMITS.cta} onChange={(cta) => set({ cta })} error={errors.cta} />
      <ImageField label="Foto latar (dibuat agak gelap)" value={value.image} pending={pending} kind="photo" onPick={(image) => set({ image: addImage(image) })} error={errors.image} />
    </>
  );
}
