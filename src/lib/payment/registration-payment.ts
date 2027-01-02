import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createFintarPayment, fintarMethod, FintarError, getFintarConfig, getFintarPayment, type FintarStatus } from "@/lib/payment/fintar";
import { getSiteUrl } from "@/lib/site-config";
import { createPaymentClient } from "@/lib/supabase/service";
import { createSessionClient } from "@/lib/supabase/server";
import type { PaymentStatus } from "@/lib/membership";

const COLUMNS =
  "id, full_name, whatsapp, status, season, category_name, amount, service_fee, total_amount, payment_method, payment_status, payment_order_id, payment_url, payment_attempt, payment_test";

export interface PayableRegistration {
  id: string;
  full_name: string;
  whatsapp: string;
  status: string;
  season: string | null;
  category_name: string | null;
  amount: number | null;
  service_fee: number | null;
  total_amount: number | null;
  payment_method: string | null;
  payment_status: PaymentStatus;
  payment_order_id: string | null;
  payment_url: string | null;
  payment_attempt: number;
  payment_test: boolean;
}

export const isRegistrationId = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);

const isLocalSite = () => ["localhost", "127.0.0.1"].includes(getSiteUrl().hostname);

/** Both secrets are set, so payments can be created and recorded. */
export const isPaymentConfigured = () => getFintarConfig() !== null && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());

/** Online payment is offered to everyone: always with a live key, with a Sandbox key only on this computer. */
export function isPaymentPublic(): boolean {
  return isPaymentConfigured() && (!getFintarConfig()?.test || isLocalSite());
}

/** On the live site a Sandbox key works for a logged-in admin only, so real registrants never "pay" with test money. */
export async function canUsePayment(): Promise<boolean> {
  if (!isPaymentConfigured()) return false;
  if (isPaymentPublic()) return true;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
  return (roles ?? []).some((row) => row.role === "admin" || row.role === "super_admin");
}

const statusFrom: Record<Exclude<FintarStatus, "pending">, PaymentStatus> = {
  succeeded: "paid",
  expired: "expired",
  canceled: "cancelled",
  failed: "failed",
};

export interface PaymentResult {
  registrationId: string;
  orderId: string;
  status: FintarStatus;
  amount: number;
  livemode: boolean;
  paidAt: string | null;
}

/**
 * Records what Fintar reported. Safe to repeat: a paid registration stays paid.
 * Returns false only when saving failed and it should be tried again.
 */
export async function recordPayment(supabase: SupabaseClient, result: PaymentResult): Promise<boolean> {
  if (result.status === "pending") return true;
  const { data, error } = await supabase
    .from("registrations")
    .select("total_amount, payment_status, payment_order_id, payment_test")
    .eq("id", result.registrationId)
    .maybeSingle();
  if (error) {
    console.error("[payment] read failed:", error.message);
    return false;
  }
  if (!data) return true; // not ours, or already deleted

  const test = !result.livemode;
  if (result.status === "succeeded") {
    if (result.amount !== data.total_amount) {
      console.error(`[payment] amount mismatch for ${result.orderId}: paid ${result.amount}, expected ${data.total_amount}`);
      return true;
    }
    // A real payment replaces a Sandbox one; otherwise what is already paid stays as it is
    if (data.payment_status === "paid" && !(data.payment_test && !test)) {
      if (data.payment_order_id !== result.orderId) console.error(`[payment] second payment ${result.orderId} for an already paid registration: check for a refund`);
      return true;
    }
    const update = await supabase
      .from("registrations")
      .update({ payment_status: "paid", paid_at: result.paidAt ?? new Date().toISOString(), payment_order_id: result.orderId, payment_test: test })
      .eq("id", result.registrationId);
    if (update.error) console.error("[payment] save failed:", update.error.message);
    return !update.error;
  }

  // Expired/failed: only matters for the payment that is open right now
  const update = await supabase
    .from("registrations")
    .update({ payment_status: statusFrom[result.status], payment_url: null })
    .eq("id", result.registrationId)
    .eq("payment_order_id", result.orderId)
    .eq("payment_status", "pending");
  if (update.error) console.error("[payment] save failed:", update.error.message);
  return !update.error;
}

async function load(supabase: SupabaseClient, id: string): Promise<PayableRegistration | null> {
  const { data, error } = await supabase.from("registrations").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`[payment] read failed: ${error.message}`);
  return data as PayableRegistration | null;
}

/** The registration with its latest payment status. An open payment is checked directly with Fintar. */
export async function getRegistrationPayment(id: string): Promise<PayableRegistration | null> {
  const supabase = createPaymentClient();
  if (!supabase || !isRegistrationId(id)) return null;
  const registration = await load(supabase, id);
  if (!registration || registration.payment_status !== "pending" || !registration.payment_order_id) return registration;
  if (registration.payment_test !== getFintarConfig()?.test) return registration;
  try {
    const payment = await getFintarPayment(registration.payment_order_id);
    if (payment.status === "pending") return registration;
    await recordPayment(supabase, {
      registrationId: id,
      orderId: payment.id,
      status: payment.status,
      amount: payment.amount,
      livemode: payment.livemode,
      paidAt: payment.paid_at,
    });
    return await load(supabase, id);
  } catch (error) {
    console.error("[payment] status check failed:", error instanceof Error ? error.message : error);
    return registration;
  }
}

export type StartPaymentResult = { ok: true; url: string } | { ok: false; message: string };

const TRY_LATER = "Halaman pembayaran gagal dibuka. Coba lagi beberapa saat lagi.";

/** Opens the payment page: reuses the open payment, or creates a new one. */
export async function openPayment(id: string, origin: string): Promise<StartPaymentResult> {
  const config = getFintarConfig();
  const supabase = createPaymentClient();
  if (!config || !supabase) return { ok: false, message: "Pembayaran online belum aktif. Hubungi admin." };

  const registration = await getRegistrationPayment(id);
  if (!registration) return { ok: false, message: "Pendaftaran tidak ditemukan." };
  if (registration.payment_status === "paid") return { ok: false, message: "Pendaftaran ini sudah lunas." };
  if (registration.status === "rejected") return { ok: false, message: "Pendaftaran ini tidak diterima, jadi tidak perlu dibayar." };
  if (registration.payment_status === "pending" && registration.payment_url && registration.payment_test === config.test) {
    return { ok: true, url: registration.payment_url };
  }

  const method = fintarMethod(registration.payment_method);
  const { amount, service_fee: fee, total_amount: total } = registration;
  if (!method || !amount || total !== amount + (fee ?? 0)) {
    return { ok: false, message: "Metode pembayaran ini belum tersedia secara online. Hubungi admin." };
  }

  const attempt = registration.payment_attempt + 1;
  try {
    // The same attempt number gives the same key, so a double click never creates two payments
    const payment = await createFintarPayment(
      {
        registrationId: id,
        description: `Member Arzyfa FC ${registration.category_name ?? ""} ${registration.season ?? ""}`.replace(/\s+/g, " ").trim(),
        items: [
          { name: `Member ${registration.category_name ?? "Arzyfa FC"}`, price: amount, quantity: 1 },
          ...(fee ? [{ name: "Biaya layanan", price: fee, quantity: 1 }] : []),
        ],
        customer: { name: registration.full_name, phone: `+${registration.whatsapp}` },
        method,
        returnUrl: new URL(`/pembayaran/${id}`, origin).toString(),
      },
      `${id}-${attempt}`,
    );
    if (!["https://app.fintar.id", "https://api.fintar.id"].includes(new URL(payment.checkout_url).origin)) throw new Error("unexpected checkout address");

    const { error } = await supabase
      .from("registrations")
      .update({
        payment_status: "pending",
        payment_order_id: payment.id,
        payment_url: payment.checkout_url,
        payment_attempt: attempt,
        payment_test: !payment.livemode,
      })
      .eq("id", id)
      .neq("payment_status", "paid");
    if (error) throw new Error(error.message);
    return { ok: true, url: payment.checkout_url };
  } catch (error) {
    console.error("[payment] create failed:", error instanceof FintarError ? `${error.httpStatus} ${error.code}: ${error.message}` : error);
    return { ok: false, message: TRY_LATER };
  }
}
