import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
const route = readFileSync(new URL('../app/api/integration-bookings/route.ts', import.meta.url), 'utf8');
const form = readFileSync(new URL('../components/booking-form.tsx', import.meta.url), 'utf8');
test('booking delegates initialization and recovery to Sedifex', () => {
  assert.match(route, /initializePayment: true/);
  assert.match(route, /const amount = pricing\.amount/);
  assert.match(route, /const checkoutCurrency = pricing\.currency/);
  assert.match(route, /currency: checkoutCurrency/);
  assert.match(route, /checkoutUrl: checkoutUrl \|\| recoveryUrl/);
  assert.doesNotMatch(route, /integrationCheckoutCreate|\/integration\/checkout\/create/);
  assert.match(route, /idempotencyKey,/);
  assert.match(form, /idempotencyKey: requestAttempt\.current\.key/);
  assert.match(form, /if \(submittingRef\.current\) return/);
});
