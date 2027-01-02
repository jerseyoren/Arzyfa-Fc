import { requireAdmin } from "@/lib/auth/admin";
import { jerseyTypeLabels, paymentStatusLabels, type JerseyType, type PaymentStatus } from "@/lib/membership";
import { registrationStatusLabels } from "@/lib/labels";
import type { RegistrationStatus } from "@/types/domain";

/**
 * Download all registrations as CSV (opens in Excel / Google Sheets).
 * Admin only (requireAdmin + RLS). Contains private data: don't share it publicly.
 */
export async function GET() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("registrations")
    .select(
      "created_at, full_name, whatsapp, season, category_name, renewal_member_code, jersey_type, jersey_size, jersey_name, jersey_number, amount, service_fee, total_amount, payment_method, payment_methods(label), payment_status, payment_test, paid_at, status",
    )
    .order("created_at", { ascending: true })
    .limit(5000);
  if (error) return new Response(`Gagal memuat data: ${error.message}`, { status: 500 });

  const header = [
    "Tanggal daftar",
    "Nama",
    "WhatsApp",
    "Musim",
    "Kategori",
    "No. member lama",
    "Jenis jersey",
    "Ukuran",
    "Nama punggung",
    "Nomor punggung",
    "Harga",
    "Biaya layanan",
    "Total",
    "Metode",
    "Status bayar",
    "Tanggal lunas",
    "Status pendaftaran",
  ];

  // "628120000111" → "+62 812-0000-111" (spaces keep Excel from turning it into a number)
  const phone = (wa: string) => `+62 ${wa.slice(2, 5)}-${wa.slice(5, 9)}-${wa.slice(9)}`;
  const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "");
  const rows = (data ?? []).map((row) => [
    date(row.created_at),
    row.full_name,
    phone(row.whatsapp),
    row.season ?? "",
    row.category_name ?? "",
    row.renewal_member_code ?? "",
    row.jersey_type ? jerseyTypeLabels[row.jersey_type as JerseyType] : "",
    row.jersey_size ?? "",
    row.jersey_name ?? "",
    row.jersey_number ?? "",
    row.amount ?? "",
    row.service_fee ?? "",
    row.total_amount ?? "",
    (row.payment_methods as unknown as { label: string } | null)?.label ?? row.payment_method ?? "",
    `${paymentStatusLabels[row.payment_status as PaymentStatus] ?? row.payment_status}${row.payment_test ? " (uji coba)" : ""}`,
    date(row.paid_at),
    registrationStatusLabels[row.status as RegistrationStatus] ?? row.status,
  ]);

  // Semicolon: Excel with Indonesian settings reads it as separate columns.
  // Values starting with = + - @ are given a ' so Excel doesn't treat them as formulas.
  const cell = (value: unknown) => {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text) && !/^\+[\d -]+$/.test(text)) text = `'${text}`;
    return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pendaftaran-arzyfa-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
