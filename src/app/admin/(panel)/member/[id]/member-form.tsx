"use client";

import { createMember, updateMember, type ActionState } from "@/app/admin/actions";
import { prepareImage } from "@/components/admin/content/fields";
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

/** profileId null = add a new member */
export function MemberForm({ profileId, defaults }: { profileId: string | null; defaults: MemberDefaults }) {
  const { state, pending, onSubmit } = useActionForm(async (formData) => {
    // Phone photos are often too big to send: shrink them in the browser first
    const photo = formData.get("photo");
    if (photo instanceof File && photo.size > 0) {
      try {
        formData.set("photo", await prepareImage(photo, "photo"), "foto.jpg");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Foto tidak bisa dibaca.";
        return { ok: false, message, errors: { photo: message } } satisfies ActionState;
      }
    }
    return profileId ? updateMember(profileId, formData) : createMember(formData);
  });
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
      <TextInput
        id="photo"
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        label={profileId ? "Ganti foto (opsional)" : "Foto (opsional)"}
        hint="JPG, PNG, atau WEBP. Tanpa foto, inisial nama yang tampil."
        error={errors.photo}
        className="block w-full text-sm file:mr-4 file:h-10 file:cursor-pointer file:rounded-full file:border-0 file:bg-night file:px-5 file:text-sm file:font-semibold file:text-paper"
      />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="isPublic" defaultChecked={defaults.isPublic} className="size-4 accent-[#ff6600]" />
        Tampilkan profil & ranking pemain ini di situs publik
      </label>
      {!profileId && (
        <p className="text-xs text-mute">
          Pastikan orangnya setuju nama dan fotonya tampil. Untuk yang di bawah umur, minta izin orang tuanya.
        </p>
      )}

      <p className="pt-2 text-xs font-bold uppercase tracking-[0.16em] text-mute">Data pribadi (hanya admin)</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput id="fullName" name="fullName" label="Nama lengkap" hint="Kosongkan kalau sama dengan nama tampil." defaultValue={defaults.fullName} error={errors.fullName} />
        <TextInput id="whatsapp" name="whatsapp" type="tel" label="Nomor WhatsApp (opsional)" defaultValue={defaults.whatsapp} error={errors.whatsapp} />
        <TextInput id="birthDate" name="birthDate" type="date" label="Tanggal lahir (opsional)" defaultValue={defaults.birthDate} error={errors.birthDate} />
        <TextInput id="city" name="city" label="Kota / domisili (opsional)" defaultValue={defaults.city} error={errors.city} />
      </div>

      <SubmitButton pending={pending}>{profileId ? "Simpan perubahan" : "Tambah member"}</SubmitButton>
    </form>
  );
}
