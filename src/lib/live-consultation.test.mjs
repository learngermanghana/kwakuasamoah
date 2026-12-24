import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(file, overrides = {}) {
  const input = readFileSync(new URL(file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(input, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  const req = createRequire(import.meta.url);
  vm.runInThisContext("(function(require,module,exports){" + outputText + "\n})")(key => overrides[key] ?? req(key), module, module.exports);
  return module.exports;
}

const live = load("./live-consultation.ts");
const storeId = "fixture-store";
const config = { baseUrl: "https://fixture.example", storeId, apiKey: "fixture-secret-key", contractVersion: "2026-04-13", checkoutReturnUrl: "https://fixture.example/return" };
const routeDeps = enabled => ({
  "next/server": { NextResponse: { json: (data, init) => Response.json(data, init) } },
  "@/lib/sedifex-booking-config": { getSedifexConfig: () => config, liveConsultationEnabled: () => enabled },
  "@/lib/live-consultation": live,
  "@/lib/booking-validation": load("./booking-validation.js")
});
const date = live.nextGhanaDate();
const alias = "service-study-abroad-guidance-4ff4c2";
const validIdentity = { customerName: "Fixture Customer", customerPhone: "+12025550142", customerEmail: "fixture@example.com" };
const requestTimes = (id = alias, dateValue = date, extra = "") => new Request("https://fixture.example/api/appointment-times?" + new URLSearchParams({ serviceId: id, date: dateValue }) + extra);
const requestBooking = (fields = {}) => new Request("https://fixture.example/api/integration-bookings", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
    ...validIdentity, serviceId: alias, serviceName: "Consultation Booking", bookingDate: date, bookingTime: "10:00", idempotencyKey: "booking-fixture-attempt",
    ...fields
  })
});

test("GET fetches only selected Ghana date and exact canonical service, with no browser secret", async t => {
  const { GET } = load("../app/api/appointment-times/route.ts", routeDeps(true));
  const fetch = t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url.pathname, "/v1IntegrationBookings");
    assert.deepEqual(Object.fromEntries(url.searchParams), { publicAppointments: "1", storeId, serviceId: live.CONSULTATION_PRODUCT_ID, date });
    assert.equal(opts.headers["x-api-key"], config.apiKey);
    assert.equal(opts.cache, "no-store");
    assert.equal(opts.redirect, "error");
    return Response.json({ ok: true, storeId, serviceId: live.CONSULTATION_PRODUCT_ID, date, timezone: "Africa/Accra", times: ["09:00", "10:00"] });
  });
  const response = await GET(requestTimes());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), { serviceId: alias, date, timezone: "Africa/Accra", times: ["09:00", "10:00"] });
  assert.equal(fetch.mock.callCount(), 1);
});

test("GET denies non-consultation, disabled rollout, malformed dates, and client-selected store before upstream", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw Error("Unexpected upstream call"); });
  const { GET } = load("../app/api/appointment-times/route.ts", routeDeps(true));
  assert.equal((await GET(requestTimes("other-service"))).status, 404);
  assert.equal((await GET(requestTimes(alias, "2027-02-30"))).status, 400);
  assert.equal((await GET(requestTimes(alias, date, "&storeId=foreign-store"))).status, 400);
  assert.equal((await load("../app/api/appointment-times/route.ts", routeDeps(false)).GET(requestTimes())).status, 404);
  assert.equal(fetch.mock.callCount(), 0);
});

test("GET preserves actual empty slots; a mismatched response fails instead of inventing times", async t => {
  let responseDate = date;
  t.mock.method(globalThis, "fetch", async () => Response.json({
    ok: true, storeId, serviceId: live.CONSULTATION_PRODUCT_ID, date: responseDate, timezone: "Africa/Accra", times: []
  }));
  const { GET } = load("../app/api/appointment-times/route.ts", routeDeps(true));
  assert.deepEqual((await (await GET(requestTimes())).json()).times, []);
  responseDate = "2025-01-01";
  assert.equal((await GET(requestTimes())).status, 503);
});

test("POST fails closed before pricing/booking when the store has not enabled appointment enforcement", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ storeId,
    availability: { strict: false, enforce: false }, directServices: [{ id: live.CONSULTATION_PRODUCT_ID, requiresAppointment: false }]
  }));
  const { POST } = load("../app/api/integration-bookings/route.ts", routeDeps(true));
  const result = await POST(requestBooking());
  assert.equal(result.status, 503);
  assert.equal((await result.json()).error, "appointment-policy-not-ready");
  assert.equal(fetch.mock.callCount(), 1);
});

test("POST sends the exact appointment and existing store price/idempotency, then propagates 409", async t => {
  t.mock.method(console, "error", () => {});
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    calls.push({ url, opts });
    if (url.searchParams.has("publicCatalog")) return Response.json({ storeId,
      availability: { strict: true, enforce: true }, directServices: [{ id: live.CONSULTATION_PRODUCT_ID, requiresAppointment: true }]
    });
    if (url.pathname.endsWith("/v1IntegrationProducts")) return Response.json({ publicServices: [
      { id: "wrong-product", name: "Consultation Booking", price: 1, currency: "GHS" },
      { id: live.CONSULTATION_PRODUCT_ID, name: "Consultation Booking", price: 300, currency: "GHS" }
    ] });
    return Response.json({ error: "appointment-unavailable" }, { status: 409 });
  });
  const { POST } = load("../app/api/integration-bookings/route.ts", routeDeps(true));
  const response = await POST(requestBooking({ paymentAmount: 1, attributes: { timezone: "Pacific/Auckland", listedAmount: 1, sourceChannel: "untrusted" } }));
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, "appointment-unavailable");
  assert.equal(calls.length, 3);
  const { url, opts } = calls[2];
  assert.deepEqual(Object.fromEntries(url.searchParams), { storeId });
  const booking = JSON.parse(opts.body);
  assert.equal(booking.serviceId, live.CONSULTATION_PRODUCT_ID);
  assert.equal(booking.bookingDate, date);
  assert.equal(booking.bookingTime, "10:00");
  assert.equal(booking.idempotencyKey, "booking-fixture-attempt");
  assert.equal(booking.attributes.timezone, "Africa/Accra");
  assert.equal(booking.paymentAmount, 300);
  assert.equal(booking.attributes.listedAmount, 300);
  assert.equal(booking.attributes.sourceChannel, "client_website");
  assert.equal(booking.sourceChannel, "client_website");
  assert.equal(booking.initializePayment, true);
  assert.deepEqual(live.filterConflictedTime(["10:00", "10:30"], new Set(["10:00"])), ["10:30"]);
});

test("legacy nonappointment POST does not start live availability or policy reads", async t => {
  t.mock.method(console, "error", () => {});
  const paths = [];
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    paths.push([url.pathname, url.searchParams.has("publicCatalog")]);
    if (url.pathname.endsWith("v1IntegrationProducts")) return Response.json({ publicServices: [{ id: "legacy", name: "Legacy", price: 400, currency: "GHS" }] });
    assert.equal(JSON.parse(opts.body).serviceId, "legacy");
    return Response.json({ error: "fixture-stop" }, { status: 409 });
  });
  const { POST } = load("../app/api/integration-bookings/route.ts", routeDeps(true));
  assert.equal((await POST(requestBooking({ serviceId: "legacy", serviceName: "Legacy" }))).status, 409);
  assert.deepEqual(paths, [["/v1IntegrationProducts", false], ["/v1IntegrationBookings", false]]);
});

test("consultation date horizon includes day 90 but not today or day 91", () => {
  const bounds = live.consultationDateBounds(Date.parse("2026-12-31T23:59:59Z"));
  assert.deepEqual(bounds, { min: "2027-01-01", max: "2027-03-31" });
  assert.equal(live.dateInConsultationWindow("2026-12-31", bounds), false);
  assert.equal(live.dateInConsultationWindow("2027-01-01", bounds), true);
  assert.equal(live.dateInConsultationWindow("2027-03-31", bounds), true);
  assert.equal(live.dateInConsultationWindow("2027-04-01", bounds), false);
});

test("sequential conflicts stay hidden across refreshes and preserve other date and service slots", () => {
  const conflicts = new Map();
  const key = JSON.stringify([alias, date]);
  const other = JSON.stringify([alias, "2027-01-01"]);
  const times = ["09:00", "10:00", "10:30"];
  live.rememberConflictedTime(conflicts, key, "09:00");
  live.rememberConflictedTime(conflicts, other, "10:30");
  live.rememberConflictedTime(conflicts, key, "10:00");
  assert.deepEqual(live.filterConflictedTime(times, conflicts.get(key)), ["10:30"]);
  assert.deepEqual(live.filterConflictedTime(times, conflicts.get(other)), ["09:00", "10:00"]);
});

test("GET and POST reject day 91 without an upstream call", async t => {
  const future = new Date(Date.now() + 91 * 86_400_000).toISOString().slice(0, 10);
  const { GET } = load("../app/api/appointment-times/route.ts", routeDeps(true));
  const { POST } = load("../app/api/integration-bookings/route.ts", routeDeps(true));
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw Error("Unexpected upstream call"); });
  assert.equal((await GET(requestTimes(alias, future))).status, 400);
  assert.equal((await POST(requestBooking({ bookingDate: future }))).status, 400);
  assert.equal(fetch.mock.callCount(), 0);
});
