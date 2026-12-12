"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/app/admin/actions";
import { deleteCategory, saveCategory, saveMembershipSettings, savePaymentMethod } from "@/app/admin/membership-actions";
import { FormMessage, SubmitButton, TextArea, TextInput, useActionForm } from "@/components/admin/form-controls";
import { formatRupiah, serviceFee, type MembershipCategory, type MembershipSettings, type PaymentMethod } from "@/lib/membership";

function Check({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-5 shrink-0 accent-[#FF6600]" />
      <span>
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-xs text-mute">{hint}</span>}
      </span>
    </label>
  );
}

export function SettingsForm({ settings }: { settings: MembershipSettings }) {
  const { state, pending, onSubmit } = useActionForm(saveMembershipSettings);
  const errors = state?.errors ?? {};
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput id="season" name="season" label="Musim" defaultValue={settings.season} error={errors.season} hint="Contoh: 2025–2026" />
        <div className="sm:pt-7">
          <Check name="registrationOpen" label="Pendaftaran dibuka" defaultChecked={settings.registrationOpen} hint="Matikan untuk menutup formulir di situs." />
        </div>
      </div>
      <TextArea id="terms" name="terms" label="Ketentuan member (satu per baris)" rows={4} defaultValue={settings.terms.join("\n")} error={errors.terms} />
      <SubmitButton pending={pending}>Simpan pengaturan</SubmitButton>
    </form>
  );
}

export function CategoryForm({ category, onDone }: { category: MembershipCategory | null; onDone?: () => void }) {
  const { state, pending, onSubmit } = useActionForm(async (formData) => {
    const result = await saveCategory(category?.id ?? null, formData);
    if (result?.ok && !category) onDone?.();
    return result;
  });
  const [deleteState, setDeleteState] = useState<ActionState>(null);
  const [deleting, startDelete] = useTransition();
  const errors = state?.errors ?? {};
  const prefix = category?.id ?? "new";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormMessage state={state} />
      <FormMessage state={deleteState} />
      <div className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr]">
        <TextInput id={`${prefix}-name`} name="name" label="Nama kategori" defaultValue={category?.name ?? ""} error={errors.name} />
        <TextInput id={`${prefix}-price`} name="price" label="Harga (Rp)" inputMode="numeric" defaultValue={category ? String(category.price) : ""} error={errors.price} hint="Angka saja, contoh 339900" />
        <TextInput id={`${prefix}-sort`} name="sortOrder" label="Urutan" inputMode="numeric" defaultValue={String(category?.sortOrder ?? 5)} error={errors.sortOrder} />
      </div>
      <TextArea id={`${prefix}-includes`} name="includes" label="Isi paket (satu per baris)" rows={4} defaultValue={category?.includes.join("\n") ?? ""} error={errors.includes} />
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <Check name="includesJersey" label="Termasuk jersey" defaultChecked={category?.includesJersey ?? true} hint="Pendaftar mengisi ukuran, nama & nomor punggung." />
        <Check name="isRenewal" label="Renewal (member lama)" defaultChecked={category?.isRenewal ?? false} hint="Isi nomor member lama, tanpa jersey & foto." />
        <Check name="active" label="Tampilkan di formulir" defaultChecked={category?.active ?? true} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pending={pending}>{category ? "Simpan kategori" : "Tambah kategori"}</SubmitButton>
        {category && (
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (!confirm(`Hapus kategori ${category.name}?`)) return;
              startDelete(async () => setDeleteState(await deleteCategory(category.id)));
            }}
            className="px-3 text-sm font-semibold text-red-700 hover:underline disabled:opacity-50"
          >
            Hapus
          </button>
        )}
      </div>
    </form>
  );
}

export function NewCategory() {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="h-10 rounded-full bg-night px-5 text-xs font-bold uppercase tracking-[0.1em] text-paper">
        + Tambah kategori
      </button>
    );
  }
  return (
    <div className="rounded-2xl border border-dashed border-paper-line bg-white p-5">
      <CategoryForm category={null} onDone={() => setOpen(false)} />
    </div>
  );
}

export function MethodForm({ method, examplePrice }: { method: PaymentMethod; examplePrice: number }) {
  const { state, pending, onSubmit } = useActionForm((formData) => savePaymentMethod(method.code, formData));
  const errors = state?.errors ?? {};
  const prefix = `m-${method.code}`;
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <TextInput id={`${prefix}-label`} name="label" label="Nama di formulir" defaultValue={method.label} error={errors.label} />
        <TextInput id={`${prefix}-pct`} name="feePercent" label="Biaya (%)" inputMode="decimal" defaultValue={String(method.feePercent)} error={errors.feePercent} />
        <TextInput id={`${prefix}-flat`} name="feeFlat" label="Biaya tetap (Rp)" inputMode="numeric" defaultValue={String(method.feeFlat)} error={errors.feeFlat} />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Check name="active" label="Tampilkan" defaultChecked={method.active} />
        <span className="text-xs text-mute">
          Contoh untuk {formatRupiah(examplePrice)}: biaya layanan {formatRupiah(serviceFee(examplePrice, method))}
        </span>
        <SubmitButton pending={pending} variant="outline-dark" className="ml-auto">
          Simpan
        </SubmitButton>
      </div>
    </form>
  );
}
