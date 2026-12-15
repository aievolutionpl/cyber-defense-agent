import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { StateStore, sha } from "../tools/scope.mjs";
import { compareHistory, projectCommandCenter, snapshotDetail } from "../tools/command-center.mjs";
import { startMiniUi } from "../tools/ui.mjs";

const now = Date.parse("2026-12-14T12:00:00Z");
const date = days => new Date(now - days * 86400000).toISOString();
const pair = {before:"earlier",after:"later"};
const finding = (line, severity = "high") => ({
  line, path:"private.js", ruleId:"RULE-"+line, title:"Local item "+line,
  priority:severity === "high" ? "P1" : "P2", severity, evidence:"PRIVATE EVIDENCE",
});

function setup(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),"cda-history-")));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const store = new StateStore(root);
  const save = (name,r) => store.write("reports",name,r);
  const earlier = {
    format:"cda.report.v1", source:"local-review", createdAt:date(5),
    scope:{rootKey:"a".repeat(64),files:["private.js"]},
    checks:[{path:"private.js",ruleId:"RULE-1",digest:"c".repeat(64),result:"finding"}],
    findings:[finding(1),finding(2,"medium")],
  };
  const later = {...earlier,createdAt:date(3),findings:[finding(2,"medium"),finding(3)],
    checks:[{...earlier.checks[0],result:"clear"}]};
  const retest = {
    format:"cda.retest.v1",scope:{rootKey:earlier.scope.rootKey},createdAt:date(2),
    baselineDigest:sha(JSON.stringify(earlier)),currentDigest:sha(JSON.stringify(later)),
    results:[{...finding(1),status:"confirmed_fixed"}],
  };
  save("earlier",earlier);
  save("later",later);
  return {root,store,save,earlier,later,retest};
}

test("timeline groups only validated local reviews without returning scope identifiers",t=>{
  const {earlier,later} = setup(t);
  const named = [
    ["earlier",earlier], ["later",later], ["demo-later",later],
    ["other",{...later,scope:{...later.scope,rootKey:"b".repeat(64)}}],
    ["imported",{...later,source:"import"}], ["future",{...later,createdAt:date(-1)}],
    ["broken",{...later,checks:[null]}], ["missing",{...later,createdAt:null}],
  ];
  const d = projectCommandCenter(named,now,{includeDemo:true});
  const groups = d.snapshots.map(r => r.reviewGroup);
  assert.deepEqual(groups,[1,1,2,3,undefined,undefined,undefined,undefined]);
  assert.doesNotMatch(JSON.stringify(d),/private|evidence|a{64}|b{64}/i);
  assert.equal(projectCommandCenter(named,now).demoExcluded,1);
});

test("comparison counts added, still present and unobserved separately and writes nothing",t=>{
  const {root,store,save,later,retest} = setup(t);
  const files = store.list("reports");
  const d = compareHistory(root,pair,now);
  assert.equal(d.added.P1,1);
  assert.equal(d.existing.P2,1);
  assert.equal(d.unverified.P1,1);
  assert.equal(d.confirmed.P1,0);
  assert.equal(d.incomplete,false);
  assert.doesNotMatch(JSON.stringify(d),/private|RULE-|[0-9a-f]{64}/i);
  assert.deepEqual(store.list("reports"),files);
  save("verified",retest);
  const matched = compareHistory(root,pair,now);
  assert.equal(matched.confirmed.P1,1);
  assert.equal(matched.unverified.P1,0);
  save("later",{...later,scope:{...later.scope,files:["private.js","extra.js"]}});
  const changed = compareHistory(root,pair,now);
  assert.equal(changed.confirmed.P1,0);
  assert.equal(changed.incomplete,true);
  assert.equal(changed.scopeChanged,true);
});

test("no inferred confirmations from wrong digests, provenance, dates, contradictory results or another project",t=>{
  const {root,save,retest} = setup(t);
  for (const variant of [
    {demo:true},{createdAt:null},{createdAt:date(4)},{createdAt:date(-1)},
    {scope:{rootKey:"b".repeat(64)}},{baselineDigest:"0".repeat(64)},{currentDigest:"0".repeat(64)},
    {results:[...retest.results,{...finding(1),status:"insufficient_data"}]},
  ]) {
    save("retest",{...retest,...variant});
    const d = compareHistory(root,pair,now);
    assert.equal(d.confirmed.P1,0);
    assert.equal(d.unverified.P1,1);
  }
});

test("recheck compatibility on the server even if a client has stale or forged selections",t=>{
  const {root,save,earlier,later} = setup(t);
  for (const before of ["",["earlier"],"later","../earlier"]) {
    assert.throws(()=>compareHistory(root,{...pair,before},now),/INVALID_COMPARISON/);
  }
  for (const variant of [
    {source:"import"},{demo:true},{createdAt:date(6)},{createdAt:date(5)},{createdAt:date(-1)},
    {createdAt:"bad"},{scope:{...later.scope,rootKey:"b".repeat(64)}},
  ]) {
    save("later",{...later,...variant});
    assert.throws(()=>compareHistory(root,{...pair,includeDemo:true},now),/INCOMPATIBLE_REPORT/);
  }
  save("earlier",{...earlier,demo:true});
  save("later",{...later,demo:true});
  assert.throws(()=>compareHistory(root,{...pair,includeDemo:1},now),/INCOMPATIBLE_REPORT/);
  assert.equal(compareHistory(root,{...pair,includeDemo:true},now).added.P1,1);
});

test("detail filters before paging, bounds large reports and rejects invalid offsets",t=>{
  const {root,save,earlier} = setup(t);
  const findings = Array.from({length:420},(_,i)=>finding(i+1,i<15?"high":"medium"));
  save("large",{...earlier,findings});
  const d = snapshotDetail(root,"large",{page:1,priority:"P1"});
  assert.equal(d.total,420);
  assert.equal(d.available,400);
  assert.equal(d.matching,15);
  assert.equal(d.findings.length,3);
  assert.equal(d.findings[0].title,"Local item 13");
  assert.doesNotMatch(JSON.stringify(d),/PRIVATE EVIDENCE/);
  assert.equal(snapshotDetail(root,"large",{page:33}).findings.length,4);
  for (const options of [{page:-1},{page:34},{page:1.1},{page:"1"},{page:2,priority:"P1"},{priority:"__proto__"}]) {
    assert.throws(()=>snapshotDetail(root,"large",options),/INVALID_PAYLOAD/);
  }
});

test("local history API enforces session checks and serves the bundled UI",async t=>{
  const {root,save,earlier,later} = setup(t);
  save("earlier",{...earlier,createdAt:"2020-01-01T00:00:00Z"});
  save("later",{...later,createdAt:"2020-01-02T00:00:00Z"});
  const ui = await startMiniUi({port:0,openBrowser:false,rootDir:root});
  t.after(()=>ui.server.close());
  const compare = token => fetch(ui.url+"api/command-center/compare",{
    method:"POST",headers:{"content-type":"application/json","x-cda-token":token},body:JSON.stringify(pair),
  });
  assert.equal((await compare("wrong")).status,403);
  assert.equal((await (await compare(ui.token)).json()).unverified.P1,1);
  for (const path of ["history.js","quick-search.js","history.css"]) {
    const res = await fetch(ui.url+"assets/"+path);
    assert.equal(res.status,200);
    assert.match(res.headers.get("content-type"),path.endsWith(".css") ? /css/ : /javascript/);
    await res.text();
  }
});
