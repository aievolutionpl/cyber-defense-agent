import tls from "node:tls";
import net from "node:net";
import { publicWebFetch, assertPublicHost, assertWebRedirect, resolvePublicHost, pinnedLookup } from "./public-web.mjs";
import crypto from "node:crypto";
import dns from "node:dns/promises";
import { deny } from "./scope.mjs";
import { markdown } from "./redact.mjs";
import { scanSecrets, CLIENT_ENV_SECRET } from "./secrets.mjs";

const MAX_HOPS = 5;
const MAX_PAGE_BYTES = 2_000_000;
const MAX_SCRIPT_BYTES = 3_000_000;
const MAX_SCRIPTS = 8;
const MAX_MAP_PROBES = 3;
const AGENT = "cyber-defense-agent/0.4 (passive security posture check; operator-authorized)";
const PROBE_ORIGIN = "https://cda-origin-check.invalid";
/** Origin and path only: query strings, fragments and credentials can carry session data and are never stored. */
const location = (value, base) => { try { const u = new URL(value, base); return `${u.protocol}//${u.host}${u.pathname}`; } catch { return "(unparsable URL)"; } };
const short = (value, max = 120) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const uniq = (list) => [...new Set(list)];

/** Finding categories, scored separately so the owner sees where the weakness is. */
export const WEB_CATEGORIES = {
  transport: "Transport & TLS",
  headers: "Browser hardening",
  cookies: "Cookies & sessions",
  exposure: "Secrets & code exposure",
  components: "Components & supply chain",
  surface: "Attack surface",
  email: "E-mail & DNS",
};
export const SEVERITY_PENALTY = { critical: 35, high: 15, medium: 6, low: 2, info: 0 };
const PRIORITY = { critical: "P0", high: "P1", medium: "P2", low: "P3", info: "P3" };

/** End-of-life or vulnerable library banners (adapted from KagiCyber, MIT). */
export const LIB_BANNERS = [
  { re: /jQuery v?(\d+)\.(\d+)\.(\d+)/, name: "jQuery", eol: (a, b) => a < 3 || (a === 3 && b < 5), note: "jQuery before 3.5 has known XSS issues (CVE-2020-11022, CVE-2020-11023)." },
  { re: /AngularJS v1\.(\d+)\.(\d+)/, name: "AngularJS 1.x", eol: () => true, note: "AngularJS reached end of life on 31 December 2021." },
  { re: /Bootstrap v(\d+)\.(\d+)\.(\d+)/, name: "Bootstrap", eol: (a) => a < 4, note: "Bootstrap 3 and older are end of life." },
  { re: /Vue\.js v2\.(\d+)\.(\d+)/, name: "Vue 2", eol: () => true, note: "Vue 2 reached end of life on 31 December 2023." },
  { re: /Lodash <https:\/\/lodash\.com\/>[\s\S]{0,80}?(\d+)\.(\d+)\.(\d+)/, name: "lodash", eol: (a, b, c) => a < 4 || (a === 4 && (b < 17 || (b === 17 && c < 21))), note: "lodash before 4.17.21 has known prototype-pollution and command-injection issues." },
];
const URL_VERSIONS = [
  [/jquery[.-]?(\d+)\.(\d+)\.(\d+)(?:\.min)?\.js/i, "jQuery"],
  [/jquery@(\d+)\.(\d+)\.(\d+)/i, "jQuery"],
  [/bootstrap(?:@|\/)(\d+)\.(\d+)\.(\d+)/i, "Bootstrap"],
  [/angular(?:js)?[@/]1\.(\d+)\.(\d+)/i, "AngularJS 1.x"],
  [/vue@2\.(\d+)\.(\d+)/i, "Vue 2"],
  [/lodash(?:\.js)?[@/](\d+)\.(\d+)\.(\d+)/i, "lodash"],
];
/** Script hosts with a documented supply-chain compromise. Any script from them is high priority. */
export const COMPROMISED_HOSTS = ["polyfill.io", "polyfillcdn.com", "bootcdn.net", "bootcss.com", "staticfile.net", "staticfile.org"];
const PUBLIC_CDN = /(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|code\.jquery\.com|stackpath\.bootstrapcdn\.com|maxcdn\.bootstrapcdn\.com|ajax\.googleapis\.com|cdn\.datatables\.net)/i;

export function parseTarget(value) {
  let url;
  try { url = new URL(value); } catch { deny("INVALID_URL"); }
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || !url.hostname) deny("INVALID_URL");
  assertPublicHost(url.hostname);
  url.hash = "";
  return url;
}

async function defaultTlsProbe(host, port) {
  try { host = assertPublicHost(host); } catch { return null; }
  let record;
  try { record = await resolvePublicHost(host); } catch { return null; }
  return new Promise((resolve) => {
    const socket = tls.connect({ host, port, lookup: pinnedLookup(record), family: record.family, autoSelectFamily: false, servername: net.isIP(host) ? undefined : host, rejectUnauthorized: false, timeout: 15_000 }, () => {
      const cert = socket.getPeerCertificate();
      resolve({ protocol: socket.getProtocol(), authorized: socket.authorized, error: socket.authorizationError ? String(socket.authorizationError) : null, validTo: cert?.valid_to ?? null, issuer: cert?.issuer?.O ?? cert?.issuer?.CN ?? null });
      socket.end();
    });
    socket.on("error", () => resolve(null));
    socket.on("timeout", () => { socket.destroy(); resolve(null); });
  });
}

/** One handshake limited to TLS 1.0/1.1. Returns the negotiated legacy protocol, or null when refused. */
async function defaultLegacyTlsProbe(host, port) {
  try { host = assertPublicHost(host); } catch { return null; }
  let record;
  try { record = await resolvePublicHost(host); } catch { return null; }
  return new Promise((resolve) => {
    let socket;
    try {
      socket = tls.connect({ host, port, lookup: pinnedLookup(record), family: record.family, autoSelectFamily: false, servername: net.isIP(host) ? undefined : host, rejectUnauthorized: false, minVersion: "TLSv1", maxVersion: "TLSv1.1", ciphers: "DEFAULT:@SECLEVEL=0", timeout: 10_000 }, () => {
        const protocol = socket.getProtocol();
        socket.end();
        resolve(/^TLSv1(\.1)?$/.test(protocol ?? "") ? protocol : null);
      });
    } catch { resolve(null); return; }
    socket.on("error", () => resolve(null));
    socket.on("timeout", () => { socket.destroy(); resolve(null); });
  });
}

const defaultResolver = {
  txt: (name) => dns.resolveTxt(name).then((rows) => rows.map((parts) => parts.join(""))),
  mx: (name) => dns.resolveMx(name),
  caa: (name) => dns.resolveCaa(name),
};

async function request(fetchImpl, url, headers = {}) {
  assertPublicHost(url.hostname);
  if (url.username || url.password || !["https:", "http:"].includes(url.protocol)) throw new Error("INVALID_URL");
  return fetchImpl(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(20_000), headers: { "user-agent": AGENT, accept: "text/html,*/*;q=0.5", ...headers } });
}
async function discard(response) {
  try { await response.body?.cancel(); } catch { /* headers are all we need */ }
}
/** Reads at most `limit` bytes of a body. The text is analysed in memory and never stored. */
async function readText(response, limit) {
  if (!response.body?.getReader) {
    try { return (await response.text()).slice(0, limit); } catch { return ""; }
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (size < limit) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.byteLength;
    }
  } catch { /* partial body is fine */ }
  try { await reader.cancel(); } catch { /* already closed */ }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, limit).toString("utf8");
}

const attr = (tag, name) => {
  const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return match ? (match[1] ?? match[2] ?? match[3] ?? "").trim() : null;
};

/** Minimal, regex-bounded HTML facts. The page is untrusted data: nothing is executed or rendered. */
export function parseHtml(html, base) {
  const text = String(html ?? "");
  const resolve = (value) => { try { return new URL(value, base); } catch { return null; } };
  const tags = (name) => [...text.matchAll(new RegExp(`<${name}\\b[^>]{0,2000}>`, "gi"))].map((m) => m[0]);
  const scripts = tags("script").map((tag) => ({ src: attr(tag, "src"), integrity: attr(tag, "integrity") })).filter((s) => s.src).map((s) => ({ ...s, url: resolve(s.src) })).filter((s) => s.url);
  const styles = tags("link").filter((tag) => /rel\s*=\s*["']?stylesheet/i.test(tag)).map((tag) => ({ src: attr(tag, "href"), integrity: attr(tag, "integrity") })).filter((s) => s.src).map((s) => ({ ...s, url: resolve(s.src) })).filter((s) => s.url);
  const iframes = tags("iframe").map((tag) => resolve(attr(tag, "src") ?? "")).filter(Boolean);
  const media = [...text.matchAll(/<(?:img|audio|video|source)\b[^>]{0,2000}?\bsrc\s*=\s*["'](http:\/\/[^"']{1,500})/gi)].map((m) => m[1]);
  const forms = [...text.matchAll(/<form\b([^>]{0,2000})>([\s\S]{0,20000}?)<\/form>/gi)].map((m) => ({ action: attr(m[1], "action"), method: (attr(m[1], "method") ?? "get").toLowerCase(), password: /type\s*=\s*["']?password/i.test(m[2]) }));
  const generator = tags("meta").map((tag) => /name\s*=\s*["']?generator/i.test(tag) ? attr(tag, "content") : null).find(Boolean) ?? null;
  // Each opening tag is matched once with a bounded class; the src test runs on that tag only (no rescanning lookahead).
  const inline = [...text.matchAll(/<script\b([^>]{0,500})>([\s\S]{0,200000}?)<\/script>/gi)].filter((m) => !/\bsrc\s*=/i.test(m[1])).map((m) => m[2]).join("\n");
  return { scripts, styles, iframes, media, forms, generator, inline, directoryListing: /<title>\s*Index of \//i.test(text) };
}

/** Header snippets and DNS records tailored to the detected stack (adapted from KagiCyber's fix pack, MIT). */
export function buildFixPack({ headers = {}, scripts = [], generator = null, host = "example.com", findings = [] }) {
  const has = (prefix) => findings.some((f) => f.id.startsWith(prefix));
  const stack = new Set();
  const server = headers.server ?? "";
  if (/nginx/i.test(server)) stack.add("nginx");
  if (/apache|litespeed/i.test(server) || /wordpress/i.test(generator ?? "")) stack.add("apache");
  if (/next\.js/i.test(headers["x-powered-by"] ?? "") || scripts.some((s) => /\/_next\//.test(s))) stack.add("next");
  if (headers["x-vercel-id"] || /vercel/i.test(server)) stack.add("next");
  if (headers["x-nf-request-id"] || /netlify/i.test(server) || headers["cf-ray"] || /cloudflare/i.test(server)) stack.add("headers-file");
  if (headers["x-github-request-id"] || /github\.com/i.test(server)) stack.add("github-pages");
  const apex = host.replace(/^www\./i, "");
  const values = [
    ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
    ["X-Content-Type-Options", "nosniff"],
    ["Referrer-Policy", "strict-origin-when-cross-origin"],
    ["Permissions-Policy", "camera=(), microphone=(), geolocation=()"],
    ["Content-Security-Policy-Report-Only", "default-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'"],
  ];
  const pack = [];
  if (["WEB-HSTS", "WEB-CSP", "WEB-FRAME", "WEB-NOSNIFF", "WEB-REFERRER", "WEB-PERMS", "WEB-HEADERS"].some(has)) {
    const generic = !stack.size;
    if (stack.has("nginx") || generic) pack.push({ title: "Security headers — nginx", lang: "nginx", code: `# inside server { … }\nserver_tokens off;\n${values.map(([k, v]) => `add_header ${k} "${v}" always;`).join("\n")}` });
    if (stack.has("apache") || generic) pack.push({ title: "Security headers — Apache / .htaccess", lang: "apache", code: `<IfModule mod_headers.c>\n${values.map(([k, v]) => `  Header always set ${k} "${v}"`).join("\n")}\n  Header unset X-Powered-By\n</IfModule>\nServerSignature Off` });
    if (stack.has("next")) pack.push({ title: "Security headers — Next.js (next.config.js)", lang: "js", code: `module.exports = {\n  poweredByHeader: false,\n  async headers() {\n    return [{ source: "/(.*)", headers: [\n${values.map(([k, v]) => `      { key: "${k}", value: "${v}" },`).join("\n")}\n    ] }];\n  },\n};` });
    if (stack.has("headers-file")) pack.push({ title: "Security headers — Netlify / Cloudflare Pages (_headers)", lang: "text", code: `/*\n${values.map(([k, v]) => `  ${k}: ${v}`).join("\n")}` });
    if (stack.has("github-pages")) pack.push({ title: "GitHub Pages cannot set response headers", lang: "text", code: "Put a CDN such as Cloudflare in front of the site and add the headers with a response-header rule, or move to a host that supports a _headers file." });
    pack.push({ title: "Roll-out order", lang: "text", code: "Ship the CSP as Report-Only first and watch violations for a week, then switch the header name to Content-Security-Policy. Add HSTS preload only after every subdomain serves HTTPS." });
  }
  if (has("WEB-COOKIE")) pack.push({ title: "Session cookie flags", lang: "http", code: "Set-Cookie: __Host-session=<value>; Path=/; Secure; HttpOnly; SameSite=Lax\n# PHP: session.cookie_secure=1, session.cookie_httponly=1, session.cookie_samesite=Lax" });
  if (has("WEB-SECRET")) pack.push({ title: "Exposed credential — incident steps", lang: "text", code: "1. Revoke or rotate the key in the provider console now; assume it is compromised.\n2. Move the call server-side and keep the key in a server environment variable.\n3. Remove it from the bundle and from git history (git filter-repo).\n4. Enable secret scanning and push protection, or a gitleaks pre-commit hook.\n5. Review the provider's usage logs for activity you do not recognise." });
  if (has("WEB-SOURCEMAP")) pack.push({ title: "Stop serving source maps", lang: "text", code: "Next.js: productionBrowserSourceMaps: false\nVite: build: { sourcemap: 'hidden' }\nwebpack: devtool: 'hidden-source-map'\nnginx: location ~* \\.map$ { return 404; }" });
  if (has("WEB-DMARC")) pack.push({ title: "DMARC record", lang: "dns", code: `_dmarc.${apex}.  TXT  "v=DMARC1; p=quarantine; rua=mailto:dmarc@${apex}; adkim=s; aspf=s"`, note: "Start with p=none for two to four weeks if unsure, read the reports, then move to quarantine and reject." });
  if (has("WEB-SPF")) pack.push({ title: "SPF record", lang: "dns", code: `${apex}.  TXT  "v=spf1 include:<your-mail-provider> -all"\n# A domain that sends no e-mail:\n${apex}.  TXT  "v=spf1 -all"` });
  if (has("WEB-CAA")) pack.push({ title: "CAA record", lang: "dns", code: `${apex}.  CAA  0 issue "letsencrypt.org"\n# Replace with the certificate authority you actually use.` });
  if (has("WEB-SECTXT")) pack.push({ title: "/.well-known/security.txt (RFC 9116)", lang: "text", code: `Contact: mailto:security@${apex}\nExpires: <date one year from now, ISO 8601>\nPreferred-Languages: en, pl\nCanonical: https://${host}/.well-known/security.txt` });
  return pack;
}

/** Score 0-100 and grade A-F from finding severities, per category and overall. Coverage-aware: untested categories are reported as such. */
export function scoreWeb(findings, tested) {
  const grade = (score, critical) => {
    let letter = score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 50 ? "D" : "F";
    if (critical && "ABC".includes(letter)) letter = "D";
    return letter;
  };
  const score = Math.max(0, 100 - findings.reduce((n, f) => n + (SEVERITY_PENALTY[f.severity] ?? 0), 0));
  const categories = Object.entries(WEB_CATEGORIES).map(([id, label]) => {
    const own = findings.filter((f) => f.category === id);
    const sub = Math.max(0, 100 - own.reduce((n, f) => n + (SEVERITY_PENALTY[f.severity] ?? 0) * 2, 0));
    return { id, label, tested: tested.includes(id), findings: own.length, score: tested.includes(id) ? sub : null, grade: tested.includes(id) ? grade(sub, own.some((f) => f.severity === "critical")) : null };
  });
  return { score, grade: grade(score, findings.some((f) => f.severity === "critical")), categories };
}

/**
 * Passive posture check of ONE web origin the operator owns or is authorized to assess.
 * Ordinary GET requests, like a browser visit: the page, its own first-party scripts (bounded), robots.txt,
 * security.txt and one missing-page probe. No crawling, payloads, logins, brute force or port scans.
 * With `dns: true` (a separate consent) it also reads the domain's public SPF, DMARC, MX and CAA records.
 */
export async function checkWebsite(target, {
  consent, dns: dnsConsent = false, fetchImpl = publicWebFetch, tlsProbe = defaultTlsProbe,
  legacyTlsProbe = defaultLegacyTlsProbe, resolver = defaultResolver, now = Date.now(),
} = {}) {
  if (consent !== true) deny("EXPLICIT_AUTHORIZATION_REQUIRED");
  const start = parseTarget(target);
  const findings = [];
  const passed = [];
  const skipped = [];
  const tested = ["transport", "headers", "cookies", "exposure", "components", "surface"];
  const add = (id, severity, category, title, evidence, fix) => findings.push({ id, severity, priority: PRIORITY[severity], category, title, evidence: short(evidence, 220), fix });
  let requests = 0;

  const chain = [];
  let url = start;
  let response;
  for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
    try { response = await request(fetchImpl, url, { origin: PROBE_ORIGIN }); requests += 1; } catch (error) { if (error?.code === "WEB_PRIVATE_TARGET_BLOCKED") throw error; if (error?.message === "WEB_DNS_TIMEOUT") deny("WEB_DNS_TIMEOUT"); deny("TARGET_UNREACHABLE"); }
    chain.push({ url: `${url.origin}${url.pathname}`, status: response.status });
    const location = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    if (!location) break;
    await discard(response);
    if (hop === MAX_HOPS) deny("TOO_MANY_REDIRECTS");
    const next = new URL(location, url);
    assertWebRedirect(start, next);
    if (url.protocol === "https:" && next.protocol === "http:") deny("WEB_REDIRECT_OUTSIDE_SCOPE");
    url = next;
  }
  const final = url;
  const h = (name) => response.headers.get(name);
  const headerMap = Object.fromEntries(["server", "x-powered-by", "x-vercel-id", "x-nf-request-id", "cf-ray", "x-github-request-id"].map((k) => [k, h(k)]).filter(([, v]) => v));
  const https = final.protocol === "https:";
  const html = /html|xml|text\/plain/i.test(h("content-type") ?? "text/html") ? await readText(response, MAX_PAGE_BYTES) : (await discard(response), "");
  const page = parseHtml(html, final);

  // Transport
  if (!https) add("WEB-HTTPS-001", "high", "transport", "The page is served without HTTPS.", `Final URL scheme: ${final.protocol}`, "Serve the site over HTTPS only and redirect HTTP to HTTPS.");
  else passed.push("Final page is served over HTTPS.");

  if (https && final.port === "") {
    try {
      const plain = await request(fetchImpl, new URL(`http://${final.host}/`));
      requests += 1;
      await discard(plain);
      const location = plain.headers.get("location");
      if (plain.status >= 300 && plain.status < 400 && location && new URL(location, `http://${final.host}/`).protocol === "https:") passed.push("Plain HTTP redirects to HTTPS.");
      else add("WEB-HTTPS-002", "medium", "transport", "Plain HTTP does not redirect to HTTPS.", `http://${final.host}/ answered ${plain.status}`, "Redirect every HTTP request to HTTPS (301/308).");
    } catch { skipped.push("HTTP-to-HTTPS redirect: port 80 not reachable (often fine)."); }
  }

  if (https) {
    const hsts = h("strict-transport-security");
    const maxAge = Number(/max-age=(\d+)/i.exec(hsts ?? "")?.[1] ?? 0);
    if (!hsts) add("WEB-HSTS-001", "medium", "transport", "No HSTS header: browsers may be downgraded to HTTP.", "Strict-Transport-Security is absent.", "Send Strict-Transport-Security: max-age=31536000; includeSubDomains once every subdomain supports HTTPS.");
    else if (maxAge < 15552000) add("WEB-HSTS-002", "low", "transport", "HSTS lifetime is short.", `max-age=${maxAge}`, "Raise max-age to at least six months (15552000), ideally one year.");
    else passed.push("HSTS is set with a long lifetime.");

    const active = [...page.scripts.map((s) => s.url), ...page.styles.map((s) => s.url), ...page.iframes].filter((u) => u.protocol === "http:");
    if (active.length) add("WEB-MIXED-001", "medium", "transport", "Scripts, styles or frames load over plain HTTP on an HTTPS page.", uniq(active.map((u) => `${u.origin}${u.pathname}`)).slice(0, 3).join(", "), "Load every script, stylesheet and iframe over https://.");
    if (page.media.length) add("WEB-MIXED-002", "low", "transport", "Images or media load over plain HTTP.", uniq(page.media.map((u) => short(location(u), 90))).slice(0, 3).join(", "), "Serve media over https://.");
    const plainForms = page.forms.filter((f) => /^http:\/\//i.test(f.action ?? ""));
    if (plainForms.length) add("WEB-FORM-001", "high", "transport", "A form submits data over plain HTTP.", uniq(plainForms.map((f) => short(location(f.action), 90))).join(", "), "Point every form action at an https:// endpoint.");
  }

  // Browser hardening
  const csp = h("content-security-policy");
  if (!csp) add("WEB-CSP-001", "medium", "headers", "No Content-Security-Policy: no browser-side limit on injected scripts.", h("content-security-policy-report-only") ? "Only a report-only policy is present." : "Content-Security-Policy is absent.", "Start with a strict policy (default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self') in report-only mode, then enforce it.");
  else {
    const scriptSrc = (/script-src([^;]*)/i.exec(csp) ?? /default-src([^;]*)/i.exec(csp) ?? [])[1] ?? "";
    const weak = [];
    if (/'unsafe-inline'/i.test(scriptSrc) && !/'nonce-|'sha(256|384|512)-|'strict-dynamic'/i.test(scriptSrc)) add("WEB-CSP-002", "low", "headers", "CSP allows inline scripts, which weakens XSS protection.", "script-src contains 'unsafe-inline' without nonces or hashes.", "Move to nonces or hashes and remove 'unsafe-inline'.");
    else if (/'unsafe-eval'/i.test(scriptSrc)) add("WEB-CSP-003", "low", "headers", "CSP allows eval().", "'unsafe-eval' is present.", "Remove 'unsafe-eval' once the code no longer needs it.");
    if (/(^|\s)(\*|https:|http:)(\s|$)/i.test(scriptSrc)) weak.push("wildcard source in script-src");
    if (!/object-src\s+'none'/i.test(csp) && !/default-src\s+'none'/i.test(csp)) weak.push("no object-src 'none'");
    if (!/base-uri/i.test(csp)) weak.push("no base-uri");
    if (weak.length) add("WEB-CSP-004", weak[0].startsWith("wildcard") ? "low" : "info", "headers", "Content-Security-Policy can be tightened.", weak.join("; "), "Add object-src 'none' and base-uri 'self', and avoid wildcard script sources.");
    if (!findings.some((f) => f.id.startsWith("WEB-CSP"))) passed.push("Content-Security-Policy is present and strict.");
  }

  if (!/frame-ancestors/i.test(csp ?? "") && !h("x-frame-options")) add("WEB-FRAME-001", "medium", "headers", "The page can be embedded in another site (clickjacking).", `Neither frame-ancestors nor X-Frame-Options is set${page.forms.some((f) => f.password) ? " on a page with a password form" : ""}.`, "Add frame-ancestors 'self' to the CSP (or X-Frame-Options: SAMEORIGIN).");
  else passed.push("Framing is restricted.");

  if ((h("x-content-type-options") ?? "").toLowerCase() !== "nosniff") add("WEB-NOSNIFF-001", "low", "headers", "Browsers may guess content types.", "X-Content-Type-Options: nosniff is absent.", "Send X-Content-Type-Options: nosniff.");
  else passed.push("MIME sniffing is disabled.");

  const referrer = (h("referrer-policy") ?? "").toLowerCase();
  if (!referrer) add("WEB-REFERRER-001", "low", "headers", "No Referrer-Policy: full URLs may leak to other sites.", "Referrer-Policy is absent.", "Send Referrer-Policy: strict-origin-when-cross-origin (or stricter).");
  else if (/unsafe-url|no-referrer-when-downgrade/.test(referrer)) add("WEB-REFERRER-002", "low", "headers", "Referrer-Policy leaks full URLs.", `Referrer-Policy: ${referrer}`, "Use strict-origin-when-cross-origin or no-referrer.");
  else passed.push("Referrer-Policy is set.");

  if (!h("permissions-policy")) add("WEB-PERMS-001", "info", "headers", "No Permissions-Policy: camera, microphone and location are not explicitly limited.", "Permissions-Policy is absent.", "Declare only the browser features the site uses, e.g. camera=(), microphone=(), geolocation=().");

  const acao = h("access-control-allow-origin");
  const credentials = (h("access-control-allow-credentials") ?? "").toLowerCase() === "true";
  if (acao === PROBE_ORIGIN && credentials) add("WEB-CORS-001", "high", "headers", "CORS reflects any origin with credentials: other sites can read authenticated responses.", "An unknown Origin was echoed back together with Access-Control-Allow-Credentials: true.", "Allow only an explicit list of trusted origins when credentials are enabled.");
  else if (acao === PROBE_ORIGIN) add("WEB-CORS-002", "low", "headers", "CORS reflects any origin.", "An unknown Origin was echoed in Access-Control-Allow-Origin.", "Reflect only origins from an allowlist. Review whether any response contains user-specific data.");
  else if (acao === "*" && credentials) add("WEB-CORS-003", "medium", "headers", "CORS wildcard is combined with credentials.", "Access-Control-Allow-Origin: * with Allow-Credentials: true.", "Browsers reject this combination; it usually signals a misconfigured policy. Use explicit origins.");

  // Cookies
  const cookies = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
  let cookieIssues = 0;
  for (const cookie of cookies.slice(0, 30)) {
    const name = short(cookie.split("=")[0], 40);
    const flags = cookie.toLowerCase();
    const missing = [!/;\s*secure/.test(flags) && https ? "Secure" : null, !/;\s*httponly/.test(flags) ? "HttpOnly" : null, !/;\s*samesite=/.test(flags) ? "SameSite" : null].filter(Boolean);
    if (missing.length) {
      cookieIssues += 1;
      const sensitive = /sess|auth|token|sid|login|jwt/i.test(name) && !/csrf|xsrf/i.test(name);
      add("WEB-COOKIE-001", sensitive ? "medium" : "low", "cookies", `Cookie "${name}" is missing ${missing.join(", ")}.`, "Cookie value not recorded.", "Set Secure, HttpOnly and SameSite=Lax (or Strict) on session cookies. HttpOnly is optional only for cookies that scripts must read.");
    }
  }
  if (cookies.length && !cookieIssues) passed.push("Cookies carry Secure, HttpOnly and SameSite.");

  // Components and disclosure
  const disclosed = [];
  for (const name of ["server", "x-powered-by", "x-aspnet-version", "x-aspnetmvc-version", "x-generator"]) {
    const value = h(name);
    if (value && (/\d+\.\d+/.test(value) || name !== "server")) disclosed.push(`${name}: ${short(value, 60)}`);
  }
  if (disclosed.length) add("WEB-DISCLOSURE-001", "low", "components", `Response headers reveal software${disclosed.some((d) => /\d/.test(d)) ? " and version" : ""}.`, disclosed.join("; "), "Remove or genericise the headers (server_tokens off; expose_php = Off; remove X-Powered-By). Then confirm the disclosed product is on a supported, patched version.");
  if (page.generator && /\d+\.\d+/.test(page.generator)) add("WEB-DISCLOSURE-002", "low", "components", "The CMS version is published in the page.", `<meta name="generator" content="${short(page.generator, 60)}">`, "Remove the generator meta tag and keep the CMS and its plugins updated.");

  const scriptHosts = [...page.scripts, ...page.styles];
  const compromised = scriptHosts.filter((s) => COMPROMISED_HOSTS.some((host) => s.url.hostname === host || s.url.hostname.endsWith(`.${host}`)));
  if (compromised.length) add("WEB-SUPPLY-001", "high", "components", "A script or style loads from a CDN with a known supply-chain compromise.", uniq(compromised.map((s) => s.url.hostname)).join(", "), "Remove it now. Self-host the library or use a trusted CDN with Subresource Integrity.");
  const noSri = scriptHosts.filter((s) => PUBLIC_CDN.test(s.url.hostname) && !s.integrity);
  if (noSri.length) add("WEB-SRI-001", "low", "components", "Public CDN files load without Subresource Integrity.", `${noSri.length} file(s), e.g. ${short(`${noSri[0].url.hostname}${noSri[0].url.pathname}`, 90)}`, 'Add integrity="sha384-…" crossorigin="anonymous" to versioned CDN files, or self-host them.');

  // First-party scripts: what any visitor downloads. Bounded count and size; bodies stay in memory only.
  const firstParty = uniq(page.scripts.filter((s) => s.url.origin === final.origin).map((s) => s.url.href)).slice(0, MAX_SCRIPTS);
  const bodies = [{ source: final.pathname || "/", text: `${html}` }];
  let scriptsRead = 0;
  for (const src of firstParty) {
    try {
      const res = await request(fetchImpl, new URL(src), { accept: "*/*" });
      requests += 1;
      if (res.status !== 200) { await discard(res); continue; }
      bodies.push({ source: new URL(src).pathname, text: await readText(res, MAX_SCRIPT_BYTES) });
      scriptsRead += 1;
    } catch { skipped.push(`Script ${short(new URL(src).pathname, 60)}: request failed.`); }
  }
  if (page.scripts.filter((s) => s.url.origin === final.origin).length > MAX_SCRIPTS) skipped.push(`Only the first ${MAX_SCRIPTS} first-party scripts were read.`);

  const secretHits = new Map();
  for (const body of bodies) for (const hit of scanSecrets(body.text, body.source)) {
    const key = `${hit.type}\u0000${hit.value}`;
    if (!secretHits.has(key)) secretHits.set(key, { ...hit, sources: [hit.source] });
    else secretHits.get(key).sources.push(hit.source);
  }
  for (const hit of secretHits.values()) {
    const info = hit.severity === "info";
    add(info ? "WEB-SECRET-002" : "WEB-SECRET-001", hit.severity, "exposure", `${hit.type} is exposed in public page code.`, `${hit.value} in ${uniq(hit.sources).slice(0, 3).join(", ")}${hit.note ? `. ${hit.note}` : ""}`, info ? "Public by design: verify its restrictions and access rules." : "Rotate the credential now, move it server-side and remove it from the bundle and git history.");
  }
  const envNames = uniq(bodies.flatMap((b) => b.text.match(CLIENT_ENV_SECRET) ?? [])).slice(0, 5);
  if (envNames.length) add("WEB-SECRET-003", "medium", "exposure", "Client bundle references public environment variables whose names suggest a secret.", envNames.join(", "), "Anything prefixed NEXT_PUBLIC_, VITE_ or REACT_APP_ is shipped to every visitor. Rename and move secret values server-side.");
  if (!secretHits.size && !envNames.length) passed.push(`No credential formats found in the page and ${scriptsRead} first-party script(s).`);

  const libs = new Map();
  for (const body of [{ source: "inline", text: page.inline }, ...bodies.slice(1)]) for (const lib of LIB_BANNERS) {
    const match = lib.re.exec(body.text);
    if (match && lib.eol(...match.slice(1).map(Number)) && !libs.has(lib.name)) libs.set(lib.name, { version: /\d+\.\d+(\.\d+)?/.exec(match[0])?.[0] ?? "?", note: lib.note, source: body.source });
  }
  for (const s of page.scripts) for (const [re, name] of URL_VERSIONS) {
    const match = re.exec(s.url.pathname + s.url.search);
    const lib = match && LIB_BANNERS.find((l) => l.name === name);
    if (lib && !libs.has(name) && lib.eol(...match.slice(1).map(Number))) libs.set(name, { version: /\d+\.\d+(\.\d+)?/.exec(match[0])?.[0] ?? "?", note: lib.note, source: short(s.url.pathname, 80) });
  }
  for (const [name, lib] of libs) add("WEB-LIB-001", "medium", "components", `Outdated or end-of-life library: ${name} ${lib.version}.`, `${lib.note} Found in ${lib.source}.`, `Upgrade ${name} to a supported version and re-test.`);

  const internal = uniq(bodies.flatMap((b) => [
    ...[...b.text.matchAll(/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?(?=[/"'\s])/g)].map((m) => m[0]),
    ...[...b.text.matchAll(/https?:\/\/(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?::\d{1,5})?/g)].map((m) => m[0]),
    ...[...b.text.matchAll(/https?:\/\/(?:staging|stage|dev|test|uat|preprod)[.-][\w.-]{1,100}\.[a-z]{2,24}/gi)].map((m) => m[0]),
  ])).filter((u) => !u.includes(final.hostname));
  if (internal.length) add("WEB-INTERNAL-001", "low", "exposure", "Internal or staging addresses appear in public code.", internal.slice(0, 4).join(", "), "Remove development endpoints from production builds and make sure staging hosts are not publicly reachable.");
  if (page.directoryListing) add("WEB-LISTING-001", "medium", "exposure", "Directory listing is enabled.", 'The page is an auto-generated "Index of /" listing.', "Disable autoindex (nginx) or Options -Indexes (Apache).");

  let maps = 0;
  const exposedMaps = [];
  for (const body of bodies.slice(1)) {
    if (maps >= MAX_MAP_PROBES) break;
    const ref = /\/\/[#@]\s*sourceMappingURL=([^\s'"]{1,300}\.map)\s*$/m.exec(body.text)?.[1];
    if (!ref || /^data:/i.test(ref)) continue;
    let mapUrl;
    try { mapUrl = new URL(ref, new URL(body.source, final.origin)); } catch { continue; }
    if (mapUrl.origin !== final.origin) continue;
    try {
      maps += 1;
      const res = await request(fetchImpl, mapUrl, { accept: "application/json,*/*;q=0.5" });
      requests += 1;
      // A soft-404 or SPA fallback answers 200 with HTML; only a real source map (JSON with version and mappings) counts.
      const head = res.status === 200 ? await readText(res, 64_000) : (await discard(res), "");
      // Keys may come in any order and sourcesContent can push "mappings" past the bounded prefix, so any map key is enough.
      if (/^\s*(?:\)\]\}'[^\n]*\n)?\s*\{/.test(head) && /"(?:version|sources|mappings|sections|sourcesContent)"\s*:/.test(head)) exposedMaps.push(mapUrl.pathname);
    } catch { /* not reachable */ }
  }
  if (exposedMaps.length) add("WEB-SOURCEMAP-001", "medium", "exposure", "Source maps are publicly downloadable: your original source code is readable.", exposedMaps.join(", "), "Disable production source maps (or upload them privately to the error tracker) and block *.map at the server.");

  // Attack surface: one missing-page probe, robots.txt and security.txt.
  try {
    const probePath = `/cda-missing-${crypto.randomBytes(5).toString("hex")}`;
    const res = await request(fetchImpl, new URL(probePath, final.origin));
    requests += 1;
    const body = await readText(res, 200_000);
    if (/Traceback \(most recent call last\)|Stack trace:|at [\w.$]+ \(.*:\d+:\d+\)|Whoops, looks like something went wrong|Django Version:|Fatal error:|Exception in thread|\bat Object\.<anonymous>/i.test(body)) add("WEB-DEBUG-001", "medium", "exposure", "The error page reveals a stack trace or debug output.", `GET ${probePath} answered ${res.status} with debug details.`, "Turn off debug mode in production and serve a generic error page.");
    if (res.status === 200) add("WEB-404-001", "info", "surface", "Unknown URLs answer 200 (soft 404).", `GET ${probePath} answered 200.`, "Return a real 404 status for missing pages so monitoring and scanners see the truth.");
    else passed.push("Missing pages return a real error status.");
  } catch { skipped.push("Missing-page probe: request failed."); }

  try {
    const res = await request(fetchImpl, new URL("/robots.txt", final.origin), { accept: "text/plain" });
    requests += 1;
    const body = res.status === 200 ? await readText(res, 100_000) : (await discard(res), "");
    const sensitive = uniq([...body.matchAll(/^\s*disallow:\s*(\S{1,200})/gim)].map((m) => m[1]).filter((p) => /(admin|backup|bak|old|staging|stage|dev|test|private|secret|config|db|sql|panel|internal|tmp)/i.test(p) && !/wp-admin\/?$/i.test(p)));
    if (sensitive.length) add("WEB-ROBOTS-001", "info", "surface", "robots.txt advertises sensitive-looking paths.", sensitive.slice(0, 6).join(", "), "robots.txt is public. Protect these paths with authentication instead of hiding them.");
  } catch { skipped.push("robots.txt: request failed."); }

  try {
    const sec = await request(fetchImpl, new URL("/.well-known/security.txt", final.origin), { accept: "text/plain" });
    requests += 1;
    const body = sec.status === 200 && /text\/plain/i.test(sec.headers.get("content-type") ?? "") ? await readText(sec, 32_000) : (await discard(sec), null);
    if (body === null) add("WEB-SECTXT-001", "info", "surface", "No security.txt: researchers have no clear way to report a problem.", `/.well-known/security.txt answered ${sec.status}`, "Publish /.well-known/security.txt with a contact and expiry (RFC 9116).");
    else {
      const expires = /^expires:\s*(.+)$/im.exec(body)?.[1];
      if (!/^contact:/im.test(body)) add("WEB-SECTXT-002", "info", "surface", "security.txt has no Contact field.", "RFC 9116 requires at least one Contact.", "Add Contact: mailto:security@<your-domain>.");
      if (!expires) add("WEB-SECTXT-003", "info", "surface", "security.txt has no Expires field.", "RFC 9116 requires Expires.", "Add Expires: <ISO 8601 date within a year>.");
      else if (Date.parse(expires) < now) add("WEB-SECTXT-004", "low", "surface", "security.txt has expired.", `Expires: ${short(expires, 40)}`, "Update the Expires date and review the contact.");
      if (!findings.some((f) => f.id.startsWith("WEB-SECTXT"))) passed.push("security.txt is published and current.");
    }
  } catch { skipped.push("security.txt: request failed."); }

  // TLS
  let tlsInfo = null;
  let legacy = null;
  if (https) {
    tlsInfo = await tlsProbe(final.hostname, Number(final.port || 443));
    if (!tlsInfo) skipped.push("TLS details: handshake probe unavailable.");
    else {
      const days = tlsInfo.validTo ? Math.floor((Date.parse(tlsInfo.validTo) - now) / 86400_000) : null;
      if (tlsInfo.authorized === false) add("WEB-TLS-001", "high", "transport", "The TLS certificate is not trusted by this machine.", short(tlsInfo.error ?? "certificate validation failed", 80), "Install a valid certificate chain (certificate plus intermediate) from a trusted CA and match the hostname.");
      if (days !== null && days < 0) add("WEB-TLS-002", "high", "transport", "The TLS certificate has expired.", `Expired ${-days} day(s) ago.`, "Renew the certificate now and automate renewal.");
      else if (days !== null && days < 21) add("WEB-TLS-003", "medium", "transport", "The TLS certificate expires soon.", `${days} day(s) left.`, "Renew the certificate and automate renewal (for example ACME).");
      if (/^TLSv1(\.1)?$|^SSLv/.test(tlsInfo.protocol ?? "")) add("WEB-TLS-004", "high", "transport", "An obsolete TLS version was negotiated.", `Protocol: ${tlsInfo.protocol}`, "Disable TLS 1.0/1.1; allow TLS 1.2 and 1.3 only.");
      else if (tlsInfo.protocol === "TLSv1.2") add("WEB-TLS-006", "info", "transport", "TLS 1.3 was not negotiated.", "The server chose TLS 1.2 with a TLS 1.3-capable client.", "Enable TLS 1.3 on the server or CDN.");
      if (!findings.some((f) => /^WEB-TLS-00[1-4]$/.test(f.id))) passed.push(`TLS: ${short(tlsInfo.protocol, 12)}, certificate valid${days !== null ? ` for ${days} more day(s)` : ""}.`);
    }
    legacy = await legacyTlsProbe(final.hostname, Number(final.port || 443));
    if (legacy && !findings.some((f) => f.id === "WEB-TLS-004")) add("WEB-TLS-005", "medium", "transport", `The server still accepts ${legacy}.`, `A handshake limited to TLS 1.0/1.1 succeeded (${legacy}).`, "Disable TLS 1.0 and 1.1; allow only TLS 1.2 and 1.3.");
    else if (!legacy) passed.push("Legacy TLS 1.0/1.1 handshakes are refused.");
  }

  // E-mail and DNS (separate consent: public DNS lookups through the system resolver).
  let dnsReport = null;
  if (dnsConsent === true && !/^[\d.:]+$/.test(final.hostname) && final.hostname.includes(".")) {
    tested.push("email");
    const domain = final.hostname.replace(/^www\./i, "").toLowerCase();
    const safeCall = async (fn) => { try { return await fn(); } catch (error) { return ["ENODATA", "ENOTFOUND", "ENOTIMP"].includes(error?.code) ? [] : null; } };
    const [txt, dmarcTxt, mx, caa] = await Promise.all([safeCall(() => resolver.txt(domain)), safeCall(() => resolver.txt(`_dmarc.${domain}`)), safeCall(() => resolver.mx(domain)), safeCall(() => resolver.caa(domain))]);
    const spf = (txt ?? []).filter((r) => /^v=spf1\b/i.test(r));
    const dmarc = (dmarcTxt ?? []).filter((r) => /^v=DMARC1\b/i.test(r));
    const sendsMail = Array.isArray(mx) && mx.length > 0;
    dnsReport = { domain, resolved: txt !== null, mx: sendsMail, spf: spf.map((r) => short(r, 160)), dmarc: dmarc.map((r) => short(r, 160)), caa: Array.isArray(caa) ? caa.length : null };
    if (txt === null) skipped.push("DNS: the resolver did not answer; e-mail records not checked.");
    else {
      if (!spf.length) add("WEB-SPF-001", sendsMail ? "medium" : "low", "email", "No SPF record: anyone can claim to send mail from this domain.", `No v=spf1 TXT record on ${domain}.`, sendsMail ? "Publish one SPF record that lists your mail providers and ends in -all or ~all." : "If the domain sends no mail, publish v=spf1 -all.");
      else if (spf.length > 1) add("WEB-SPF-002", "medium", "email", "Multiple SPF records make SPF invalid.", spf.map((s) => short(s, 70)).join(" | "), "Merge them into a single v=spf1 record.");
      else if (/[+]all\b/i.test(spf[0])) add("WEB-SPF-003", "high", "email", "SPF allows any server to send mail (+all).", short(spf[0], 120), "Replace +all with -all (or ~all while testing).");
      else if (/\?all\b/i.test(spf[0])) add("WEB-SPF-004", "low", "email", "SPF is neutral (?all).", short(spf[0], 120), "Use -all or ~all.");
      else passed.push("SPF is published.");
      if (dmarcTxt === null) skipped.push(`DNS: the _dmarc.${domain} lookup failed; DMARC not checked.`);
      else if (!dmarc.length) add("WEB-DMARC-001", "medium", "email", "No DMARC record: the domain can be spoofed in phishing.", `No TXT record at _dmarc.${domain}.`, `Publish _dmarc.${domain} TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}".`);
      else {
        const policy = /\bp=(\w+)/i.exec(dmarc[0])?.[1]?.toLowerCase();
        if (policy === "none") add("WEB-DMARC-002", "low", "email", "DMARC is in monitoring mode only (p=none).", short(dmarc[0], 120), "Move to p=quarantine, then p=reject, once the reports look clean.");
        if (!/\brua=/i.test(dmarc[0])) add("WEB-DMARC-003", "info", "email", "DMARC has no aggregate-report address (rua).", short(dmarc[0], 120), "Add rua=mailto:… to receive reports about who sends mail as you.");
        if (policy && policy !== "none") passed.push(`DMARC is enforced (p=${policy}).`);
      }
      if (Array.isArray(caa) && caa.length === 0) add("WEB-CAA-001", "info", "email", "No CAA record: any certificate authority may issue certificates for the domain.", `No CAA record on ${domain}.`, "Add a CAA record naming the CA you use.");
    }
  } else if (dnsConsent !== true) skipped.push("E-mail and DNS records (SPF, DMARC, CAA): not checked. Add --dns to include them.");

  const order = { P0: 0, P1: 1, P2: 2, P3: 3 };
  findings.sort((a, b) => order[a.priority] - order[b.priority] || a.id.localeCompare(b.id));
  const score = scoreWeb(findings, tested);
  return {
    format: "cda.web.v1",
    createdAt: new Date(now).toISOString(),
    target: `${start.origin}${start.pathname}`,
    finalUrl: `${final.origin}${final.pathname}`,
    redirects: chain,
    crossHostRedirect: final.hostname !== start.hostname,
    tls: tlsInfo ? { protocol: short(tlsInfo.protocol, 12), validTo: short(tlsInfo.validTo, 40), issuer: short(tlsInfo.issuer, 60), legacyAccepted: legacy ? short(legacy, 12) : null } : null,
    dns: dnsReport,
    score,
    counts: Object.fromEntries(["P0", "P1", "P2", "P3"].map((p) => [p, findings.filter((f) => f.priority === p).length])),
    findings,
    passed,
    skipped,
    fixPack: buildFixPack({ headers: headerMap, scripts: page.scripts.map((s) => s.url.pathname), generator: page.generator, host: final.hostname, findings }),
    coverage: { page: Boolean(html), firstPartyScripts: scriptsRead, sourceMapProbes: maps, dns: Boolean(dnsReport?.resolved) },
    policy: { requests, method: "GET only", crawling: false, payloads: false, authentication: false, portScan: false, bodyStored: false, secretsStored: false, dnsLookups: dnsConsent === true },
    limitations: [
      "Public IP destinations only; DNS addresses are checked and pinned. Redirects outside the approved hostname/port and HTTPS downgrades are refused.",
      "Passive check of one page: response headers, cookie flags, TLS, the page's own scripts and a few public files. It cannot see logic flaws, injection, broken access control or anything behind a login.",
      "Headers can differ per page and per CDN edge. Re-check key pages such as login and checkout.",
      "Secret detection matches known credential formats in code any visitor downloads. Values are never stored; only a fingerprint is kept.",
      "A clean result means these specific controls are present, not that the site is secure.",
    ],
  };
}

export function renderWeb(report) {
  const score = report.score;
  const categories = score?.categories?.filter((c) => c.tested) ?? [];
  const fixes = report.fixPack ?? [];
  return `# Cyber Defense Agent — website posture check

Target: ${markdown(report.target)}

Final URL: ${markdown(report.finalUrl)}${report.crossHostRedirect ? " (redirected to a different host — confirm you are authorized for it)" : ""}

Checked: ${report.createdAt}. Requests sent: ${report.policy.requests} (GET only; no crawling, payloads, logins or port scans).${report.policy.dnsLookups ? " Public DNS records were read." : ""}
${score ? `\n**Security score: ${score.score}/100 (grade ${score.grade})**\n\n| Area | Grade | Findings |\n|---|---|---|\n${categories.map((c) => `| ${c.label} | ${c.grade} | ${c.findings} |`).join("\n")}\n` : ""}
| P0 | P1 | P2 | P3 |
|---|---|---|---|
| ${report.counts.P0 ?? 0} | ${report.counts.P1} | ${report.counts.P2} | ${report.counts.P3} |

## Findings

${report.findings.length ? report.findings.map((f) => `### ${f.priority} · ${f.id} — ${markdown(f.title)}\n\n- Evidence: ${markdown(f.evidence)}\n- Fix: ${markdown(f.fix)}`).join("\n\n") : "No issue found in the checked controls."}

## Controls in place

${report.passed.length ? report.passed.map((s) => `- ${markdown(s)}`).join("\n") : "- None of the checked controls passed."}
${fixes.length ? `\n## Ready-to-use fixes\n\n${fixes.map((f) => `### ${f.title}\n\n\`\`\`${f.lang}\n${f.code.replaceAll("```", "'''")}\n\`\`\`${f.note ? `\n\n${f.note}` : ""}`).join("\n\n")}\n` : ""}${report.skipped.length ? `\n## Not checked\n\n${report.skipped.map((s) => `- ${markdown(s)}`).join("\n")}\n` : ""}
## Limits

${report.limitations.map((s) => `- ${s}`).join("\n")}
`;
}
