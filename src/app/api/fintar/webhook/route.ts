import { getFintarConfig, verifyFintarSignature, type FintarStatus } from "@/lib/payment/fintar";
import { isRegistrationId, recordPayment } from "@/lib/payment/registration-payment";
import { createPaymentClient } from "@/lib/supabase/service";

const handled = new Set(["payment.paid", "payment.expired", "payment.failed"]);

/** Fintar calls this address when a payment is paid, expired or failed. Only signed messages are accepted. */
export async function POST(request: Request) {
  const secret = process.env.FINTAR_WEBHOOK_SECRET?.trim();
  const config = getFintarConfig();
  const supabase = createPaymentClient();
  if (!secret || !config || !supabase) return new Response("not configured", { status: 503 });

  const raw = await request.text();
  if (!verifyFintarSignature(raw, request.headers.get("Fintar-Signature-V1"), secret)) {
    return new Response("invalid signature", { status: 400 });
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("invalid body", { status: 400 });
  }
  const data = event?.data;
  // A test message never counts on a site that uses the live key, and the other way around
  if (!handled.has(event?.type) || event.livemode !== !config.test || !data || !isRegistrationId(String(data.external_id))) {
    return new Response("ignored");
  }

  const saved = await recordPayment(supabase, {
    registrationId: data.external_id,
    orderId: String(data.payment_request_id),
    status: data.status as FintarStatus,
    amount: Number(data.amount),
    livemode: event.livemode,
    paidAt: data.paid_at ?? null,
  });
  // Anything but 2xx makes Fintar send it again later
  return saved ? new Response("ok") : new Response("try again", { status: 500 });
}
