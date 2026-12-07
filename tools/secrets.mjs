import crypto from "node:crypto";

/**
 * Credential formats that must never ship in public HTML or JavaScript.
 * [name, severity, regex, keywords]: a detector runs only when one of its lower-case keywords occurs in the
 * text, so multi-megabyte bundles stay fast. Bounded repeats keep every pattern linear on hostile input.
 * Formats adapted from KagiCyber (MIT, https://github.com/kvdzidev/kagicyber) and the vendors' token docs.
 * Severity "review" means a heuristic: placeholders are dropped and the match is reported as low/medium.
 */
export const SECRET_PATTERNS = [
  ["AWS access key ID", "high", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, ["akia", "asia"]],
  ["Azure storage connection string", "critical", /DefaultEndpointsProtocol=https?;AccountName=[^;\s]{1,64};AccountKey=[A-Za-z0-9+/=]{80,120}/g, ["accountkey="]],
  ["Google service account key", "critical", /"private_key_id"\s*:\s*"[a-f0-9]{40}"/g, ["private_key_id"]],
  ["DigitalOcean token", "critical", /\bdo[opr]_v1_[a-f0-9]{64}\b/g, ["_v1_"]],
  ["HashiCorp Vault token", "critical", /\bhvs\.[A-Za-z0-9_-]{90,200}/g, ["hvs."]],
  ["Terraform Cloud token", "critical", /\b[A-Za-z0-9]{14}\.atlasv1\.[A-Za-z0-9_=-]{60,200}/g, ["atlasv1"]],
  ["Doppler token", "critical", /\bdp\.(?:pt|st|sa|ct|scim|audit)\.[A-Za-z0-9]{40,100}/g, ["dp."]],
  ["Pulumi access token", "high", /\bpul-[a-f0-9]{40}\b/g, ["pul-"]],
  ["Netlify personal access token", "high", /\bnfp_[A-Za-z0-9]{36,60}\b/g, ["nfp_"]],
  ["Supabase personal access token", "critical", /\bsbp_[a-f0-9]{40}\b/g, ["sbp_"]],
  ["Supabase secret API key", "critical", /\bsb_secret_[A-Za-z0-9_-]{20,80}/g, ["sb_secret_"]],
  ["Grafana token", "high", /\b(?:glc_[A-Za-z0-9+/=]{32,200}|glsa_[A-Za-z0-9]{32}_[a-f0-9]{8})/g, ["glc_", "glsa_"]],
  ["Sentry auth token", "high", /\b(?:sntrys_[A-Za-z0-9+/=_-]{60,300}|sntryu_[a-f0-9]{64})/g, ["sntry"]],
  ["New Relic user API key", "high", /\bNRAK-[A-Z0-9]{27}\b/g, ["nrak-"]],
  ["GitHub token", "critical", /\b(?:gh[pousr]_[0-9A-Za-z]{36,255}|github_pat_[0-9A-Za-z_]{60,255})\b/g, ["ghp_", "gho_", "ghu_", "ghs_", "ghr_", "github_pat_"]],
  ["GitLab token", "critical", /\bglpat-[0-9A-Za-z_-]{20,64}\b/g, ["glpat-"]],
  ["npm access token", "critical", /\bnpm_[A-Za-z0-9]{36}\b/g, ["npm_"]],
  ["PyPI API token", "critical", /\bpypi-AgEIcHlwaS5vcmc[A-Za-z0-9_-]{50,300}/g, ["pypi-"]],
  ["Docker Hub token", "high", /\bdckr_pat_[A-Za-z0-9_-]{27,64}/g, ["dckr_pat_"]],
  ["Atlassian API token", "high", /\bATATT3[A-Za-z0-9_=-]{100,300}/g, ["atatt3"]],
  ["Live secret key (Stripe, Clerk)", "critical", /\b(?:sk|rk)_live_[0-9A-Za-z]{20,255}\b/g, ["_live_"]],
  ["Stripe test secret key", "low", /\bsk_test_[0-9A-Za-z]{20,255}\b/g, ["sk_test_"]],
  ["Stripe webhook secret", "high", /\bwhsec_[A-Za-z0-9]{32,100}\b/g, ["whsec_"]],
  ["Square access token", "critical", /\b(?:EAAA[A-Za-z0-9_-]{60}|sq0atp-[A-Za-z0-9_-]{22}|sq0csp-[A-Za-z0-9_-]{43})\b/g, ["eaaa", "sq0atp-", "sq0csp-"]],
  ["Shopify token", "critical", /\bshp(?:at|ss|ca|pa)_[0-9a-fA-F]{32}\b/g, ["shpat_", "shpss_", "shpca_", "shppa_"]],
  ["OpenAI API key", "critical", /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{20,300}|\bsk-[A-Za-z0-9]{20}T3BlbkFJ[A-Za-z0-9]{20}\b/g, ["sk-"]],
  ["Anthropic API key", "critical", /\bsk-ant-[A-Za-z0-9_-]{20,300}/g, ["sk-ant-"]],
  ["Hugging Face token", "high", /\bhf_[A-Za-z0-9]{34,64}\b/g, ["hf_"]],
  ["Groq API key", "high", /\bgsk_[A-Za-z0-9]{48,64}\b/g, ["gsk_"]],
  ["Perplexity API key", "high", /\bpplx-[A-Za-z0-9]{40,64}\b/g, ["pplx-"]],
  ["xAI API key", "high", /\bxai-[A-Za-z0-9]{60,100}\b/g, ["xai-"]],
  ["Replicate API token", "high", /\br8_[A-Za-z0-9]{37}\b/g, ["r8_"]],
  ["Slack token", "high", /\bxox[abposr]-[0-9A-Za-z-]{10,200}\b/g, ["xox"]],
  ["Slack webhook", "medium", /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/]{10,120}/g, ["hooks.slack.com"]],
  ["Discord webhook", "medium", /https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,30}\/[A-Za-z0-9_-]{20,100}/g, ["/api/webhooks/"]],
  ["Microsoft Teams webhook", "medium", /https:\/\/[a-z0-9-]{1,63}\.webhook\.office\.com\/webhookb2\/[A-Za-z0-9@/_-]{20,300}/g, ["webhook.office.com"]],
  ["Telegram bot token", "high", /\b[0-9]{8,10}:AA[0-9A-Za-z_-]{33}\b/g, [":aa"]],
  ["SendGrid API key", "high", /\bSG\.[A-Za-z0-9_-]{16,64}\.[A-Za-z0-9_-]{16,64}/g, ["sg."]],
  ["Brevo (Sendinblue) API key", "high", /\bxkeysib-[a-f0-9]{64}-[A-Za-z0-9]{16}\b/g, ["xkeysib-"]],
  ["Mailgun API key", "high", /\bkey-[0-9a-f]{32}\b/g, ["key-"]],
  ["Mailchimp API key", "high", /\b[0-9a-f]{32}-us[0-9]{1,2}\b/g, ["-us"]],
  ["Linear API key", "high", /\blin_api_[A-Za-z0-9]{40}\b/g, ["lin_api_"]],
  ["Notion integration token", "high", /\b(?:secret_[A-Za-z0-9]{43}|ntn_[A-Za-z0-9]{40,60})\b/g, ["secret_", "ntn_"]],
  ["Figma personal access token", "high", /\bfigd_[A-Za-z0-9_-]{40,80}/g, ["figd_"]],
  ["Postman API key", "high", /\bPMAK-[a-f0-9]{24}-[a-f0-9]{34}\b/g, ["pmak-"]],
  ["Firebase Cloud Messaging server key", "high", /\bAAAA[A-Za-z0-9_-]{7}:APA91b[A-Za-z0-9_-]{100,200}/g, ["apa91b"]],
  ["Google API key", "medium", /\bAIza[0-9A-Za-z_-]{35}\b/g, ["aiza"]],
  ["Google OAuth client secret", "high", /\bGOCSPX-[0-9A-Za-z_-]{20,64}/g, ["gocspx-"]],
  ["Mapbox secret token", "high", /\bsk\.eyJ[A-Za-z0-9_.-]{20,400}/g, ["sk.eyj"]],
  ["Private key", "critical", /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----/g, ["private key"]],
  ["age secret key", "critical", /\bAGE-SECRET-KEY-1[0-9A-Z]{58}\b/g, ["age-secret-key-"]],
  ["Credentials in connection URL", "critical", /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|rediss|amqps?):\/\/[^\s:/@'"`]{1,256}:[^\s@'"`]{1,256}@[^\s'"`]{1,256}/g, ["postgres", "mysql", "mongodb", "redis", "amqp"]],
  ["JWT", "review", /\beyJ[A-Za-z0-9_-]{8,4096}\.eyJ[A-Za-z0-9_-]{8,8192}\.[A-Za-z0-9_-]{8,4096}/g, ["eyj"]],
  ["Generic secret assignment", "review", /\b(?:api[_-]?key|secret|client[_-]?secret|access[_-]?token|auth[_-]?token|password|passwd)\b["']?\s{0,4}[:=]\s{0,4}["'`]([^"'`\s]{12,200})["'`]/gi, ["key", "secret", "token", "passw"]],
];

const PLACEHOLDER = /(your|example|sample|dummy|placeholder|changeme|xxxx|\*\*\*\*|<|\$\{|process\.env|import\.meta\.env|todo|test1234|password123|lorem|redacted|insert)/i;
const MAX_HITS_PER_FORMAT = 200;

/** Shannon entropy in bits per character. */
export function entropy(value) {
  if (!value) return 0;
  const counts = new Map();
  for (const ch of value) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    bits -= p * Math.log2(p);
  }
  return bits;
}

/**
 * A secret is never stored. The report keeps a short vendor prefix (public by design, e.g. "AKIA"),
 * the length and an 8-character SHA-256 fingerprint so the owner can match it to the key they rotate.
 */
export function maskSecret(value) {
  const text = String(value);
  const prefix = /^[A-Za-z]{2,6}[_-]/.exec(text)?.[0] ?? text.slice(0, Math.min(4, Math.floor(text.length / 4)));
  const fp = crypto.createHash("sha256").update(text).digest("hex").slice(0, 8);
  return `${prefix}… (${text.length} chars, sha256:${fp})`;
}

function jwtRole(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return typeof payload?.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

/**
 * Scan untrusted text (HTML or a JavaScript bundle) for credentials. Returns masked matches only:
 * { type, severity: critical|high|medium|low|info, value (masked), line, source, note? }.
 */
export function scanSecrets(text, source = "input") {
  const input = String(text ?? "");
  const lower = input.toLowerCase();
  const out = [];
  const seen = new Set();
  let starts = null;
  const lineOf = (index) => {
    if (!starts) {
      starts = [0];
      for (let i = 0; i < input.length; i += 1) if (input.charCodeAt(i) === 10) starts.push(i + 1);
    }
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
  for (const [name, baseSeverity, pattern, keywords] of SECRET_PATTERNS) {
    if (!keywords.some((k) => lower.includes(k))) continue;
    let hits = 0;
    for (const match of input.matchAll(pattern)) {
      if (++hits > MAX_HITS_PER_FORMAT) break;
      const value = match[0];
      let type = name;
      let severity = baseSeverity;
      let note;
      if (name === "JWT") {
        const role = jwtRole(value);
        if (role === "service_role") [type, severity] = ["Supabase service_role JWT", "critical"];
        else if (role === "anon") [type, severity, note] = ["Supabase anon JWT", "info", "Public by design; confirm Row Level Security is enabled on every table."];
        else [type, severity] = ["JWT (review)", "review"];
      }
      if (name === "Generic secret assignment" && entropy(match[1] ?? "") < 3.2) continue;
      if (severity === "review") {
        if (PLACEHOLDER.test(value)) continue;
        severity = name === "Generic secret assignment" ? "medium" : "low";
        note = "Heuristic match: confirm it is a real credential before acting.";
      }
      if (name === "Google API key") {
        const context = input.slice(Math.max(0, match.index - 200), match.index + 200);
        if (/authDomain|firebase/i.test(context)) [severity, note] = ["info", "Firebase web API key: public by design. Check Firebase security rules and API restrictions."];
        else note = "Restrict this key by HTTP referrer and API in the Google Cloud console.";
      }
      if (name === "Stripe test secret key") note = "Test-mode key; still rotate it and keep it server-side.";
      const key = `${type}\u0000${value}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ type, severity, value: maskSecret(value), line: lineOf(match.index), source, ...(note ? { note } : {}) });
    }
  }
  return out;
}

/** Framework variables compiled into client bundles whose names suggest a secret. */
export const CLIENT_ENV_SECRET = /\b(?:NEXT_PUBLIC|VITE|REACT_APP|NUXT_PUBLIC|EXPO_PUBLIC|GATSBY)_[A-Z0-9_]{0,60}(?:SECRET|PRIVATE|SERVICE_ROLE|PASSWORD|ADMIN)[A-Z0-9_]{0,40}\b/g;
