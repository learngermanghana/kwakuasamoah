import { siteConfig } from "@/lib/site-config";

// Match the store resolution used by integration-bookings.
export function donationStore() {
  return process.env.SEDIFEX_BOOKING_TARGET_STORE_ID ||
    process.env.SEDIFEX_STORE_ID || process.env.NEXT_PUBLIC_SEDIFEX_STORE_ID;
}

export async function checkout(form: FormData) {
  const storeId = donationStore();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const raw = String(form.get("amount") ?? "").trim();
  if (!storeId) return { error: "Online donations are unavailable." };
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(raw) || Number(raw) <= 0)
    return { error: "Enter a positive amount with up to two decimal places." };
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Enter your name and a valid email address." };

  try {
    const endpoint = new URL("/api/donor-portal-sync", process.env.SEDIFEX_SITE_BASE_URL || "https://www.sedifex.com");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeId, donor: { name, email }, amount: Number(raw), currency: "GHS",
        initializePayment: true, sourceChannel: "kwaku-foundation",
        returnUrl: siteConfig.url + "/foundation/return"
      }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000)
    });
    const data = await response.json();
    const url = data?.payment?.authorizationUrl;
    if (response.ok && data?.ok && data.payment?.ok && data.payment.provider === "paystack" &&
        typeof url === "string" && /^https:\/\/checkout\.paystack\.com\/[a-zA-Z0-9_-]+$/.test(url)) {
      return { url };
    }
  } catch {
    // Never log donor details or retry a donation automatically.
  }
  return { error: "We couldn’t open Paystack. Please try again later." };
}
