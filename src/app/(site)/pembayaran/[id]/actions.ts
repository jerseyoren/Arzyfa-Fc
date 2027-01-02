"use server";

import { headers } from "next/headers";
import { canUsePayment, openPayment, type StartPaymentResult } from "@/lib/payment/registration-payment";
import { getSiteUrl } from "@/lib/site-config";

export async function startPayment(registrationId: string): Promise<StartPaymentResult> {
  if (!(await canUsePayment())) return { ok: false, message: "Pembayaran online belum aktif. Hubungi admin." };
  // On this computer the port can differ; everywhere else the site's own address is used
  const site = getSiteUrl();
  const host = (await headers()).get("host") ?? "";
  const origin = site.hostname === "localhost" && /^localhost:\d+$/.test(host) ? `http://${host}` : site.origin;
  return openPayment(String(registrationId), origin);
}
