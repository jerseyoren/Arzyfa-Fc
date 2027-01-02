"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** While waiting for the payment: checks the status again every 5 seconds, for 5 minutes at most. */
export function PaymentRefresh() {
  const router = useRouter();
  useEffect(() => {
    let left = 60;
    const timer = setInterval(() => {
      if (left-- <= 0) return clearInterval(timer);
      if (!document.hidden) router.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
