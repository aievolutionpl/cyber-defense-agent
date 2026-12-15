import test from "node:test";
import assert from "node:assert/strict";
import { projectCommandCenter } from "../tools/command-center.mjs";

const now = Date.parse("2026-12-11T12:00:00Z");
const current = "2026-12-10T12:00:00Z";
test("empty state is not a security score or live telemetry",()=>{
  const d=projectCommandCenter([],now);
  assert.equal(d.live,false);
  assert.deepEqual(d.snapshots,[]);
  assert.equal(d.radarTotal,0);
  assert.equal(Object.hasOwn(d,"score"),false);
});
test("CVE aliases merge only within a report, preserving stronger evidence and unknown status",()=>{
  const report={format:"cda.advisories.v1",createdAt:current,findings:[
    {id:"GHSA-test",aliases:["CVE-2026-1234"],priority:"P2",knownExploited:false},
    {id:"CVE-2026-1234",priority:"P0",knownExploited:true},
    {id:"CVE-2026-9999",ecosystem:"Windows:VendorCatalog"},
    {id:"<script>alert(1)</script>",priority:"P0"},
    {id:"CVE-2026-5555",priority:"P1"}
  ]};
  const d=projectCommandCenter([["a",report],["b",report]],now);
  assert.equal(d.radarTotal,4);
  assert.equal(d.radar[0].priority,"P0");
  assert.equal(d.radar[0].knownExploited,true);
  assert.equal(d.radar.find(x=>x.id==="CVE-2026-5555").knownExploited,null);
  assert.equal(JSON.stringify(d).includes("<script>"),false);
});
test("patch counts are per snapshot; stale, unknown and unsupported reports stay distinct",()=>{
  const d=projectCommandCenter([
    ["patch",{format:"cda.update-plan.v1",observedAt:"2026-11-01T12:00:00Z",packages:[{status:"update_reported"},{status:"reported_current"}]}],
    ["host",{format:"cda.posture.v1",createdAt:current,pending:{total:2}}],
    ["bad",{format:"other"}],
    ["../../secret",{format:"cda.posture.v1",pending:{total:99}}],
    ["missing",{format:"cda.inventory.v1"}]
  ],now);
  assert.equal(d.snapshots.length,3);
  assert.equal(d.patches[0].count,1);
  assert.equal(d.patches[0].stale,true);
  assert.equal(d.patches[1].count,2);
  assert.equal(d.snapshots.find(s=>s.name==="missing").stale,true);
});
test("radar list is bounded and truncation is explicit",()=>{
  const findings=Array.from({length:350},(_,i)=>({id:"CVE-2026-"+(1000+i)}));
  const d=projectCommandCenter([["a",{format:"cda.advisories.v1",createdAt:current,findings}]],now);
  assert.equal(d.radar.length,300);
  assert.equal(d.radarTotal,350);
  assert.equal(d.radarTruncated,true);
});

test("explicit demo provenance and legacy standard names are excluded by default",()=>{
  const report={format:"cda.advisories.v1",createdAt:current,findings:[{id:"CVE-2026-1234",knownExploited:true}]};
  const stored=[["custom-prefix",{...report,demo:true}],["run-demo-example",report],["demo-before",report],["review",report]];
  const normal=projectCommandCenter(stored,now);
  assert.equal(normal.demoExcluded,3);
  assert.equal(normal.snapshots.length,1);
  assert.equal(normal.snapshots[0].provenance,"unclassified");
  assert.equal(normal.radarTotal,1);
  const withDemo=projectCommandCenter(stored,now,{includeDemo:true});
  assert.equal(withDemo.snapshots.length,4);
  assert.equal(withDemo.radar.filter(x=>x.provenance==="demo").length,3);
});
