import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(name, dependencies = {}) {
  const code = readFileSync(new URL(name, import.meta.url), "utf8");
  const output = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const module = { exports: {} };
  vm.runInThisContext("(function(require,module,exports){" + output.outputText + "\n})")(
    (key) => dependencies[key] ?? {}, module, module.exports,
  );
  return module.exports;
}
const { siteConfig } = load("./site-config.ts");
const { getSocialSettings } = load("./data.ts", {
  "./site-config": { siteConfig },
  "@/data/packages": { packages: [] },
});
const x = "https://x.com/kwakulotteryy";
const fixture = async (t, settings) => {
  const env = process.env;
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.pathname, "/v1IntegrationSocialSettings");
    assert.equal(url.searchParams.get("storeId"), "fixture-store");
    return Response.json(settings);
  });
  process.env = { SEDIFEX_API_BASE_URL: "https://fixture.example", SEDIFEX_STORE_ID: "fixture-store" };
  try {
    return await getSocialSettings();
  } finally {
    process.env = env;
  }
};

test("the live-response shape cannot send the YouTube footer to X", async (t) => {
  const settings = await fixture(t, { ok: true, socialLinks: { youtube: x, x } });
  assert.equal(settings.youtube, siteConfig.socials.youtube);
  assert.equal(settings.x, x);
});

test("valid YouTube channel overrides win while other social settings stay intact", async (t) => {
  const youtube = "https://www.youtube.com/channel/UCsample";
  const settings = await fixture(t, { settings: { youtube: x, socials: { youtube, x } } });
  assert.equal(settings.youtube, youtube);
  assert.equal(settings.x, x);
});

test("lookalike hostnames, credentials and YouTube redirect URLs all fall back", async (t) => {
  const redirect = "https://www.youtube.com/redirect?q=https%3A%2F%2Fx.com";
  const settings = await fixture(t, {
    youtube: "https://www.youtube.com.example.org/@someone",
    socialLinks: { youtube: "https://youtube.com@x.com/pretend", x },
    socials: { youtube: redirect },
  });
  assert.equal(settings.youtube, siteConfig.socials.youtube);
  assert.equal(settings.x, x);
});
