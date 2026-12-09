"use client";

import { useState, useTransition } from "react";
import { approveRegistration, deleteRegistration, rejectRegistration, type ActionState } from "@/app/admin/actions";
import { FormMessage } from "@/components/admin/form-controls";
import { Button } from "@/components/ui/button";

export function RegistrationActions({ registrationId, name, onlyDelete = false }: { registrationId: string; name: string; onlyDelete?: boolean }) {
  const [state, setState] = useState<ActionState>(null);
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<ActionState>) => startTransition(async () => setState(await action()));

  const approve = () => {
    if (!confirm(`Setujui ${name} sebagai member Arzyfa FC? Nomor member akan dibuat otomatis.`)) return;
    run(() => approveRegistration(registrationId));
  };
  const reject = () => {
    if (!confirm(`Tolak pendaftaran ${name}?`)) return;
    run(() => rejectRegistration(registrationId, note));
  };
  const remove = () => {
    if (!confirm(`Hapus permanen pendaftaran ${name} beserta fotonya? Ini tidak bisa dibatalkan.`)) return;
    run(() => deleteRegistration(registrationId));
  };

  if (onlyDelete) {
    return (
      <div className="mt-4 space-y-3">
        <FormMessage state={state} />
        <Button variant="outline-dark" onClick={remove} disabled={isPending}>
          Hapus permanen
        </Button>
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-paper-line bg-white p-5 sm:p-6">
      <h2 className="font-display text-2xl uppercase">Keputusan</h2>
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-3">
        <Button onClick={approve} disabled={isPending}>
          {isPending ? "Memproses…" : "Setujui jadi member"}
        </Button>
        <Button variant="outline-dark" onClick={reject} disabled={isPending}>
          Tolak
        </Button>
        <button type="button" onClick={remove} disabled={isPending} className="px-3 text-sm font-semibold text-red-700 underline-offset-4 hover:underline">
          Hapus (data uji / spam)
        </button>
      </div>
      <div>
        <label htmlFor="review-note" className="mb-1.5 block text-sm font-semibold">
          Catatan penolakan <span className="font-normal text-mute">(opsional, hanya terlihat admin)</span>
        </label>
        <input
          id="review-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={300}
          className="h-11 w-full rounded-xl border border-paper-line px-4 text-sm"
        />
      </div>
    </section>
  );
}
