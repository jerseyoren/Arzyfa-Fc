import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Fintar payment gateway (https://fintar.id/docs/api). Server only.
 * The key decides the mode: ft_test_ = Sandbox (no real money), ft_live_ = real payments.
 */

/** Our payment method code → Fintar's code. Methods not listed here are not available at Fintar. */
const METHOD_CODES: Record<string, string> = {
  qris: "qris",
  bni_va: "va_bni",
  bri_va: "va_bri",
  mandiri_bill: "va_mandiri",
};

export const fintarMethod = (code: string | null): string | null => (code ? (METHOD_CODES[code] ?? null) : null);

export function getFintarConfig(): { key: string; test: boolean } | null {
  const key = process.env.FINTAR_SECRET_KEY?.trim();
  if (!key) return null;
  if (key.startsWith("ft_test_")) return { key, test: true };
  if (key.startsWith("ft_live_")) return { key, test: false };
  console.error("[fintar] FINTAR_SECRET_KEY must start with ft_test_ or ft_live_");
  return null;
}

export type FintarStatus = "pending" | "succeeded" | "expired" | "canceled" | "failed";

export interface FintarPayment {
  id: string;
  status: FintarStatus;
  amount: number;
  livemode: boolean;
  external_id: string | null;
  checkout_url: string;
  paid_at: string | null;
}

export class FintarError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus: number,
    message: string,
  ) {
    super(message);
  }
}

async function request(path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}): Promise<FintarPayment> {
  const config = getFintarConfig();
  if (!config) throw new FintarError("not_configured", 0, "FINTAR_SECRET_KEY is not set");
  const base = process.env.FINTAR_API_URL?.trim() || "https://api.fintar.id";
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${config.key}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.id) {
    const error = body?.error;
    throw new FintarError(error?.code ?? "unknown", response.status, `${error?.message ?? "unexpected response"} (request ${error?.request_id ?? "-"})`);
  }
  return body as FintarPayment;
}

export const getFintarPayment = (id: string) => request(`/v1/transactions/${encodeURIComponent(id)}`);

export function createFintarPayment(
  order: {
    registrationId: string;
    description: string;
    items: Array<{ name: string; price: number; quantity: number }>;
    customer: { name: string; phone: string };
    method: string;
    returnUrl: string;
  },
  idempotencyKey: string,
) {
  return request("/v1/transactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({
      external_id: order.registrationId,
      description: order.description,
      order_items: order.items,
      customer: order.customer,
      payment_methods: [order.method],
      checkout: { steps: ["payment"] },
      return_url: order.returnUrl,
      expires_in_minutes: 1440,
    }),
  });
}

/** Header "Fintar-Signature-V1: t=<unix>,v1=<hex>[,v1=<hex>]", HMAC-SHA256 over "<t>.<raw body>". */
export function verifyFintarSignature(raw: string, header: string | null, secret: string, now = Date.now()): boolean {
  const [first = "", ...signatures] = (header ?? "").split(",").map((part) => part.trim());
  if (!/^t=\d+$/.test(first)) return false;
  const timestamp = first.slice(2);
  if (Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest("hex"));
  return signatures.some((part) => {
    if (!part.startsWith("v1=")) return false;
    const given = Buffer.from(part.slice(3));
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
