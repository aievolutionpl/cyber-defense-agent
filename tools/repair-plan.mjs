import { compareReports } from "./comparison.mjs";
/** Manual workflow only. Nothing here changes findings, retests or model input. */
import { StateStore, sha } from "./scope.mjs";
import { isDemo, summarizeSnapshot } from "./command-center.mjs";
import { redact } from "./redact.mjs";

const stages = ["todo", "working", "ready"];
const clean = (text, max) => redact(text ?? "", max).replace(/[\u202a-\u202e\u2066-\u2069]/g, "");

function readStages(store, key, size) {
  let state;
  try {
    state = store.read("plans", key);
  } catch (error) {
    if (error.code === "ENOENT") return Array(size).fill("todo");
    throw error;
  }
  if (state?.format !== "cda.plan.v1" || !Array.isArray(state.stages) ||
      state.stages.length !== size || !state.stages.every(stage => stages.includes(stage))) {
    throw new Error("INVALID_PLAN");
  }
  return state.stages;
}

export function repairPlan(rootDir, payload) {
  const { name, action, includeDemo, index, stage, revision } = payload;
  if (!["read", "update", "resume"].includes(action) || typeof includeDemo !== "boolean" ||
      typeof name !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(name)) throw new Error("INVALID_PAYLOAD");
  const store = new StateStore(rootDir);
  const report = store.read("reports", name);
  const demo = isDemo(name, report);
  if (demo && !includeDemo) throw new Error("INVALID_PAYLOAD");
  const data = summarizeSnapshot(name, report);
  const tasks = data.findings.filter(f => f.priority !== "IDEA");
  // Bind positions to this specific source and ordered projection, including hidden evidence.
  const key = sha(JSON.stringify(["cda.plan.v1", name, report, tasks]));
  const progress = readStages(store, key, tasks.length);
  const version = () => sha(JSON.stringify([key, progress]));
  if (action === "resume") {
    const { before } = payload;
    if (revision !== version()) throw new Error("PLAN_CHANGED");
    if (typeof before !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(before) || before === name) throw new Error("INVALID_PAYLOAD");
    const previous = store.read("reports", before);
    const time = r => Date.parse(r.updatedAt ?? r.createdAt ?? r.observedAt);
    if (demo !== isDemo(before, previous) || !(time(previous) < time(report) && time(report) <= Date.now() + 300000) ||
        previous.source !== "local-review" || report.source !== "local-review" ||
        compareReports(previous, report).incomplete) throw new Error("INCOMPATIBLE_REPORT");
    const oldTasks = summarizeSnapshot(before, previous).findings.filter(f => f.priority !== "IDEA");
    const oldKey = sha(JSON.stringify(["cda.plan.v1", before, previous, oldTasks]));
    const oldStages = readStages(store, oldKey, oldTasks.length);
    // Never use a display title as identity. Reject ambiguous locations and changed evidence.
    function identities(snapshot) {
      const map = new Map();
      for (const f of snapshot.findings) {
        const loc = snapshot.scope.rootKey + ":" + f.ruleId + ":" + f.path + ":" +
          (snapshot.scanner ? f.fingerprint ?? f.line : f.line);
        map.set(loc, map.has(loc) ? null : sha(JSON.stringify([f.ruleId,f.path,f.line,f.fingerprint,f.evidence,f.priority,f.severity])));
      }
      return map;
    }
    const a = identities(previous), b = identities(report);
    const active = new Set(oldTasks.filter((f,i) => oldStages[i] !== "todo" && a.get(f.loc)).map(f => a.get(f.loc)));
    let resumed = 0;
    tasks.forEach((f,i) => {
      if (progress[i] === "todo" && active.has(b.get(f.loc))) {
        progress[i] = "working";
        resumed++;
      }
    });
    if (resumed) store.write("plans", key, { format:"cda.plan.v1", stages:progress });
    return { resumed, revision:version() };
  }
  if (action === "update") {
    if (!Number.isSafeInteger(index) || index < 0 || !stages.includes(stage) || typeof revision !== "string") {
      throw new Error("INVALID_PAYLOAD");
    }
    // Reads and atomic replacement are synchronous within the UI server.
    if (revision !== version()) throw new Error("PLAN_CHANGED");
    if (index >= tasks.length) throw new Error("INVALID_PAYLOAD");
    progress[index] = stage;
    store.write("plans", key, { format: "cda.plan.v1", stages: progress });
    return { revision: version() };
  }
  return {
    revision: version(), demo, total: data.total - data.counts.IDEA,
    incomplete: report.incomplete === true || data.incomplete.length > 0,
    expert: report.format === "cda.expert.v1",
    tasks: tasks.map((f, index) => ({
      index, stage: progress[index], priority: f.priority, area: f.area,
      title: clean(f.title, 220), impact: clean(f.impact, 400),
      fix: clean(f.fix, 500), verify: clean(f.verify, 300),
    })),
  };
}
