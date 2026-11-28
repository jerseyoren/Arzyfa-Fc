"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { buttonClasses } from "@/components/ui/button";
import { buildWhatsAppLink, registrationMessage } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { APPLICANT_STORAGE_KEY } from "@/lib/registration";

const LOADING = "__loading__";

function readApplicantName(): string | null {
  try {
    return sessionStorage.getItem(APPLICANT_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Confirmation after the form passes validation. The applicant's name comes from this tab's sessionStorage. */
export function RegistrationSuccess({ adminNumber }: { adminNumber: string | null }) {
  const applicantName = useSyncExternalStore(
    () => () => {},
    readApplicantName,
    () => LOADING,
  );

  if (applicantName === LOADING) {
    return <div className="h-64 animate-pulse rounded-2xl bg-paper-2" aria-label="Memuat" />;
  }

  if (!applicantName) {
    return (
      <div className="rounded-2xl border border-paper-line bg-white p-8">
        <h2 className="font-display text-3xl uppercase">Data pendaftaran tidak ditemukan</h2>
        <p className="mt-3 text-mute">Halaman ini muncul setelah formulir pendaftaran dikirim. Silakan isi formulirnya dulu.</p>
        <Link href="/daftar" className={cn(buttonClasses("primary"), "mt-6")}>
          Ke formulir pendaftaran
        </Link>
      </div>
    );
  }

  const whatsAppHref = adminNumber ? buildWhatsAppLink(adminNumber, applicantName) : null;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-paper-line bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-mute">Langkah berikutnya</p>
        <h2 className="mt-2 font-display text-3xl uppercase sm:text-4xl">Kabari admin lewat WhatsApp</h2>
        <p className="mt-3 text-mute">
          Tekan tombol di bawah. WhatsApp akan terbuka dengan pesan yang sudah terisi. Pesan <strong>tidak terkirim
          otomatis</strong>: kamu yang menekan tombol kirim.
        </p>

        <figure className="mt-6 rounded-xl bg-[#e7fbe8] p-4 text-sm leading-relaxed text-night">
          <figcaption className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-mute">Pratinjau pesan</figcaption>
          {registrationMessage(applicantName)}
        </figure>

        {whatsAppHref ? (
          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-12 items-center justify-center gap-3 rounded-full bg-[#1f9d55] px-7 text-[13px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#188a49]"
          >
            <WhatsAppIcon /> Buka WhatsApp
          </a>
        ) : (
          <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Nomor WhatsApp admin belum diatur.</strong> Isi <code>NEXT_PUBLIC_ADMIN_WHATSAPP_NUMBER</code> di file{" "}
            <code>.env.local</code>, lalu jalankan ulang server.
          </div>
        )}
      </div>

      <ol className="grid gap-4 sm:grid-cols-3">
        {[
          { title: "Formulir", text: "Selesai.", done: true },
          { title: "WhatsApp admin", text: "Kirim pesan di atas.", done: false },
          { title: "Persetujuan", text: "Admin memeriksa dan memberi nomor member.", done: false },
        ].map((step, index) => (
          <li key={step.title} className={cn("rounded-2xl border p-5", step.done ? "border-night bg-night text-paper" : "border-paper-line bg-white")}>
            <span className={cn("font-display text-2xl", step.done ? "text-brand" : "text-mute")}>{index + 1}</span>
            <p className="mt-3 font-semibold">{step.title}</p>
            <p className={cn("mt-1 text-sm", step.done ? "text-mute-dark" : "text-mute")}>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4 5.2 5.2 0 0 0 3.2.7 2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}
