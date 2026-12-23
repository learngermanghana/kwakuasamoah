// npm test covers the website. Run SEDIFEX_REPO=../sedifex npm test to also
// exercise the real Sedifex handlers from a trusted local Git checkout.
// No production credentials, remote API calls or persistent writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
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
  const siteConfig = { url: 'https://www.kwakulotteryy.com' };
  const { checkout } = load(source, { '@/lib/site-config': { siteConfig } },
    { SEDIFEX_BOOKING_TARGET_STORE_ID: store }, fetch);
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...donor, amount })) form.set(key, value);
  return checkout(form);
}

test('Foundation sends a GHS donation to the booking store and opens Paystack', async () => {
  const calls = [];
  const result = await submit(async (url, options) => {
    calls.push({ url: url.href, method: options.method, body: JSON.parse(options.body) });
    return Response.json({ ok: true, payment: { ok: true, provider: 'paystack', authorizationUrl: checkoutUrl } });
  }, '25.35');
  assert.deepEqual(calls, [{
    url: 'https://www.sedifex.com/api/donor-portal-sync', method: 'POST',
    body: { storeId, donor, amount: 25.35, currency: 'GHS', initializePayment: true,
      sourceChannel: 'kwaku-foundation', returnUrl: 'https://www.kwakulotteryy.com/foundation/return' }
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
    () => Response.json({ ok: false }, { status: 502 }),
    () => Response.json({ ok: true, payment: { ok: true, provider: 'paystack',
      authorizationUrl: 'https://checkout.paystack.com.example.invalid/test' } })
  ]) {
    let calls = 0;
    const result = await submit(() => { calls++; return reply(); });
    assert.ok(result.error);
    assert.equal(result.url, undefined);
    assert.equal(calls, 1);
  }
});

const repo = process.env.SEDIFEX_REPO;
const integration = repo ? test : test.skip;
const adapter = file => execFileSync('git', ['-C', repo, 'show', 'HEAD:web/api/' + file + '.ts'], { encoding: 'utf8' });

async function invoke(handler, body, headers = {}) {
  const res = {
    status(code) { this.code = code; return this; },
    json(payload) { this.body = payload; },
    send(payload) { this.body = payload; }
  };
  await handler({ method: 'POST', body, headers }, res);
  return res;
}

async function simulate({ secret = 'local-test-only', rejected = false } = {}) {
  const env = { PAYSTACK_SECRET: secret };
  const records = new Map();
  const requests = [];
  const db = () => ({
    collection(name) {
      const doc = id => ({
        id,
        get: async () => ({ exists: records.has(id), data: () => records.get(id) }),
        async set(update, options) {
          assert.equal(options.merge, true);
          const row = records.get(id);
          for (const [key, value] of Object.entries(update)) {
            if (key.startsWith('payment.')) row.payment[key.slice(8)] = value;
            else if (key === 'payment') Object.assign(row.payment, value);
            else row[key] = value;
          }
        }
      });
      return { doc, async add(data) {
        const id = name + '-' + records.size;
        records.set(id, structuredClone(data));
        return doc(id);
      }};
    }
  });
  const deps = {
    './_firebase-admin.js': { db },
    'firebase-admin/firestore': { FieldValue: { serverTimestamp: () => 'test-time' } },
    'node:crypto': crypto,
    './_checkout-fees.js': load(adapter('_checkout-fees'), {}, env)
  };
  const sync = load(adapter('donor-portal-sync'), deps, env, async (url, options) => {
    requests.push({ url, body: JSON.parse(options.body) });
    return rejected ? Response.json({ message: 'Declined' }, { status: 400 })
      : Response.json({ data: { authorization_url: checkoutUrl, access_code: 'test' } });
  }).default;
  const webhook = load(adapter('paystack-webhook'), deps, env).default;
  let response;
  const result = await submit(async (url, options) => {
    response = await invoke(sync, JSON.parse(options.body));
    return Response.json(response.body, { status: response.code });
  });
  return { records, requests, result, response, webhook, secret };
}

integration('Sedifex links the donor and pending gift, then captures only after signed Paystack success', async () => {
  const { records, requests, result, response, webhook, secret } = await simulate();
  assert.deepEqual(result, { url: checkoutUrl });
  const { donorId, donationTransactionId } = response.body;
  assert.match(donorId, /^donor_profiles-/);
  assert.match(donationTransactionId, /^fund_transactions-/);
  const profile = records.get(donorId);
  const gift = records.get(donationTransactionId);
  assert.equal(profile.email, donor.email);
  assert.equal(profile.storeId, storeId);
  assert.equal(gift.storeId, storeId);
  assert.equal(gift.donorId, donorId);
  assert.equal(gift.source, 'kwaku-foundation');
  assert.equal(gift.status, 'pending_payment');
  assert.equal(gift.amount, 50);
  assert.equal(requests.length, 1);
  const { url, body } = requests[0];
  assert.equal(url, 'https://api.paystack.co/transaction/initialize');
  assert.equal(body.amount, 5098); // GH₵50 plus Sedifex's default processing fee
  assert.equal(body.currency, 'GHS');
  assert.equal(body.reference, gift.reference);
  assert.equal(body.metadata.fundTransactionId, donationTransactionId);
  assert.equal(body.metadata.storeId, storeId);
  assert.equal(body.callback_url, 'https://www.kwakulotteryy.com/foundation/return');
  const event = { event: 'charge.success', data: { id: 123, ...body, status: 'success' } };
  const notify = (key, payload = event) => invoke(webhook, payload, {
    'x-paystack-signature': crypto.createHmac('sha512', key).update(JSON.stringify(payload)).digest('hex')
  });
  assert.equal((await notify('invalid')).code, 403);
  await notify(secret, { event: 'charge.failed', data: { ...event.data, status: 'failed' } });
  assert.equal(gift.status, 'pending_payment');
  assert.equal((await notify(secret)).code, 200);
  assert.equal(gift.status, 'captured');
  assert.equal(gift.payment.status, 'captured');
  assert.equal(gift.confirmedAmount, 50.98);
  assert.equal(gift.providerReference, body.reference);
  assert.equal(gift.amount, 50);
  await notify(secret);
  assert.equal(records.size, 2);
});

integration('Missing Paystack secret or declined initialization leaves the gift unpaid', async () => {
  for (const config of [{ secret: '' }, { rejected: true }]) {
    const { result, response, records, requests } = await simulate(config);
    assert.ok(result.error);
    assert.equal(response.code, config.rejected ? 502 : 500);
    assert.equal(requests.length, config.rejected ? 1 : 0);
    const gift = records.get(response.body.donationTransactionId);
    assert.equal(gift.status, 'pending_payment');
    assert.equal(gift.payment.initializeOk, false);
  }
});
