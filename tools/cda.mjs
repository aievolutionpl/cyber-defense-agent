#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  StateStore,
  PolicyError,
  propose,
  approve,
  authorized,
  deny,
  sha,
  scopeDigest,
} from "./scope.mjs";
import { render, validateReport } from "./engine.mjs";
import { runModule } from "./module-runner.mjs";
import { compareReports, renderComparison, toSarif } from "./comparison.mjs";
import { onboarding } from "./onboarding.mjs";
import { modelSummary } from "./triage.mjs";
import { welcomeTerminal } from "./welcome.mjs";
import { detectAgents, buildAgentBridge, startMiniUi } from "./ui.mjs";
import { renderUpdatePlan } from "./updates.mjs";
import { renderInventory } from "./inventory.mjs";
import { renderAdvisories } from "./advisories.mjs";
import { renderWeb } from "./web.mjs";
import { renderPosture } from "./posture.mjs";
import { collect, renderVisual, expertFinding, printPdf } from "./visual.mjs";
import { runDetectionBenchmark, renderBenchmarkMarkdown } from "./benchmark.mjs";
import { markdown } from "./redact.mjs";
import {
  PROVIDERS,
  ProviderError,
  detectProviders,
  resolveProvider,
  saveModelConfig,
  loadModelConfig,
  storeApiKey,
  forgetApiKey,
  callModel,
  systemPrompt,
  buildBrief,
  briefPrompt,
  renderExplanation,
  sanitizeModelMarkdown,
} from "./providers.mjs";
import { chatTerminal } from "./chat.mjs";
import { runDoctor, renderDoctor } from "./doctor.mjs";

function gitStagedFiles(rootDir) {
  if (typeof rootDir !== "string" || !rootDir) deny("INVALID_ROOT");
  try {
    const out = execFileSync(
      "git",
      ["-C", rootDir, "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
      { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] },
    );
    return out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    deny("GIT_STAGED_UNAVAILABLE");
  }
}

export function renderPrComment(scope, retestReport) {
  authorized(scope);
  if (
    retestReport?.format !== "cda.retest.v1" ||
    !Array.isArray(retestReport.results)
  )
    deny("INCOMPATIBLE_REPORT");
  const rows = retestReport.results
    .map(
      (r) =>
        `| \`${markdown(r.ruleId)}\` | \`${markdown(r.path)}:${r.line}\` | **${r.priority}** | \`${markdown(r.status)}\` | ${markdown(r.reason)} |`,
    )
    .join("\n");
  return `### 🛡️ Cyber Defense Agent — Verification Proof\n\n| Rule | Location | Priority | Status | Evidence |\n|---|---|---|---|---|\n${rows || "| — | — | — | `clear` | No prior findings in scope. |"}\n\n- **New findings introduced:** ${retestReport.added?.length ?? 0}\n- **Execution boundary:** Local static verification only; no target code executed.\n`;
}

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const store = new StateStore(ROOT);
let dashboardScope;
const help = `Cyber Defense Agent v0.4 — evidence tools for a defensive agent (AI Evolution Polska)

Interactive Command Center & Agent Bridge
  node tools/cda.mjs start [--lang pl|en]
  node tools/cda.mjs ui [--lang pl|en] [--port 3109]
  node tools/cda.mjs agent [--host claude|codex] [--mission demo|code|pc|web|report] [--target <path|url>] [--lang pl|en]

Connect a model (optional; the model gets no tools, files or shell)
  node tools/cda.mjs doctor [--lang pl|en]
  node tools/cda.mjs providers
  node tools/cda.mjs connect --provider claude-code|codex|openrouter|anthropic|openai|gemini|ollama|local-openai [--model <id>] [--key-stdin|--forget-key]
  node tools/cda.mjs explain --from <report> [--from <report>] [--scope <scope>] [--question <text>] [--provider <id>] [--model <id>] [--name <out>] [--lang pl|en] (--dry-run | --send-summary)
  node tools/cda.mjs ask --question <text> [--provider <id>] [--model <id>] [--lang pl|en] --send-question
  node tools/cda.mjs chat [--provider <id>] [--model <id>] [--lang pl|en]
  explain sends only a bounded, redacted brief (priority, area, title, fix hint) after --send-summary;
  --dry-run prints exactly what would be sent and sends nothing. API keys come from the environment
  (OPENROUTER_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY) or a user-level file outside the repository.

Files you approve (read-only, exact allowlist, 24 h)
  node tools/cda.mjs scope --root <directory> (--allow <file> [--allow <file>] | --git-staged) --name <scope>
  node tools/cda.mjs approve --scope <scope> --root <directory> --proposal <digest> --yes
  node tools/cda.mjs show --scope <scope>
  node tools/cda.mjs onboarding --scope <scope>
  node tools/cda.mjs review --scope <scope> --name <report>
  node tools/cda.mjs import --scope <scope> --input <relative.json|relative.sarif> --name <report> [--format gitleaks|trivy|osv]
  node tools/cda.mjs deps --scope <scope> --input <lockfile> --name <inventory>
  node tools/cda.mjs updates --scope <scope> --input <inventory.json> --name <plan>
  node tools/cda.mjs retest --scope <scope> --before <report> --after <report> --name <retest>
  node tools/cda.mjs compare --scope <scope> --before <report> --after <report> --name <comparison>
  node tools/cda.mjs sarif --scope <scope> --report <report> --name <export>
  node tools/cda.mjs summary --scope <scope> --report <report> --name <summary>
  node tools/cda.mjs revoke --scope <scope>

This machine (read-only OS queries; needs the user's consent)
  node tools/cda.mjs inventory --name <inventory> --yes
  node tools/cda.mjs posture --name <report> --yes [--online]
  posture checks firewall, disk encryption, antivirus, auto-updates, pending restart, OS support and pending
  updates from the local package cache. --online also asks the vendor update service (Windows Update, winget,
  Apple softwareupdate) which updates are missing. It prepares update commands; it never installs anything.

Known vulnerabilities (sends package names + versions to OSV.dev; needs consent)
  node tools/cda.mjs advisories --inventory <inventory> --name <report> --share-package-names

A website you own or are authorized to assess (a few passive GET requests)
  node tools/cda.mjs web --url <https://...> --name <report> --authorized [--dns]
  Reads the page, its own scripts (secrets, outdated libraries, source maps), robots.txt, security.txt and
  one missing-page probe. --dns also reads the domain's public SPF, DMARC, MX and CAA records.

Deliverables (local files only)
  node tools/cda.mjs finding --name <expert-report> --priority <P0|P1|P2|P3|IDEA> --area <area> --title <text> --fix <text> [--impact <text>] [--evidence <text>] [--verify <text>]
  node tools/cda.mjs report --name <audit-report> --from <report> [--from <report>] [--title <text>] [--lang en|pl] [--pdf]
  node tools/cda.mjs dashboard [--lang en|pl] [--scope <scope>]
  Add --scope <scope> to report or dashboard to show only that project's file reports.

The report is a dark, print-ready HTML file. With --pdf (after the user agrees) it also starts a locally
installed Chromium-based browser in headless mode to print that one file to PDF.
The dashboard (.cda/reports/dashboard.html) rebuilds itself after every command and refreshes in the browser.

Reports: .cda/reports/<name>.json and .md. Nothing is installed, changed or executed in a target.
Use only a trusted copy of these tools, outside the reviewed project.
`;

/** The dashboard is derived state: every stored report, re-rendered. Failure never blocks a command. */
function refreshDashboard(lang = "en", rootKey) {
  const named = [];
  for (const name of store.list("reports")) {
    try { named.push([name, store.read("reports", name)]); } catch { /* skip unreadable state */ }
  }
  const name = rootKey ? `dashboard-${rootKey.slice(0, 16)}-${lang}` : "dashboard";
  return store.write("reports", name, renderVisual(collect(named, { rootKey }), { lang, mode: "dashboard" }), "html");
}

async function readStdin(limit = 4096) {
  let data = "";
  for await (const chunk of process.stdin) {
    data += chunk;
    if (data.length > limit) deny("INVALID_INPUT");
  }
  return data.trim();
}

/** Model connection commands. Every transmission needs its own explicit flag. */
async function modelCommand(command, v) {
  const lang = v.lang || loadModelConfig(ROOT).lang || "pl";
  if (command === "doctor") {
    const result = runDoctor({ rootDir: ROOT });
    process.stdout.write(v.json ? `${JSON.stringify(result, null, 2)}\n` : renderDoctor(result, lang));
    return;
  }
  if (command === "providers") {
    const status = detectProviders({ rootDir: ROOT });
    if (v.json) { process.stdout.write(`${JSON.stringify(status, null, 2)}\n`); return; }
    const rows = status.providers.map((p) => `${p.selected ? "▶" : " "} ${p.ready ? "\x1b[32m✓\x1b[0m" : "\x1b[33m○\x1b[0m"} ${p.id.padEnd(12)} ${p.kind.padEnd(5)} ${(p.version || p.keyHint || p.defaultModel || "").toString().padEnd(26)} ${p.ready ? "" : p.setup}`);
    process.stdout.write(`Model providers (local check only, nothing sent)\n${rows.join("\n")}\nSelected: ${status.config.provider ?? "none"}${status.config.model ? ` · ${status.config.model}` : ""}\n`);
    return;
  }
  if (command === "connect") {
    if (!v.provider) deny("INVALID_ARGUMENTS");
    if (v["forget-key"]) {
      process.stdout.write(`${JSON.stringify({ provider: v.provider, keyRemoved: forgetApiKey(v.provider) })}\n`);
      return;
    }
    let stored = null;
    if (v["key-stdin"]) stored = storeApiKey(v.provider, await readStdin());
    const config = saveModelConfig({ provider: v.provider, model: v.model, lang }, ROOT);
    const spec = PROVIDERS[config.provider];
    process.stdout.write(`${JSON.stringify({ provider: config.provider, model: config.model ?? spec.defaultModel, keyStored: stored ? stored.file : null, next: spec.kind === "cli" ? `Make sure you are logged in: ${spec.login}` : spec.env ? `Key from ${spec.env} or the credentials file. Test: node tools/cda.mjs ask --question "ping" --send-question` : "Start your trusted local model server. Configure its port in the setup panel.", network: false })}\n`);
    return;
  }
  if (command === "chat") {
    const provider = resolveProvider(v.provider, { rootDir: ROOT });
    await chatTerminal({ provider, model: v.model ?? (loadModelConfig(ROOT).provider === provider ? loadModelConfig(ROOT).model : null), lang, store });
    return;
  }
  const provider = command === "explain" && v["dry-run"] ? v.provider ?? loadModelConfig(ROOT).provider ?? "none" : resolveProvider(v.provider, { rootDir: ROOT });
  const model = v.model ?? (loadModelConfig(ROOT).provider === provider ? loadModelConfig(ROOT).model : null);
  if (command === "ask") {
    if (!v.question || v.question.length > 4000) deny("INVALID_ARGUMENTS");
    if (v["send-question"] !== true) deny("CONSENT_REQUIRED");
    const res = await callModel({ provider, model, system: systemPrompt(lang), messages: [{ role: "user", content: v.question }], consent: true });
    process.stdout.write(`${sanitizeModelMarkdown(res.text)}\n\n— ${res.provider} · ${res.model} · model judgment\n`);
    return;
  }
  // explain
  if (!v.from?.length || v.from.length > 20) deny("INVALID_ARGUMENTS");
  const selected = v.scope ? store.read("scopes", v.scope) : null;
  if (selected) authorized(selected);
  const brief = buildBrief(v.from.map((n) => [n, store.read("reports", n)]), { rootKey: selected ? sha(selected.root) : undefined });
  if (!brief.coverage.sources) deny("NO_SUPPORTED_REPORTS");
  const prompt = briefPrompt(brief, lang, v.question);
  if (v["dry-run"]) {
    process.stdout.write(`${JSON.stringify({ wouldSendTo: provider, model: model ?? PROVIDERS[provider]?.defaultModel ?? null, systemPrompt: systemPrompt(lang), userMessage: prompt, sent: false }, null, 2)}\n`);
    return;
  }
  if (v["send-summary"] !== true) deny("CONSENT_REQUIRED");
  const res = await callModel({ provider, model, system: systemPrompt(lang), messages: [{ role: "user", content: prompt }], consent: true });
  const name = v.name || `explain-${new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14)}`;
  const output = store.write("reports", name, renderExplanation({ provider: res.provider, model: res.model, text: res.text, brief, sources: v.from, lang, question: v.question }), "md");
  process.stdout.write(`${JSON.stringify({ output, provider: res.provider, model: res.model, findingsSent: brief.included, findingsTotal: brief.total, rawEvidenceSent: false, seconds: Math.round(res.ms / 100) / 10, basis: "model judgment" })}\n`);
}

/** Every CLI command and the only flags it accepts. tools/check-skills.mjs validates the skill docs against this. */
export const COMMANDS = Object.freeze({
  start: ["lang"],
  ui: ["lang", "port"],
  agent: ["host", "mission", "target", "lang"],
  benchmark: ["name", "lang"],
  doctor: ["lang", "json"],
  providers: ["json"],
  connect: ["provider", "model", "key-stdin", "forget-key", "lang"],
  explain: ["from", "scope", "question", "provider", "model", "name", "lang", "send-summary", "dry-run"],
  ask: ["question", "provider", "model", "lang", "send-question"],
  chat: ["provider", "model", "lang"],
  scope: ["root", "allow", "git-staged", "name"],
  approve: ["scope", "root", "yes", "proposal"],
  show: ["scope"],
  onboarding: ["scope"],
  summary: ["scope", "report", "name"],
  review: ["scope", "name"],
  import: ["scope", "input", "name", "format"],
  updates: ["scope", "input", "name"],
  deps: ["scope", "input", "name"],
  inventory: ["name", "yes"],
  posture: ["name", "yes", "online"],
  advisories: ["inventory", "name", "share-package-names"],
  web: ["url", "name", "authorized", "dns"],
  finding: ["name", "priority", "area", "title", "impact", "evidence", "fix", "verify"],
  report: ["name", "from", "title", "lang", "pdf", "scope"],
  dashboard: ["lang", "scope"],
  retest: ["scope", "before", "after", "name"],
  "pr-comment": ["scope", "retest"],
  compare: ["scope", "before", "after", "name"],
  sarif: ["scope", "report", "name"],
  revoke: ["scope"],
});

async function main() {
  const { positionals, values: v } = parseArgs({
    allowPositionals: true,
    options: {
      root: { type: "string" },
      allow: { type: "string", multiple: true },
      name: { type: "string" },
      scope: { type: "string" },
      proposal: { type: "string" },
      report: { type: "string" },
      input: { type: "string" },
      format: { type: "string" },
      before: { type: "string" },
      after: { type: "string" },
      retest: { type: "string" },
      "git-staged": { type: "boolean" },
      yes: { type: "boolean" },
      url: { type: "string" },
      from: { type: "string", multiple: true },
      title: { type: "string" },
      lang: { type: "string" },
      priority: { type: "string" },
      area: { type: "string" },
      impact: { type: "string" },
      evidence: { type: "string" },
      fix: { type: "string" },
      verify: { type: "string" },
      pdf: { type: "boolean" },
      inventory: { type: "string" },
      authorized: { type: "boolean" },
      dns: { type: "boolean" },
      online: { type: "boolean" },
      "share-package-names": { type: "boolean" },
      host: { type: "string" },
      mission: { type: "string" },
      target: { type: "string" },
      port: { type: "string" },
      provider: { type: "string" },
      model: { type: "string" },
      question: { type: "string" },
      "key-stdin": { type: "boolean" },
      "forget-key": { type: "boolean" },
      "send-summary": { type: "boolean" },
      "send-question": { type: "boolean" },
      "dry-run": { type: "boolean" },
      json: { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  if (v.help || !positionals.length) {
    process.stdout.write(help);
    return;
  }
  if (positionals.length !== 1) deny("INVALID_ARGUMENTS");
  const command = positionals[0];
  const permitted = COMMANDS;
  if (
    !permitted[command] ||
    Object.keys(v).some((k) => !permitted[command].includes(k))
  )
    deny("INVALID_ARGUMENTS");
  if (command === "start") {
    if (v.lang && !["en", "pl"].includes(v.lang)) deny("INVALID_ARGUMENTS");
    await welcomeTerminal({ lang: v.lang });
    return;
  }
  if (command === "ui") {
    if (v.lang && !["en", "pl"].includes(v.lang)) deny("INVALID_ARGUMENTS");
    const port = v.port ? Number(v.port) : 3109;
    if (!Number.isInteger(port) || port < 1024 || port > 65535) deny("INVALID_ARGUMENTS");
    const ui = await startMiniUi({ port, lang: v.lang || "pl", openBrowser: true });
    process.stdout.write(
      `\n\x1b[38;2;52;211;153m╭──────────────────────────────────────────────────────────────────────────╮\x1b[0m\n` +
        `\x1b[38;2;52;211;153m│\x1b[0m  🛡️  \x1b[1mCYBER DEFENSE AGENT — LOCAL COMMAND CENTER\x1b[0m            \x1b[38;2;52;211;153m│\x1b[0m\n` +
        `\x1b[38;2;52;211;153m│\x1b[0m  🌐 URL: \x1b[1m\x1b[38;2;56;189;248m${ui.url}setup?lang=${v.lang || "pl"}\x1b[0m                                        \x1b[38;2;52;211;153m│\x1b[0m\n` +
        `\x1b[38;2;52;211;153m│\x1b[0m  🤖 Claude Code CLI & Codex CLI Bridge + Local 1-Click Runner            \x1b[38;2;52;211;153m│\x1b[0m\n` +
        `\x1b[38;2;52;211;153m╰──────────────────────────────────────────────────────────────────────────╯\x1b[0m\n` +
        `Command Center Next: ${ui.url}command-center?lang=${v.lang || "pl"}\n` +
        `Press Ctrl+C to stop the local interface.\n`,
    );
    await new Promise((resolve) => process.once("SIGINT", resolve));
    ui.server.close();
    return;
  }
  if (["doctor", "providers", "connect", "explain", "ask", "chat"].includes(command)) {
    if (v.lang && !["en", "pl"].includes(v.lang)) deny("INVALID_ARGUMENTS");
    await modelCommand(command, v);
    return;
  }
  if (command === "agent") {
    if (v.lang && !["en", "pl"].includes(v.lang)) deny("INVALID_ARGUMENTS");
    if (v.host && !["claude", "codex"].includes(v.host)) deny("INVALID_ARGUMENTS");
    const lang = v.lang || "pl";
    const pl = lang === "pl";
    const agents = detectAgents();
    const bridge = buildAgentBridge({
      host: v.host || "claude",
      mission: v.mission || "demo",
      target: v.target || "",
      lang,
      executablePath: agents[v.host || "claude"].commandPath,
      executableArgs: agents[v.host || "claude"].commandArgs,
    });
    process.stdout.write(
      `\n\x1b[38;2;52;211;153m╭────────────────────────────────────────────────────────────────────────────╮\x1b[0m\n` +
        `\x1b[38;2;52;211;153m│\x1b[0m  🤖 \x1b[1mCYBER DEFENSE AGENT v0.3 — ${pl ? "MOSTEK CLAUDE CODE & CODEX CLI" : "CLAUDE CODE & CODEX CLI BRIDGE"}\x1b[0m             \x1b[38;2;52;211;153m│\x1b[0m\n` +
        `\x1b[38;2;52;211;153m├────────────────────────────────────────────────────────────────────────────┤\x1b[0m\n` +
        `\x1b[38;2;52;211;153m│\x1b[0m  • Claude Code CLI: ${agents.claude.installed ? `\x1b[38;2;52;211;153m✓ (${agents.claude.version})\x1b[0m` : "\x1b[38;2;251;191;36m○ skill ready (.claude/skills/cyber-defense)\x1b[0m"}\n` +
        `\x1b[38;2;52;211;153m│\x1b[0m  • OpenAI Codex CLI: ${agents.codex.installed ? `\x1b[38;2;52;211;153m✓ (${agents.codex.version})\x1b[0m` : "\x1b[38;2;251;191;36m○ skill ready (.agents/skills/cyber-defense)\x1b[0m"}\n` +
        `\x1b[38;2;52;211;153m╰────────────────────────────────────────────────────────────────────────────╯\x1b[0m\n` +
        `\n\x1b[1m1. ${pl ? "Uruchom bezpośrednio z terminala:" : "Run directly from terminal:"}\x1b[0m\n` +
        `   \x1b[38;2;167;243;208m${bridge.cliCommand}\x1b[0m\n\n` +
        `\x1b[1m2. ${pl ? "Lub wklej w otwartej sesji agenta:" : "Or paste inside an active agent session:"}\x1b[0m\n` +
        `   \x1b[38;2;248;250;252m${bridge.prompt}\x1b[0m\n\n`,
    );
    return;
  }
  if (command === "scope") {
    const allowed = [
      ...(v.allow ?? []),
      ...(v["git-staged"] ? gitStagedFiles(v.root) : []),
    ];
    const scope = propose(v.root, allowed);
    store.write("scopes", v.name, scope);
    // The digest is what the user approves: `approve` must repeat it, so a changed proposal
    // can never inherit an earlier yes.
    process.stdout.write(
      `${JSON.stringify({ ...scope, proposal: scopeDigest(scope) }, null, 2)}\nAwaiting explicit approval. No file content read.\n` +
        `Approve this exact list with: node tools/cda.mjs approve --scope ${v.name} --root <same-directory> --proposal ${scopeDigest(scope)} --yes\n`,
    );
    return;
  }
  if (command === "finding") {
    let existing = null;
    try { existing = store.read("reports", v.name); } catch (error) { if (error.code !== "ENOENT") throw error; }
    const report = expertFinding(existing, v);
    const output = store.write("reports", v.name, report);
    process.stdout.write(`${JSON.stringify({ output, findings: report.findings.length, basis: "expert review - model judgment" })}\n`);
    return;
  }
  if (command === "report") {
    if (!v.from?.length || v.from.length > 20 || (v.lang && !["en", "pl"].includes(v.lang))) deny("INVALID_ARGUMENTS");
    const selected = v.scope ? store.read("scopes", v.scope) : null;
    if (selected) authorized(selected);
    if (selected) dashboardScope = sha(selected.root);
    const data = collect(v.from.map((name) => [name, store.read("reports", name)]), { rootKey: selected ? sha(selected.root) : undefined });
    if (!data.sources.length) deny("NO_SUPPORTED_REPORTS");
    const html = store.write("reports", v.name, renderVisual(data, { title: v.title?.slice(0, 120), lang: v.lang ?? "en" }), "html");
    const pdfPath = store.file("reports", v.name, "pdf", true);
    // Starting a browser process is its own consent step: never implied by asking for a report.
    const printed = v.pdf === true ? printPdf(path.join(ROOT, html), pdfPath) : { pdf: false, reason: "PDF_NOT_REQUESTED" };
    process.stdout.write(`${JSON.stringify({ html, pdf: printed.pdf ? path.relative(ROOT, pdfPath).replaceAll("\\", "/") : null, pdfNote: printed.pdf ? null : printed.reason === "PDF_NOT_REQUESTED" ? "HTML only. Re-run with --pdf after the user agrees to start a local browser, or open the HTML and use Print > Save as PDF" : `${printed.reason}: open the HTML in a browser and use Print > Save as PDF`, verdict: data.verdict, counts: data.counts, sources: data.sources.length })}\n`);
    return;
  }
  if (command === "dashboard") {
    if (v.lang && !["en", "pl"].includes(v.lang)) deny("INVALID_ARGUMENTS");
    const selected = v.scope ? store.read("scopes", v.scope) : null;
    if (selected) authorized(selected);
    process.stdout.write(`${JSON.stringify({ output: refreshDashboard(v.lang, selected ? sha(selected.root) : undefined) })}\n`);
    return;
  }
  if (command === "benchmark") {
    if (v.lang && !["en", "pl"].includes(v.lang)) deny("INVALID_ARGUMENTS");
    const name = v.name || "detection-benchmark";
    const report = runDetectionBenchmark();
    store.write("reports", name, report);
    const output = store.write("reports", name, renderBenchmarkMarkdown(report, v.lang || "pl"), "md");
    process.stdout.write(
      `${JSON.stringify({
        output,
        samplesTotal: report.samplesTotal,
        truePositives: report.truePositives,
        falsePositives: report.falsePositives,
        missedFindings: report.missedFindings,
        precision: report.precision,
        recall: report.recall,
        f1: report.f1,
        evidenceCompleteness: report.evidenceCompleteness,
      })}\n`,
    );
    return;
  }
  if (command === "inventory") {
    const report = await runModule("inventory", { consent: v.yes }, { rootDir: ROOT });
    store.write("reports", v.name, report);
    const output = store.write("reports", v.name, renderInventory(report), "md");
    process.stdout.write(
      `${JSON.stringify({
        output,
        packages: report.total,
        sources: report.sources,
        automaticallyCheckable: report.packages.filter((p) => p.ecosystem).length,
        vendorCatalogVerified: report.verification?.verifiedVendorCatalog ?? 0,
        verifiedTotal: report.verification?.verifiedTotal ?? report.packages.filter((p) => p.ecosystem).length,
        needsManualCheck: report.verification?.needsManualCheck ?? 0,
        networkReachablePorts: report.listeners.ports.filter((p) => p.exposure === "network-reachable").map((p) => p.port),
        network: false,
      })}\n`,
    );
    return;
  }
  if (command === "advisories") {
    const report = await runModule("advisories", { inventory: store.read("reports", v.inventory), consent: v["share-package-names"] }, { rootDir: ROOT });
    store.write("reports", v.name, report);
    const output = store.write("reports", v.name, renderAdvisories(report), "md");
    process.stdout.write(
      `${JSON.stringify({
        output,
        checked: report.checked,
        vendorCatalogChecked: report.vendorCatalogChecked ?? 0,
        verifiedTotal: report.verifiedTotal ?? report.checked,
        affectedPackages: report.affectedPackages,
        counts: report.counts,
        notChecked: report.manualLookup.total,
        incomplete: report.incomplete,
        kev: report.sources.kev,
      })}\n`,
    );
    return;
  }
  if (command === "web") {
    const report = await runModule("web", { url: v.url, consent: v.authorized, dns: v.dns === true }, { rootDir: ROOT });
    store.write("reports", v.name, report);
    const output = store.write("reports", v.name, renderWeb(report), "md");
    process.stdout.write(
      `${JSON.stringify({ output, score: report.score.score, grade: report.score.grade, counts: report.counts, findings: report.findings.map((f) => f.id), requests: report.policy.requests, dns: report.policy.dnsLookups })}\n`,
    );
    return;
  }
  if (command === "posture") {
    const report = await runModule("posture", { consent: v.yes, online: v.online === true }, { rootDir: ROOT });
    store.write("reports", v.name, report);
    const output = store.write("reports", v.name, renderPosture(report), "md");
    process.stdout.write(
      `${JSON.stringify({ output, score: report.score.score, grade: report.score.grade, os: report.support.name, osSupport: report.support.status, counts: report.counts, findings: report.findings.map((f) => f.id), pendingUpdates: report.pending.total, securityUpdates: report.pending.security, vendorUpdateServiceContacted: report.policy.vendorUpdateServiceContacted })}\n`,
    );
    return;
  }
  const scope = store.read("scopes", v.scope);
  if (command === "approve") {
    // Approval is pinned to the digest the user was shown; there is no unpinned approval path.
    if (typeof v.proposal !== "string" || !v.proposal) deny("PROPOSAL_REQUIRED");
    if (v.proposal !== scopeDigest(scope)) deny("SCOPE_PROPOSAL_CHANGED");
    store.write("scopes", v.scope, approve(scope, v.root, v.yes));
    process.stdout.write(
      "Read scope approved. Target execution is unavailable; these files are never sent anywhere by the CLI.\n",
    );
    return;
  }
  if (command === "revoke") {
    store.write("scopes", v.scope, {
      ...scope,
      approved: false,
      approval: null,
    });
    process.stdout.write("Scope revoked.\n");
    return;
  }
  authorized(scope);
  dashboardScope = sha(scope.root);
  if (command === "compare") {
    const before = store.read("reports", v.before);
    const after = store.read("reports", v.after);
    validateReport(before, scope);
    validateReport(after, scope);
    const report = compareReports(before, after);
    store.write("reports", v.name, report);
    const output = store.write("reports", v.name, renderComparison(report), "md");
    process.stdout.write(`${JSON.stringify({ output, added: report.added.length, existing: report.existing.length, noLongerObserved: report.noLongerObserved.length, incomplete: report.incomplete })}\n`);
    return;
  }
  if (command === "sarif") {
    const report = store.read("reports", v.report);
    validateReport(report, scope);
    const output = store.write("reports", v.name, toSarif(report), "sarif");
    process.stdout.write(`${JSON.stringify({ output, findings: report.findings.length })}\n`);
    return;
  }
  if (command === "updates") {
    const plan = await runModule("updates", { scope, input: v.input }, { rootDir: ROOT });
    store.write("reports", v.name, plan);
    const output = store.write("reports", v.name, renderUpdatePlan(plan), "md");
    process.stdout.write(
      `${JSON.stringify({ output, packages: plan.total, updatesReported: plan.updatesReported, stale: plan.stale, network: false, installation: false })}\n`,
    );
    return;
  }
  if (command === "deps") {
    const report = await runModule("deps", { scope, input: v.input }, { rootDir: ROOT });
    store.write("reports", v.name, report);
    const output = store.write("reports", v.name, renderInventory(report), "md");
    process.stdout.write(`${JSON.stringify({ output, packages: report.total, ecosystem: report.packages[0]?.ecosystem ?? null, network: false })}\n`);
    return;
  }
  if (command === "onboarding") {
    process.stdout.write(`${JSON.stringify(onboarding(scope), null, 2)}\n`);
    return;
  }
  if (command === "summary") {
    const summary = modelSummary(scope, store.read("reports", v.report));
    const output = store.write("reports", v.name, summary);
    process.stdout.write(
      `${JSON.stringify({ output, included: summary.included, omitted: summary.omitted, providerCalled: false })}\n`,
    );
    return;
  }
  if (command === "show") {
    process.stdout.write(
      `${JSON.stringify({ root: scope.root, files: scope.files, expiresAt: scope.expiresAt, mode: scope.mode }, null, 2)}\n`,
    );
    return;
  }
  if (command === "pr-comment") {
    process.stdout.write(
      renderPrComment(scope, store.read("reports", v.retest)),
    );
    return;
  }
  const context = command === "retest"
    ? { scope, before: store.read("reports", v.before), after: store.read("reports", v.after) }
    : { scope, input: v.input, format: v.format };
  const report = await runModule(command, context, { rootDir: ROOT });
  store.write("reports", v.name, report);
  const output = store.write("reports", v.name, render(report), "md");
  // Deliberately output only a summary. Never stream imported evidence to a model.
  process.stdout.write(
    `${JSON.stringify({ output, findings: report.findings?.length, results: report.results?.map((r) => ({ ruleId: r.ruleId, status: r.status })) })}\n`,
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    await main();
    try {
      if (
        process.argv[2] &&
        ![
          "start",
          "ui",
          "agent",
          "dashboard",
          "scope",
          "approve",
          "show",
          "revoke",
          "onboarding",
          "pr-comment",
          "doctor",
          "providers",
          "connect",
          "explain",
          "ask",
          "chat",
        ].includes(process.argv[2]) &&
        !process.exitCode
      ) {
        refreshDashboard();
        if (dashboardScope)
          for (const lang of ["en", "pl"])
            refreshDashboard(lang, dashboardScope);
      }
    } catch {
      /* derived view only */
    }
  } catch (error) {
    const code =
      error instanceof PolicyError || error instanceof ProviderError
        ? error.code
        : error.message === "INTERACTIVE_TERMINAL_REQUIRED"
          ? "INTERACTIVE_TERMINAL_REQUIRED"
          : error.code === "ENOENT"
            ? "FILE_NOT_FOUND"
            : "INVALID_INPUT_OR_IO";
    const hint = error instanceof ProviderError && error.detail ? ` (${error.detail})` : "";
    process.stderr.write(
      `CDA: ${code}${hint}. Operation stopped; do not expand scope automatically.\n`,
    );
    process.exitCode = 1;
  }
}
