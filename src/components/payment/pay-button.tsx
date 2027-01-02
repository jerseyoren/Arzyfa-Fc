"use client";

import { useState, useTransition } from "react";
import { startPayment } from "@/app/(site)/pembayaran/[id]/actions";
import { ArrowIcon, Button } from "@/components/ui/button";

export function PayButton({ registrationId, label }: { registrationId: string; label: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [pending, startTransition] = useTransition();

  const pay = () =>
    startTransition(async () => {
      setMessage(null);
      try {
        const result = await startPayment(registrationId);
        if (!result.ok) return setMessage(result.message);
        setLeaving(true);
        window.location.assign(result.url);
      } catch {
        setMessage("Tidak ada koneksi. Periksa internet lalu coba lagi.");
      }
    });

  return (
    <div>
      <Button onClick={pay} disabled={pending || leaving}>
        {pending || leaving ? "Membuka pembayaran…" : label} <ArrowIcon />
      </Button>
      {message && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
          {message}
        </p>
      )}
    </div>
  );
}
