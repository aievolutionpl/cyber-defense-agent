/**
 * Read-only Command Center projection. Report snapshots are not live devices.
 * No network, target reads, model calls or writes. Existing StateStore is the boundary.
 */
import { readStoredReports } from "./panel-api.mjs";
import { collect } from "./visual.mjs";
import { StateStore } from "./scope.mjs";
import { redact } from "./redact.mjs";

const cvePattern = /^CVE-\d{4}-\d{4,12}$/i;
const date = (s) => typeof s === "string" && Number.isFinite(Date.parse(s)) ? new Date(Date.parse(s)).toISOString() : null;
const known = new Map([
  ["cda.report.v1", "code"], ["cda.retest.v1", "retest"],
  ["cda.inventory.v1", "inventory"], ["cda.web.v1", "website"],
  ["cda.posture.v1", "host"], ["cda.advisories.v1", "advisory"],
  ["cda.update-plan.v1", "patch"], ["cda.expert.v1", "expert"]
]);

export function isDemo(name, report) {
  return report.demo === true || /^(?:demo(?:-|$)|run-demo-)/.test(name);
}

// Count observations independently in each snapshot. Never close a finding by
// combining unrelated reports, retests or demonstration data.
export function summarizeSnapshot(name, report) {
  if (!known.has(report?.format)) throw new Error("NO_SUPPORTED_REPORTS");
  for (const key of ["findings", "results", "added", "packages", "checks"]) {
    if (report[key] != null && (!Array.isArray(report[key]) || report[key].length > 10000)) {
      throw new Error("INVALID_SNAPSHOT");
    }
  }
  const data = collect([[name, report]]);
  if (!data.sources.length) throw new Error("NO_SUPPORTED_REPORTS");
  return data;
}

// A retest only describes the recorded scope and time. Preserve the evidence
// rules in collect(), including missing dates or identities as insufficient data.
export function retestCounts(data) {
  const counts = { confirmed_fixed: 0, still_present: 0, insufficient_data: 0 };
  for (const item of data.verified) {
    const status = typeof item.status === "string" && Object.hasOwn(counts, item.status) ? item.status : "insufficient_data";
    counts[status]++;
  }
  return counts;
}

/** On-demand local detail, kept separate from the outbound summary. */
export function snapshotDetail(rootDir, name) {
  const report = new StateStore(rootDir).read("reports", name);
  const data = summarizeSnapshot(name, report);
  const clean = (text, max) => redact(text ?? "", max).replace(/[\u202a-\u202e\u2066-\u2069]/g, "");
  return {
    counts: data.counts,
    incomplete: report.incomplete === true || data.incomplete.length > 0,
    demo: isDemo(name, report),
    kind: known.get(report.format),
    observed: date(report.updatedAt ?? report.createdAt ?? report.observedAt),
    retest: report.format === "cda.retest.v1" ? retestCounts(data) : null,
    total: data.total,
    findings: data.findings.slice(0, 12).map(f => ({
      priority: f.priority, title: clean(f.title, 220), fix: clean(f.fix, 500), verify: clean(f.verify, 300),
    })),
  };
}

export function projectCommandCenter(stored, now = Date.now(), { includeDemo = false } = {}) {
  const snapshots = [], radar = [], patches = [];
  const seen = new Map();
  let truncated = false;
  let demoExcluded = 0;
  for (const [name, report] of stored.slice(0,200)) {
    if (!report || !known.has(report.format) || !/^[A-Za-z0-9_-]{1,64}$/.test(name)) continue;
    // New demos have explicit provenance; legacy standard demo names are conservative hints.
    const demo = isDemo(name, report);
    if (demo && !includeDemo) { demoExcluded++; continue; }
    const provenance = demo ? "demo" : "unclassified";
    const kind = known.get(report.format);
    const observed = date(report.updatedAt ?? report.createdAt ?? report.observedAt);
    const stale = !observed || Date.parse(observed) > now + 300000 || now - Date.parse(observed) > 7 * 86400000;
    // Existing reports can be synthetic or historical; do not infer device identities or coverage.
    const snapshot = { name, kind, observed, stale, provenance, incomplete: report.incomplete === true, counts: null };
    try {
      const data = summarizeSnapshot(name, report);
      snapshot.counts = data.counts;
      snapshot.incomplete ||= data.incomplete.length > 0;
    } catch {
      // Keep valid metadata visible, but never treat an unreadable result as a zero.
      snapshot.incomplete = true;
    }
    snapshots.push(snapshot);
    if (kind === "advisory" && Array.isArray(report.findings)) {
      if (report.findings.length > 2000) truncated = true;
      for (const finding of report.findings.slice(0,2000)) {
        if (!finding || typeof finding !== "object" || finding.ecosystem === "Windows:VendorCatalog") continue;
        const ids = [finding.id, ...(Array.isArray(finding.aliases) ? finding.aliases.slice(0,20) : [])].filter(id => typeof id === "string" && cvePattern.test(id));
        for (const raw of ids) {
          const id = raw.toUpperCase();
          const key = name + ":" + id;
          const priority = ["P0","P1","P2","P3"].includes(finding.priority) ? finding.priority : null;
          const knownExploited = finding.knownExploited === true ? true : finding.knownExploited === false ? false : null;
          const previous = seen.get(key);
          if (previous) {
            if (knownExploited === true || previous.knownExploited === true) previous.knownExploited = true;
            else if (knownExploited === null || previous.knownExploited === null) previous.knownExploited = null;
            if (priority && (!previous.priority || priority < previous.priority)) previous.priority = priority;
            continue;
          }
          if (radar.length >= 10000) { truncated = true; continue; }
          const item = { id, source: name, observed, stale, provenance, knownExploited, priority };
          seen.set(key, item);
          radar.push(item);
        }
      }
    }
    if (kind === "patch" && Array.isArray(report.packages)) {
      const count = report.packages.filter(p => p?.status === "update_reported").length;
      patches.push({ source:name, provenance, observed, stale: stale || report.stale === true, count, basis:"operator_inventory" });
    }
    if (kind === "host" && Number.isSafeInteger(report.pending?.total) && report.pending.total >= 0) {
      patches.push({ source:name, provenance, observed, stale, count:report.pending.total, basis:"host_posture" });
    }
  }
  radar.sort((a,b) => Number(b.knownExploited === true) - Number(a.knownExploited === true) || (a.priority ?? "P9").localeCompare(b.priority ?? "P9") || a.id.localeCompare(b.id));
  return { mode:"stored_reports", live:false, limit:200, demoExcluded, includeDemo, snapshots, radar:radar.slice(0,300), radarTotal:radar.length, radarTruncated:truncated || radar.length > 300, patches, generatedAt:new Date(now).toISOString() };
}
export function commandCenterData(rootDir, options = {}) {
  return projectCommandCenter(readStoredReports(rootDir,200), Date.now(), options);
}
