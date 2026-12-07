import test from "node:test";
import assert from "node:assert/strict";
import { checkWebsite, renderWeb, parseHtml, scoreWeb } from "../tools/web.mjs";
import { scanSecrets, maskSecret } from "../tools/secrets.mjs";

const goodTls = async () => ({ protocol: "TLSv1.3", authorized: true, error: null, validTo: new Date(Date.now() + 90 * 86400_000).toUTCString(), issuer: "Example CA" });
// Synthetic credential shapes built at runtime so the repository never contains a literal key.
const fakeAws = ["AKIA", "Q3EXAMPLE7DEMO2KEY"].join("").slice(0, 20).padEnd(20, "Z");
const fakeGithub = `ghp_${"aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW1xY3zA5".slice(0, 36)}`;

function weakSite({ dmarc = false, mapBody = '{"version":3,"sources":["src/app.ts"],"mappings":"AAAA"}', dmarcFails = false } = {}) {
  const log = [];
  const pageHtml = `<!doctype html><html><head><meta name="generator" content="WordPress 5.8.1">
<script src="/static/app.js"></script>
<script src="https://cdn.polyfill.io/v3/polyfill.min.js"></script>
<script src="https://code.jquery.com/jquery-3.4.1.min.js"></script>
<link rel="stylesheet" href="http://insecure.example.test/style.css">
</head><body><form action="http://example.test/login" method="post"><input type="password" name="p"></form><img src="http://img.example.test/a.png?session=private-session-value-123456"></body></html>`;
  const appJs = `const cfg={aws:"${fakeAws}",gh:"${fakeGithub}",api:"https://staging.internal-example.com/api"};\nconsole.log(process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY);\n//# sourceMappingURL=app.js.map\n`;
  const fetchImpl = async (url, init) => {
    const u = new URL(url);
    log.push({ path: u.pathname, method: init.method, host: u.host });
    if (u.protocol === "http:") return new Response("plain", { status: 200 });
    if (u.pathname === "/") return new Response(pageHtml, { status: 200, headers: { "content-type": "text/html", server: "Apache/2.4.29" } });
    if (u.pathname === "/static/app.js") return new Response(appJs, { status: 200, headers: { "content-type": "application/javascript" } });
    if (u.pathname === "/static/app.js.map") return new Response(mapBody, { status: 200 });
    if (u.pathname === "/robots.txt") return new Response("User-agent: *\nDisallow: /backup-2023/\nDisallow: /wp-admin/\n", { status: 200, headers: { "content-type": "text/plain" } });
    if (u.pathname.startsWith("/cda-missing-")) return new Response("Fatal error: Uncaught Exception in /var/www/index.php:12\nStack trace:\n#0 {main}", { status: 200, headers: { "content-type": "text/html" } });
    if (u.pathname === "/.well-known/security.txt") return new Response("Contact: mailto:a@example.test\nExpires: 2001-01-01T00:00:00Z\n", { status: 200, headers: { "content-type": "text/plain" } });
    return new Response("nope", { status: 404 });
  };
  const resolver = {
    txt: async (name) => dmarcFails && name.startsWith("_dmarc.") ? Promise.reject(Object.assign(new Error("SERVFAIL"), { code: "ESERVFAIL" })) : name.startsWith("_dmarc.") ? (dmarc ? ["v=DMARC1; p=none"] : []) : ["v=spf1 +all", "google-site-verification=abc"],
    mx: async () => [{ exchange: "mx.example.test", priority: 10 }],
    caa: async () => [],
  };
  return { fetchImpl, log, resolver };
}

test("secret scanner masks values, filters placeholders and classifies Supabase keys", () => {
  const hits = scanSecrets(`a="${fakeAws}"\npassword = "changeme_example_value"\nb="${fakeGithub}"`, "bundle.js");
  assert.deepEqual(hits.map((h) => h.type).sort(), ["AWS access key ID", "GitHub token"]);
  for (const hit of hits) {
    assert.ok(!hit.value.includes(fakeAws.slice(4)) && !hit.value.includes(fakeGithub.slice(4)));
    assert.match(hit.value, /sha256:[0-9a-f]{8}/);
  }
  const anon = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role: "anon" })).toString("base64url")}.c2lnbmF0dXJlLXNpZ25hdHVyZQ`;
  const service = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.c2lnbmF0dXJlLXNpZ25hdHVyZQ`;
  const roles = scanSecrets(`${anon}\n${service}`);
  assert.equal(roles.find((h) => h.type === "Supabase anon JWT").severity, "info");
  assert.equal(roles.find((h) => h.type === "Supabase service_role JWT").severity, "critical");
  assert.equal(maskSecret("abcdefghijklmnop").includes("ijklmnop"), false);
  // Hostile input stays linear: a large blob with many keyword prefixes finishes quickly.
  const started = Date.now();
  scanSecrets("sk-".repeat(200_000) + "AKIA".repeat(100_000));
  assert.ok(Date.now() - started < 3000);
});

test("deep website check finds exposed secrets, supply-chain risk, debug output and weak e-mail DNS", async () => {
  const s = weakSite();
  const report = await checkWebsite("https://example.test/", { consent: true, dns: true, fetchImpl: s.fetchImpl, tlsProbe: async () => ({ ...(await goodTls()), protocol: "TLSv1.2" }), legacyTlsProbe: async () => "TLSv1", resolver: s.resolver });
  const ids = report.findings.map((f) => f.id);
  for (const id of ["WEB-SECRET-001", "WEB-SECRET-003", "WEB-SUPPLY-001", "WEB-SRI-001", "WEB-LIB-001", "WEB-MIXED-001", "WEB-FORM-001", "WEB-DISCLOSURE-001", "WEB-DISCLOSURE-002", "WEB-SOURCEMAP-001", "WEB-INTERNAL-001", "WEB-DEBUG-001", "WEB-404-001", "WEB-ROBOTS-001", "WEB-SECTXT-004", "WEB-TLS-005", "WEB-TLS-006", "WEB-SPF-003", "WEB-DMARC-001", "WEB-CAA-001"]) assert.ok(ids.includes(id), id);
  assert.equal(report.findings[0].priority, "P0");
  assert.equal(report.score.grade, "F");
  assert.ok(report.score.categories.find((c) => c.id === "email").tested);
  assert.ok(report.fixPack.some((f) => /DMARC/.test(f.title)) && report.fixPack.some((f) => /Apache/.test(f.title)));
  const serialized = JSON.stringify(report) + renderWeb(report);
  assert.ok(!serialized.includes(fakeAws) && !serialized.includes(fakeGithub), "raw secrets must never be stored");
  assert.ok(!serialized.includes("Uncaught Exception in /var/www"), "response bodies are not stored");
  // Only GET, only the named origin; third-party CDN files are never fetched.
  for (const call of s.log) { assert.equal(call.method, "GET"); assert.equal(call.host, "example.test"); }
  assert.ok(s.log.length <= 12);
  assert.match(renderWeb(report), /Ready-to-use fixes/);
});

test("DNS records are read only with the separate consent and degrade honestly", async () => {
  const s = weakSite();
  let asked = 0;
  const resolver = { txt: async () => { asked += 1; return []; }, mx: async () => { asked += 1; return []; }, caa: async () => { asked += 1; return []; } };
  const without = await checkWebsite("https://example.test/", { consent: true, fetchImpl: s.fetchImpl, tlsProbe: goodTls, legacyTlsProbe: async () => null, resolver });
  assert.equal(asked, 0);
  assert.equal(without.score.categories.find((c) => c.id === "email").tested, false);
  assert.ok(without.skipped.some((x) => /--dns/.test(x)));
  const down = { txt: async () => { throw Object.assign(new Error("timeout"), { code: "ETIMEOUT" }); }, mx: async () => [], caa: async () => [] };
  const degraded = await checkWebsite("https://example.test/", { consent: true, dns: true, fetchImpl: s.fetchImpl, tlsProbe: goodTls, legacyTlsProbe: async () => null, resolver: down });
  assert.ok(!degraded.findings.some((f) => f.id.startsWith("WEB-SPF")), "an unanswered lookup is not evidence of a missing record");
  assert.ok(degraded.skipped.some((x) => /resolver did not answer/.test(x)));
});

test("HTML parsing is bounded and score grades respect critical findings", () => {
  const facts = parseHtml(`<script src="/a.js" integrity="sha384-x"></script><script>var x=1</script><title>Index of /</title>`, new URL("https://example.test/"));
  assert.equal(facts.scripts[0].url.href, "https://example.test/a.js");
  assert.equal(facts.scripts[0].integrity, "sha384-x");
  assert.equal(facts.directoryListing, true);
  const graded = scoreWeb([{ severity: "critical", category: "exposure" }], ["exposure"]);
  assert.equal(graded.score, 65);
  assert.equal(graded.grade, "D");
});

test("review fixes: no false source-map or DMARC findings, no query strings in evidence, linear parsing", async () => {
  const opts = (site) => ({ consent: true, dns: true, fetchImpl: site.fetchImpl, resolver: site.resolver, tlsProbe: goodTls, legacyTlsProbe: async () => ({ accepted: [] }) });
  const fallback = weakSite({ mapBody: "<!doctype html><html><body>App shell</body></html>", dmarcFails: true });
  const report = await checkWebsite("https://example.test/", opts(fallback));
  const ids = report.findings.map((f) => f.id);
  assert.ok(!ids.includes("WEB-SOURCEMAP-001"), "an HTML fallback is not a source map");
  assert.ok(!ids.includes("WEB-DMARC-001"), "a failed DMARC lookup is not a missing record");
  assert.ok(report.limitations.some((l) => /_dmarc\.example\.test lookup failed/.test(l)) || JSON.stringify(report).includes("DMARC not checked"));
  const stored = JSON.stringify(report);
  assert.ok(!stored.includes("private-session-value"), "query strings never reach stored evidence");
  assert.match(report.findings.find((f) => f.id === "WEB-MIXED-002").evidence, /http:\/\/img\.example\.test\/a\.png/);
  const bigMap = JSON.stringify({ version: 3, sources: ["src/app.ts"], sourcesContent: ["x".repeat(90_000)], names: [], mappings: "AAAA" });
  const big = await checkWebsite("https://example.test/", opts(weakSite({ mapBody: bigMap })));
  assert.ok(big.findings.some((f) => f.id === "WEB-SOURCEMAP-001"), "a large map with mappings after sourcesContent is still found");
  const started = performance.now();
  parseHtml("<script ".repeat(20000), "http://example.test");
  assert.ok(performance.now() - started < 1000, "malformed tags parse in linear time");
});
