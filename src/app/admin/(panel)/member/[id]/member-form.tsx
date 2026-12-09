"use client";

import { updateMember } from "@/app/admin/actions";
import { FormMessage, SelectInput, SubmitButton, TextInput, useActionForm } from "@/components/admin/form-controls";
import { footOptions, positionOptions } from "@/lib/registration";

interface MemberDefaults {
  displayName: string;
  position: string;
  dominantFoot: string;
  status: string;
  isPublic: boolean;
  fullName: string;
  whatsapp: string;
  birthDate: string;
  city: string;
}

const statusOptions = [
  { value: "approved", label: "Disetujui" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Tidak aktif" },
];

export function MemberForm({ profileId, defaults }: { profileId: string; defaults: MemberDefaults }) {
  const { state, pending, onSubmit } = useActionForm((formData) => updateMember(profileId, null, formData));
  const errors = state?.errors ?? {};

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <FormMessage state={state} />

      <p className="text-xs font-bold uppercase tracking-[0.16em] text-mute">Tampil di situs</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput id="displayName" name="displayName" label="Nama tampil" defaultValue={defaults.displayName} error={errors.displayName} required />
        <SelectInput id="status" name="status" label="Status" defaultValue={defaults.status} options={statusOptions} error={errors.status} />
        <SelectInput id="position" name="position" label="Posisi" defaultValue={defaults.position} options={positionOptions} error={errors.position} />
        <SelectInput id="dominantFoot" name="dominantFoot" label="Kaki dominan" defaultValue={defaults.dominantFoot} options={footOptions} error={errors.dominantFoot} />
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="isPublic" defaultChecked={defaults.isPublic} className="size-4 accent-[#ff6600]" />
        Tampilkan profil & ranking pemain ini di situs publik
      </label>

      <p className="pt-2 text-xs font-bold uppercase tracking-[0.16em] text-mute">Data pribadi (hanya admin)</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput id="fullName" name="fullName" label="Nama lengkap" defaultValue={defaults.fullName} error={errors.fullName} required />
        <TextInput id="whatsapp" name="whatsapp" type="tel" label="Nomor WhatsApp" defaultValue={defaults.whatsapp} error={errors.whatsapp} required />
        <TextInput id="birthDate" name="birthDate" type="date" label="Tanggal lahir" defaultValue={defaults.birthDate} error={errors.birthDate} required />
        <TextInput id="city" name="city" label="Kota / domisili" defaultValue={defaults.city} error={errors.city} required />
      </div>

      <SubmitButton pending={pending}>Simpan perubahan</SubmitButton>
    </form>
  );
}
