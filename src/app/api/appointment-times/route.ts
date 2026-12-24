import { NextResponse } from "next/server";
import { getSedifexConfig, liveConsultationEnabled } from "@/lib/sedifex-booking-config";
import { CONSULTATION_PRODUCT_ID, GHANA_TIMEZONE, isLiveConsultationService, nextGhanaDate, validAppointmentDate, validAppointmentTime } from "@/lib/live-consultation";

function response(payload: Record<string, unknown>, status = 200) {
  return NextResponse.json(payload, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const selected = params.get("serviceId");
  const date = params.get("date");
  if (!liveConsultationEnabled() || !isLiveConsultationService(selected)) {
    return response({ error: "appointments-not-available" }, 404);
  }
  if (!validAppointmentDate(date) || date < nextGhanaDate()
    || date > new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10)
    || params.has("storeId")) {
    return response({ error: "invalid-appointment-query" }, 400);
  }
  const config = getSedifexConfig();
  if (!config.storeId || !config.apiKey) return response({ error: "availability-unavailable" }, 503);

  try {
    const endpoint = new URL("/v1IntegrationBookings", config.baseUrl);
    endpoint.search = new URLSearchParams({ publicAppointments: "1", storeId: config.storeId,
      serviceId: CONSULTATION_PRODUCT_ID, date }).toString();
    const upstream = await fetch(endpoint, {
      headers: { "x-api-key": config.apiKey, "X-Sedifex-Contract-Version": config.contractVersion, Accept: "application/json" },
      cache: "no-store", redirect: "error", signal: AbortSignal.any([req.signal, AbortSignal.timeout(8000)])
    });
    if (upstream.status === 404) return response({ error: "appointments-not-available" }, 404);
    if (!upstream.ok) return response({ error: "availability-unavailable" }, 503);
    const data = await upstream.json();
    if (data?.ok !== true || data.storeId !== config.storeId || data.serviceId !== CONSULTATION_PRODUCT_ID
      || data.date !== date || data.timezone !== GHANA_TIMEZONE || !Array.isArray(data.times)
      || !data.times.every(validAppointmentTime)) {
      return response({ error: "availability-unavailable" }, 503);
    }
    return response({ serviceId: selected, date, timezone: GHANA_TIMEZONE, times: [...new Set(data.times)] });
  } catch {
    return response({ error: "availability-unavailable" }, 503);
  }
}
