"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/app/admin/actions";
import { setPaymentStatus } from "@/app/admin/membership-actions";
import { FormMessage } from "@/components/admin/form-controls";

/** Mark paid/unpaid manually (for transfers that didn't go through online payment) */
export function PaymentToggle({ registrationId, paid, total }: { registrationId: string; paid: boolean; total: string }) {
  const [state, setState] = useState<ActionState>(null);
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    const question = paid
      ? "Kembalikan status bayar ke “Belum bayar”?"
      : `Tandai LUNAS? Pastikan uang ${total} benar-benar sudah masuk ke rekening.`;
    if (!confirm(question)) return;
    startTransition(async () => setState(await setPaymentStatus(registrationId, !paid)));
  };

  return (
    <div className="mt-4 space-y-3">
      <FormMessage state={state} />
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={
          paid
            ? "text-sm font-semibold text-red-700 hover:underline disabled:opacity-50"
            : "inline-flex h-11 items-center rounded-full bg-[#1f9d55] px-5 text-sm font-bold text-white hover:bg-[#188a49] disabled:opacity-50"
        }
      >
        {pending ? "Menyimpan…" : paid ? "Batalkan status lunas" : "Tandai lunas (transfer manual)"}
      </button>
    </div>
  );
}
