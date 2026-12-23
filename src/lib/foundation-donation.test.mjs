import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../app/foundation/donation.ts', import.meta.url), 'utf8');
const storeId = 'test-foundation';
const checkoutUrl = 'https://checkout.paystack.com/test-only';
const donor = { name: 'Example Donor', email: 'donor@example.invalid' };

// Inject dependencies per test so neither network access nor credentials
// fall back to the host's fetch or process.env.
function load(code, dependencies, env, fetch) {
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const exports = {};
  const require = id => {
    if (!Object.hasOwn(dependencies, id)) throw new Error('Unexpected dependency ' + id);
    return dependencies[id];
  };
  new Function('exports', 'require', 'process', 'fetch', js)(exports, require, { env }, fetch);
  return exports;
}

function submit(fetch, amount = '50', store = storeId) {
  const { checkout } = load(source, {},
    { SEDIFEX_BOOKING_TARGET_STORE_ID: store, SEDIFEX_INTEGRATION_API_KEY: 'fixture-key' }, fetch);
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...donor, amount })) form.set(key, value);
  return checkout(form);
}

test('Foundation sends a GHS donation to the booking store and opens Paystack', async () => {
  const calls = [];
  const result = await submit(async (url, options) => {
    calls.push({ key: options.headers['x-api-key'], url: url.href, method: options.method, body: JSON.parse(options.body) });
    return Response.json({ ok: true, reference: 'KWF-' + 'a'.repeat(36), checkoutUrl });
  }, '25.35');
  assert.deepEqual(calls, [{
    key: 'fixture-key', url: 'https://us-central1-sedifex-web.cloudfunctions.net/v1FoundationDonation', method: 'POST',
    body: { storeId, customer: donor, amount: 25.35, currency: 'GHS' }
  }]);
  assert.deepEqual(result, { url: checkoutUrl });
});

test('Invalid gifts and missing store never reach Sedifex', async () => {
  let calls = 0;
  const fetch = () => { calls++; };
  for (const value of ['0', '-5', '1.234', '1e3', '']) assert.ok((await submit(fetch, value)).error);
  assert.ok((await submit(fetch, '10', '')).error);
  assert.equal(calls, 0);
});

test('Timeout, rejected checkout and unexpected redirect produce no payment link or automatic retry', async () => {
  for (const reply of [
    () => { throw new Error('Timeout'); },
    () => Response.json({ ok: true, checkoutUrl }),
    () => Response.json({ ok: false }, { status: 502 }),
    () => Response.json({ ok: true, reference: 'KWF-' + 'a'.repeat(36),
      checkoutUrl: 'https://checkout.paystack.com.example.invalid/test' })
  ]) {
    let calls = 0;
    const result = await submit(() => { calls++; return reply(); });
    assert.ok(result.error);
    assert.equal(result.url, undefined);
    assert.equal(calls, 1);
  }
});
