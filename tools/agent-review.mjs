/** One-shot, previewed advice. No agent session history, project IDs or raw evidence. */
import { StateStore, deny, sha } from "./scope.mjs";
import { isDemo, retestCounts, summarizeSnapshot } from "./command-center.mjs";
import { briefFromData } from "./workbench.mjs";
import { PROVIDERS, callModel, loadModelConfig, sanitizeModelMarkdown, systemPrompt, validateProvider } from "./providers.mjs";

const tasks = {
  priorities: [
    "Uporządkuj ustalenia według pilności. Wyjaśnij ryzyko i wskaż, czego jeszcze nie wiemy.",
    "Prioritize the observations. Explain the risk and identify missing information.",
  ],
  repair: [
    "Zaproponuj plan naprawy, warunki wstępne i sposób wycofania zmiany. Oddziel fakty od założeń.",
    "Propose a remediation plan, prerequisites and rollback. Separate facts from assumptions.",
  ],
  retest: [
    "Przygotuj listę kontrolną do retestu. Wyjaśnij, jakie dowody pozwolą potwierdzić naprawę.",
    "Draft a retest checklist. Explain the evidence needed to confirm a fix.",
  ],
};

export function agentPreview({ name, task, provider, lang }, rootDir) {
  if (typeof task !== "string" || !Object.hasOwn(tasks, task) || !["en", "pl"].includes(lang)) deny("INVALID_REVIEW");
  const spec = PROVIDERS[validateProvider(provider)];
  const config = loadModelConfig(rootDir);
  const model = (config.provider === provider && config.model) || spec.defaultModel;
  const port = spec.local ? config.localPorts?.[provider] ?? spec.defaultPort : undefined;
  const destination = spec.local ? "127.0.0.1:" + port : spec.bin ?? new URL(spec.url).hostname;
  const report = new StateStore(rootDir).read("reports", name);
  const data = summarizeSnapshot(name, report);
  const { digest: _digest, ...brief } = briefFromData(data);
  const demo = isDemo(name, report);
  if (report.format === "cda.expert.v1") {
    for (const finding of brief.findings) finding.basis = "model judgment";
  }
  const coverageIncomplete = brief.coverageIncomplete || report.incomplete === true;
  const facts = { ...brief, coverageIncomplete,
    verdict: coverageIncomplete && brief.verdict === "clear" ? "incomplete" : brief.verdict,
    sourceType: report.format, provenance: demo ? "demo" : "unclassified" };
  if (report.format === "cda.retest.v1") facts.savedRetest = retestCounts(data);
  const prompt = [tasks[task][lang === "en" ? 1 : 0], "<cda-data>", JSON.stringify(facts, null, 2), "</cda-data>"].join("\n");
  const preview = { provider, destination, model, port, system: systemPrompt(lang), prompt };
  // Bind even a same-count replacement and an identical brief from a different
  // report. The local binding itself never enters the model's context.
  return { ...preview, digest: sha(JSON.stringify([name, report, preview])) };
}

export async function requestAgentReview(payload, { rootDir, call = callModel }) {
  if (payload.consent !== true) deny("CONSENT_REQUIRED");
  const { provider, port, model, system, prompt, digest } = agentPreview(payload, rootDir);
  if (payload.digest !== digest) deny("PREVIEW_CHANGED");
  const result = await call({
    provider, model, expectedPort: port, system, messages: [{ role: "user", content: prompt }],
    rootDir, consent: true,
  });
  return { provider, model: result.model, basis: "model judgment", text: sanitizeModelMarkdown(result.text) };
}
