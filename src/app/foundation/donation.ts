function integrationKey() {
  return (process.env.SEDIFEX_INTEGRATION_API_KEY || process.env.SEDIFEX_PRODUCTS_API_KEY ||
    process.env.SEDIFEX_BOOKING_API_KEY || "").trim();
}

// Match the store resolution used by integration-bookings.
export function donationStore() {
  if (!integrationKey()) return undefined;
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
  if (!name || name.length > 120 || email.length > 220 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Enter your name and a valid email address." };

  try {
    const base = process.env.SEDIFEX_API_BASE_URL || process.env.SEDIFEX_INTEGRATION_API_BASE_URL ||
      "https://us-central1-sedifex-web.cloudfunctions.net";
    const endpoint = new URL("/v1FoundationDonation", base);
    if (endpoint.protocol !== "https:") throw new Error("Invalid checkout endpoint");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": integrationKey(),
        "X-Sedifex-Contract-Version": process.env.SEDIFEX_CONTRACT_VERSION || "2026-04-13"
      },
      body: JSON.stringify({ storeId, customer: { name, email }, amount: Number(raw), currency: "GHS" }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(18000)
    });
    const data = await response.json();
    const url = data?.checkoutUrl;
    if (response.ok && data?.ok === true && /^KWF-[a-f0-9-]{36}$/.test(data.reference) &&
        typeof url === "string" && /^https:\/\/checkout\.paystack\.com\/[a-zA-Z0-9_-]+$/.test(url)) {
      return { url };
    }
  } catch {
    // Never log donor details or retry a donation automatically.
  }
  return { error: "We couldn’t open Paystack. Please try again later." };
}
