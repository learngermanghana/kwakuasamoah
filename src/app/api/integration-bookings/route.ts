import { NextResponse } from "next/server";
import { getSedifexConfig, liveConsultationEnabled, type SedifexConfig } from "@/lib/sedifex-booking-config";
import { CONSULTATION_PRODUCT_ID, GHANA_TIMEZONE, isLiveConsultationService, validAppointmentDate, validAppointmentTime, nextGhanaDate } from "@/lib/live-consultation";
import { cleanBookingContact, validateBookingContact } from "@/lib/booking-validation";

type BookingPayload = {
  idempotencyKey?: string;
  serviceId?: string;
  serviceName?: string;
  bookingDate?: string;
  bookingTime?: string;
  notes?: string;
  quantity?: number | string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  website?: string;
  paymentAmount?: number | string;
  paymentMethod?: string;
  attributes?: Record<string, unknown>;
};

function cleanString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function cleanOptionalString(value: unknown) {
  const cleaned = cleanString(value);
  return cleaned || undefined;
}

function toPositiveNumber(value: unknown) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return undefined;
  return amount;
}

function normalizeServiceId(serviceId?: string) {
  if (!serviceId) return undefined;
  const cleaned = serviceId.trim();
  if (!cleaned.toLowerCase().startsWith("draft-")) return cleaned;
  const withoutPrefix = cleaned.slice("draft-".length).trim();
  return withoutPrefix || undefined;
}

function getHeaders(config: SedifexConfig): Record<string, string> {
  const apiKey = config.apiKey || "";

  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-api-key": apiKey,
    Authorization: `Bearer ${apiKey}`,
    "X-Sedifex-Contract-Version": config.contractVersion
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function resolveNestedString(data: Record<string, unknown>, path: string[]) {
  let current: unknown = data;

  for (const key of path) {
    const next = asRecord(current);
    current = next[key];
  }

  return cleanOptionalString(current);
}

function resolveBookingId(data: Record<string, unknown>) {
  return (
    resolveNestedString(data, ["bookingId"]) ||
    resolveNestedString(data, ["id"]) ||
    resolveNestedString(data, ["booking", "bookingId"]) ||
    resolveNestedString(data, ["booking", "id"]) ||
    resolveNestedString(data, ["data", "bookingId"]) ||
    resolveNestedString(data, ["data", "id"])
  );
}

function resolveCheckoutUrl(data: Record<string, unknown>) {
  return (
    resolveNestedString(data, ["checkoutUrl"]) ||
    resolveNestedString(data, ["authorizationUrl"]) ||
    resolveNestedString(data, ["authorization_url"]) ||
    resolveNestedString(data, ["checkout", "checkoutUrl"]) ||
    resolveNestedString(data, ["checkout", "authorizationUrl"]) ||
    resolveNestedString(data, ["checkout", "authorization_url"]) ||
    resolveNestedString(data, ["data", "checkoutUrl"]) ||
    resolveNestedString(data, ["data", "authorizationUrl"]) ||
    resolveNestedString(data, ["data", "authorization_url"])
  );
}

function resolveTrackingFields(data: Record<string, unknown>) {
  return {
    reference:
      resolveNestedString(data, ["reference"]) ||
      resolveNestedString(data, ["data", "reference"]) ||
      resolveNestedString(data, ["checkout", "reference"]),
    sedifexOrderId:
      resolveNestedString(data, ["sedifexOrderId"]) ||
      resolveNestedString(data, ["data", "sedifexOrderId"]),
    orderId: resolveNestedString(data, ["orderId"]) || resolveNestedString(data, ["data", "orderId"]),
    clientOrderId:
      resolveNestedString(data, ["clientOrderId"]) ||
      resolveNestedString(data, ["client_order_id"]) ||
      resolveNestedString(data, ["data", "clientOrderId"]) ||
      resolveNestedString(data, ["data", "client_order_id"]),
    bookingId:
      resolveNestedString(data, ["bookingId"]) ||
      resolveNestedString(data, ["data", "bookingId"]) ||
      resolveNestedString(data, ["metadata", "bookingId"])
  };
}

type ServicePricing = {
  amount: number;
  currency: "GHS" | "USD";
  priceGhs?: number;
  priceUsd?: number;
  exchangeRateUpdatedAt?: string;
};

async function resolveServicePricing(config: SedifexConfig, serviceId: string, serviceName?: string, exactOnly = false): Promise<ServicePricing | undefined> {
  const endpoint = new URL("/v1IntegrationProducts", config.baseUrl);
  endpoint.searchParams.set("storeId", config.storeId || "");

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      "x-api-key": config.apiKey || "",
      "X-Sedifex-Contract-Version": config.contractVersion,
      Accept: "application/json"
    },
    cache: "no-store"
  });

  if (!response.ok) {
    return undefined;
  }

  const payload = asRecord(await response.json().catch(() => ({})));
  const publicServices = Array.isArray(payload.publicServices) ? payload.publicServices : [];
  const publicProducts = Array.isArray(payload.publicProducts) ? payload.publicProducts : [];
  const products = Array.isArray(payload.products) ? payload.products : [];
  const items = [...publicServices, ...publicProducts, ...products].map(asRecord);

  const normalizedId = normalizeServiceId(serviceId);

  const match = items.find((item) => {
    const itemId = normalizeServiceId(cleanOptionalString(item.id));
    const itemName = cleanOptionalString(item.name);
    if (exactOnly) return item.id === serviceId;
    if (liveConsultationEnabled() && isLiveConsultationService(item.id)) return false;

    if (normalizedId && itemId && normalizedId === itemId) return true;
    if (serviceName && itemName && serviceName === itemName) return true;
    return false;
  });

  if (!match) return undefined;

  const amount = toPositiveNumber(match.price ?? match.unitPrice ?? match.amount);
  if (!amount) return undefined;

  const currency = cleanString(match.currency).toUpperCase() === "USD" ? "USD" : "GHS";
  const priceGhs = toPositiveNumber(match.priceGhs) || (currency === "GHS" ? amount : undefined);
  const priceUsd = toPositiveNumber(match.priceUsd) || (currency === "USD" ? amount : undefined);

  return {
    amount,
    currency,
    priceGhs,
    priceUsd,
    exchangeRateUpdatedAt: cleanOptionalString(match.exchangeRateUpdatedAt)
  };
}

async function verifiedConsultationPolicy(config: SedifexConfig) {
  try {
    // Safety check only on final submit, not on every date selection.
    // A live checkout is disabled until Sedifex enables strict overlap protection.
    const url = new URL("/v1IntegrationBookings", config.baseUrl);
    url.search = new URLSearchParams({ publicCatalog: "1", slug: "~" + config.storeId }).toString();
    const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!response.ok) return false;
    const data = await response.json();
    return data?.storeId === config.storeId && data.availability?.strict === true && data.availability?.enforce === true
      && Array.isArray(data.directServices) && data.directServices.some((service: Record<string, unknown> | null) =>
        service?.id === CONSULTATION_PRODUCT_ID && service.requiresAppointment === true && service.quoteRequired !== true);
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const requestBody = asRecord(await req.json().catch(() => ({})));
  const booking = requestBody as BookingPayload;

  if (cleanString(booking.website)) {
    return NextResponse.json({ ok: false, error: "invalid-request", message: "Booking could not be created." }, { status: 400 });
  }

  const contact = cleanBookingContact(booking);
  const contactErrors = validateBookingContact(contact);
  const fieldErrors = Object.fromEntries(Object.entries(contactErrors).filter((entry) => Boolean(entry[1])));

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { ok: false, error: "invalid-contact-data", message: "Please correct your contact details before checkout.", fieldErrors },
      { status: 400 }
    );
  }

  const customerName = contact.customerName;
  const customerEmail = contact.customerEmail;
  const customerPhone = contact.customerPhone;
  const config = getSedifexConfig();

  if (!config.apiKey || !config.storeId) {
    return NextResponse.json(
      { ok: false, error: "sedifex-not-configured", message: "Sedifex booking integration is not configured." },
      { status: 500 }
    );
  }
  const rawServiceId = cleanOptionalString(booking.serviceId);
  const liveConsultation = liveConsultationEnabled() && isLiveConsultationService(rawServiceId);
  const serviceId = liveConsultation ? CONSULTATION_PRODUCT_ID : normalizeServiceId(rawServiceId);
  const serviceName = liveConsultation ? "Consultation Booking" : cleanOptionalString(booking.serviceName) || "Service booking";
  const bookingDate = cleanOptionalString(booking.bookingDate);
  const bookingTime = cleanOptionalString(booking.bookingTime);
  const paymentMethod = cleanOptionalString(booking.paymentMethod) || "paystack";

  if (!serviceId) return NextResponse.json({ ok: false, error: "missing-service", message: "Service is required." }, { status: 400 });
  if (!bookingDate) return NextResponse.json({ ok: false, error: "missing-booking-date", message: "Booking date is required." }, { status: 400 });
  if (!bookingTime) return NextResponse.json({ ok: false, error: "missing-booking-time", message: "Booking time is required." }, { status: 400 });

  if (liveConsultation && (!validAppointmentDate(bookingDate) || bookingDate < nextGhanaDate() || !validAppointmentTime(bookingTime))) {
    return NextResponse.json({ ok: false, error: "invalid-appointment", message: "Choose an available future date and time in Ghana time." }, { status: 400 });
  }

  if (liveConsultation && !await verifiedConsultationPolicy(config)) {
    return NextResponse.json({ ok: false, error: "appointment-policy-not-ready",
      message: "Live consultation booking is not ready right now. Please contact us for help." }, { status: 503 });
  }

  const pageUrl = cleanOptionalString(asRecord(booking.attributes).pageUrl) || req.headers.get("referer") || undefined;

  const pricing = await resolveServicePricing(config, serviceId, serviceName, liveConsultation);

  if (!pricing) {
    return NextResponse.json(
      { ok: false, error: "missing-price", message: "Service price could not be confirmed from Sedifex before checkout." },
      { status: 400 }
    );
  }

  if (pricing.currency === "USD" && !pricing.priceGhs) {
    return NextResponse.json(
      {
        ok: false,
        error: "currency-conversion-unavailable",
        message: "The USD service price is available, but its GHS checkout conversion is not ready yet. Please try again shortly."
      },
      { status: 503 }
    );
  }

  // Keep the amount and currency in the catalog's original denomination.
  // Sedifex owns the GHS conversion and checkout fees.
  const amount = pricing.amount;
  const checkoutCurrency = pricing.currency;
  const idempotencyKey = cleanString(booking.idempotencyKey);
  if (!/^[a-zA-Z0-9_-]{20,120}$/.test(idempotencyKey)) {
    return NextResponse.json({ ok: false, error: "missing-request-key", message: "Refresh the booking form and try again." }, { status: 400 });
  }
  const syncRequestedAt = new Date().toISOString();
  const bookingPayload = {
    idempotencyKey,
    initializePayment: true,
    returnUrl: config.checkoutReturnUrl,
    sourceChannel: "client_website",
    serviceId,
    serviceName,
    customer: { name: customerName, phone: customerPhone, email: customerEmail },
    customerName,
    customerPhone,
    customerEmail,
    bookingDate,
    bookingTime,
    quantity: 1,
    notes: cleanOptionalString(booking.notes),
    paymentMethod,
    paymentAmount: amount,
    depositAmount: amount,
    bookingStatus: "booked",
    paymentCollectionMode: "online_checkout",
    paymentStatus: "pending",
    syncStatus: "pending",
    syncRequestedAt,
    attributes: {
      source: "website_booking_form",
      sourceChannel: "client_website",
      sourceLabel: "Client website",
      channel: "client-website",
      orderType: "service",
      websiteName: "kwakulotteryy.com",
      pageUrl,
      bookingDate,
      bookingTime,
      serviceName,
      paymentMethod,
      payment_method: paymentMethod,
      paymentAmount: amount,
      depositAmount: amount,
      listedAmount: pricing.amount,
      listedCurrency: pricing.currency,
      priceGhs: pricing.priceGhs,
      priceUsd: pricing.priceUsd,
      exchangeRateUpdatedAt: pricing.exchangeRateUpdatedAt,
      paymentStatus: "pending",
      paymentCollectionMode: "online_checkout",
      syncStatus: "pending",
      syncRequestedAt,
      ...(liveConsultation
        ? { timezone: GHANA_TIMEZONE, locale: cleanString(asRecord(booking.attributes).locale).slice(0, 32) || undefined }
        : asRecord(booking.attributes)),
      currency: checkoutCurrency
    }
  };

  const bookingEndpoint = new URL("/v1IntegrationBookings", config.baseUrl);
  bookingEndpoint.searchParams.set("storeId", config.storeId);

  const bookingResponse = await fetch(bookingEndpoint, {
    method: "POST",
    headers: getHeaders(config),
    body: JSON.stringify(bookingPayload),
    cache: "no-store"
  });

  const bookingData = asRecord(await bookingResponse.json().catch(() => ({})));
  const requestId = bookingResponse.headers.get("x-sedifex-request-id") || undefined;

  if (!bookingResponse.ok) {
    console.error("Sedifex booking create failed", {
      status: bookingResponse.status,
      code: cleanOptionalString(bookingData.error),
      requestId,
      serviceId,
      storeId: config.storeId
    });

    return NextResponse.json(
      {
        ok: false,
        error: cleanOptionalString(bookingData.error) || "booking-request-failed",
        message: cleanOptionalString(bookingData.message) || "Booking could not be created.",
        requestId
      },
      { status: bookingResponse.status }
    );
  }

  const bookingId = resolveBookingId(bookingData);
  if (!bookingId) {
    return NextResponse.json(
      { ok: false, error: "missing-booking-id", message: "Booking created but booking ID was not returned.", requestId },
      { status: 502 }
    );
  }

  const tracking = resolveTrackingFields(bookingData);
  function trustedUrl(value: unknown, recovery = false) {
    try {
      const url = new URL(cleanString(value));
      if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
      if (recovery) return url.hostname === "pay.sedifex.com" && /^\/booking-payment\/[a-f0-9]{64}$/.test(url.pathname) ? url.toString() : undefined;
      return url.hostname === "checkout.paystack.com" ? url.toString() : undefined;
    } catch { return undefined; }
  }
  const checkoutUrl = trustedUrl(resolveCheckoutUrl(bookingData) || bookingData.paymentUrl);
  const alreadyPaid = ["paid", "success", "settled", "verified"].includes(cleanString(bookingData.paymentStatus).toLowerCase());
  const recoveryUrl = trustedUrl(bookingData.recoveryUrl, true);
  // Never issue a second checkout request for an already-created booking.
  // Redirect to Sedifex's recovery link if initialization failed.
  return NextResponse.json({
    ok: true,
    bookingId,
    reference: cleanOptionalString(bookingData.paymentReference) || tracking.reference || bookingId,
    checkoutUrl: checkoutUrl || recoveryUrl,
    paymentRecoveryRequired: !checkoutUrl && !alreadyPaid,
    message: alreadyPaid ? "Your existing booking payment has already been recorded." : checkoutUrl ? "Booking saved. Redirecting to secure checkout." :
      recoveryUrl ? "Booking saved. Continue using the secure Sedifex payment link." :
      "Your booking is saved, but payment could not open. Contact us with reference " + (tracking.reference || bookingId) + ". Do not make another booking."
  });
}
