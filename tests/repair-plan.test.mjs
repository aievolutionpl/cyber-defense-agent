import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { StateStore } from "../tools/scope.mjs";
import { repairPlan } from "../tools/repair-plan.mjs";
import { startMiniUi } from "../tools/ui.mjs";
import { localizeFinding } from "../tools/workspace-panel/report-copy.js";

const report = {
  format: "cda.expert.v1", demo: true,
  findings: [
    { priority:"P2", title:"Private title", evidence:"private-evidence", area:"website" },
    { priority:"IDEA", title:"Suggestion" },
    { priority:"P0", title:"First", fix:"token=private-value", verify:"Check again", area:"code" },
  ],
};
const read = { action:"read", name:"sample", includeDemo:true };
const move = (revision, stage = "working") => ({...read, action:"update", index:0, stage, revision});

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"cda-plan-"));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  const store = new StateStore(root);
  store.write("reports","sample",report);
  return { root, store, plan: payload => repairPlan(root,payload) };
}

test("plans order tasks by priority, exclude ideas, redact fields and persist only manual stages", t => {
  const { store, plan } = fixture(t);
  const initial = plan(read);
  assert.equal(initial.total,2);
  assert.equal(initial.demo,true);
  assert.equal(initial.expert,true);
  assert.deepEqual(initial.tasks.map(t => t.priority),["P0","P2"]);
  assert.equal(initial.tasks[0].verify,"Check again");
  assert.doesNotMatch(JSON.stringify(initial),/private-value|private-evidence|Suggestion/);
  assert.deepEqual(store.list("plans"),[]);
  const working = plan(move(initial.revision));
  assert.equal(plan(read).tasks[0].stage,"working");
  plan(move(working.revision,"ready"));
  const files = store.list("plans");
  assert.equal(files.length,1);
  assert.match(files[0],/^[a-f0-9]{64}$/);
  assert.deepEqual(store.read("plans",files[0]),{format:"cda.plan.v1",stages:["ready","todo"]});
  assert.deepEqual(store.read("reports","sample"),report);
  assert.equal(plan(read).total,2);
});

test("stale tabs, renamed copies and replaced evidence cannot reassign tasks", t => {
  const { store, plan } = fixture(t);
  const old = plan(read);
  const latest = plan(move(old.revision));
  assert.throws(() => plan(move(old.revision,"ready")),/PLAN_CHANGED/);
  store.write("reports","copy",report);
  assert.equal(plan({...read,name:"copy"}).tasks[0].stage,"todo");
  const changed = structuredClone(report);
  changed.findings[0].evidence = "revised";
  store.write("reports","sample",changed);
  assert.throws(() => plan(move(latest.revision,"ready")),/PLAN_CHANGED/);
  assert.equal(plan(read).tasks[0].stage,"todo");
  assert.equal(store.list("plans").length,1);
});

test("plans fail closed on invalid stages, hidden demos, names, invalid indices and corrupt state", t => {
  const { store, plan } = fixture(t);
  const update = move(plan(read).revision);
  for (const extra of [{stage:"confirmed_fixed"},{stage:"__proto__"},{index:2},{index:-1},{index:"1"},
    {includeDemo:false},{includeDemo:"true"},{name:"../sample"},{action:"write"}]) {
    assert.throws(() => plan({...update,...extra}),/INVALID_PAYLOAD/);
  }
  assert.deepEqual(store.list("plans"),[]);
  plan(update);
  const [file] = store.list("plans");
  store.write("plans",file,{format:"cda.plan.v1",stages:["todo","fixed"]});
  assert.throws(() => plan(read),/INVALID_PLAN/);
  fs.linkSync(store.file("plans",file),path.join(store.repoRoot,"linked.json"));
  assert.throws(() => plan(read),/STATE_LINK_BLOCKED/);
});

test("bounded plan reports the actual total even when the last task is outside the panel",t => {
  const { store, plan } = fixture(t);
  store.write("reports","sample",{ ...report, incomplete:true,
    findings:Array.from({length:401},(_,i) => ({priority:"P1",title:"item "+i})) });
  const result = plan(read);
  assert.equal(result.tasks.length,400);
  assert.equal(result.total,401);
  assert.equal(result.incomplete,true);
  assert.throws(() => plan({...move(result.revision),index:400}),/INVALID_PAYLOAD/);
});

test("the dashboard localises built-in rule text and preserves unknown data and originals", () => {
  const pack = JSON.parse(fs.readFileSync(new URL("../tools/rules/core.json",import.meta.url),"utf8"));
  for (const rule of pack.rules.filter(rule => rule.kind === "line-regex")) {
    const translated = localizeFinding(rule,"pl");
    assert.notEqual(translated.title,rule.title);
    assert.notEqual(translated.fix,rule.fix);
    assert.equal(localizeFinding(rule,"en"),rule);
  }
  const item = {title:"constructor",fix:"<em>operator</em>",verify:"Powtórz"};
  assert.deepEqual(localizeFinding(item,"pl"),item);
});

test("plan read and update require a local session and origin checks",async t => {
  const { root, store, plan } = fixture(t);
  const ui = await startMiniUi({ rootDir:root,port:0,openBrowser:false });
  try {
    const post = (body,headers) => fetch(new URL("api/command-center/plan",ui.url),{
      method:"POST", headers:{"content-type":"application/json",...headers}, body:JSON.stringify(body),
    });
    const auth = { "x-cda-token":ui.token };
    const update = move(plan(read).revision);
    for (const payload of [read,update]) {
      assert.equal((await post(payload,{})).status,403);
      assert.equal((await post(payload,{...auth,origin:"https://site.invalid"})).status,403);
    }
    assert.deepEqual(store.list("plans"),[]);
    assert.equal((await post(update,auth)).status,200);
    assert.equal((await (await post(read,auth)).json()).tasks[0].stage,"working");
    for (const ext of ["js","css"]) {
      const asset = await fetch(new URL("assets/repair-plan."+ext,ui.url));
      assert.equal(asset.status,200);
      assert.match(await asset.text(),/planItems/);
    }
  } finally { await new Promise(resolve => ui.server.close(resolve)); }
});

test("resume requires a comparable local snapshot and preserves manual progress", t => {
  const { plan, store } = fixture(t);
  const local = {
    format:"cda.report.v1", source:"local-review", createdAt:"2025-01-01T00:00:00Z",
    scope:{rootKey:"a".repeat(64),files:["a.js"]},
    findings:[{ruleId:"R",path:"a.js",line:1,severity:"high",priority:"P1",evidence:"sample"}],
    checks:[{ruleId:"R",path:"a.js",result:"finding",digest:"b".repeat(64)}],
  };
  store.write("reports","older",local);
  const old = {...read,name:"older"};
  plan({...move(plan(old).revision,"ready"),name:"older"});
  function resume(extra = {}) {
    store.write("reports","sample",{...local,createdAt:"2025-01-02T00:00:00Z",...extra});
    return plan({...read,action:"resume",before:"older",revision:plan(read).revision});
  }
  assert.equal(resume().resumed,1);
  assert.equal(plan(read).tasks[0].stage,"working");
  plan(move(plan(read).revision,"ready"));
  assert.equal(resume().resumed,0);
  assert.equal(plan(read).tasks[0].stage,"ready");
  assert.equal(resume({findings:[{...local.findings[0],evidence:"changed"}]}).resumed,0);
  assert.throws(() => resume({demo:true}),/INCOMPATIBLE_REPORT/);
  assert.throws(() => resume({checks:[]}),/INCOMPATIBLE_REPORT/);
  assert.throws(() => resume({scope:{...local.scope,rootKey:"c".repeat(64)}}),/INCOMPATIBLE_REPORT/);
  assert.throws(() => resume({createdAt:local.createdAt}),/INCOMPATIBLE_REPORT/);
  assert.throws(() => plan({...read,action:"resume",before:"older",revision:"stale"}),/PLAN_CHANGED/);
});
