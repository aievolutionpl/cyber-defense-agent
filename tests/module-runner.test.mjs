import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { propose, approve } from "../tools/scope.mjs";
import { listModules, modulePolicy, runModule, verifyRunJournal } from "../tools/module-runner.mjs";
import { normalizeReport, projectFindings, projectLocalHistory } from "../tools/finding-v2.mjs";

test("built-in manifest registry rejects unknown modules and missing consent",async()=>{
 const rows=listModules();assert.equal(rows.length,9);assert.equal(new Set(rows.map(r=>r.id)).size,9);
 assert.throws(()=>modulePolicy("untrusted-plugin",{}),/UNKNOWN_MODULE/);
 assert.throws(()=>modulePolicy("inventory",{}),/CONSENT_REQUIRED/);
 assert.throws(()=>modulePolicy("review",{}),/SCOPE_NOT_APPROVED/);
 assert.deepEqual(modulePolicy("advisories",{consent:true}).network.hosts,["api.osv.dev","www.cisa.gov"]);
});
test("review runner journals consent and completion without evidence or raw scope",async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"cda-module-"));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.writeFileSync(path.join(root,"sample.js"),"const value = eval(input);");
 const scope=approve(propose(root,["sample.js"]),root,true);
 const report=await runModule("review",{scope},{rootDir:root});
 assert.equal(report.format,"cda.report.v1");assert.ok(report.findings.some(f=>f.ruleId==="CDA-EVAL-001"));
 await assert.rejects(runModule("inventory",{consent:false},{rootDir:root}),/CONSENT_REQUIRED/);
 const dir=path.join(root,".cda","audit");
 const journals=fs.readdirSync(dir).map(file=>JSON.parse(fs.readFileSync(path.join(dir,file),"utf8")));
 assert.equal(journals.length,2);assert.ok(journals.every(verifyRunJournal));
 assert.ok(journals.some(r=>r.at(-1).state==="completed"));assert.ok(journals.some(r=>r.at(-1).state==="denied"));
 assert.ok(!JSON.stringify(journals).includes("sample.js"));assert.ok(!JSON.stringify(journals).includes("eval(input)"));
 const corrupted=structuredClone(journals.find(r=>r.length===2));corrupted[0].state="denied";assert.equal(verifyRunJournal(corrupted),false);
 const rows=normalizeReport("audit",report);assert.equal(rows[0].format,"cda.finding.v2");assert.equal(rows[0].basis,"tool-observation");assert.equal(rows[0].status,"observed");assert.ok(rows[0].correlationKey);assert.ok(!Object.hasOwn(rows[0],"evidence"));
 assert.deepEqual(normalizeReport("audit",report),rows);
});
test("v2 migration preserves source trust and never links different unknown assets",()=>{
 const report={format:"cda.web.v1",createdAt:"2026-12-01T00:00:00Z",finalUrl:"https://example.test",findings:[{id:"WEB-HSTS-001",priority:"P2",category:"headers",title:"Missing HSTS",evidence:"No header",fix:"Review header"}]};
 const result=projectFindings([["first",report],["second",report],["demo-web",report]]);
 assert.equal(result.findings.length,3);assert.ok(result.findings.every(f=>f.correlationKey===null));assert.equal(result.findings[2].source.provenance,"demo");assert.notEqual(result.findings[0].id,result.findings[1].id);
 assert.equal(projectFindings([["first",report],["second",report]],{limit:1}).truncated,true);
});

test("history does not close absent findings and distinguishes saved retest and reappearance",()=>{
 const scope={rootKey:"a".repeat(64)};
 const report=(createdAt,findings)=>({format:"cda.report.v1",source:"local-review",scope,createdAt,findings});
 const item={ruleId:"CDA-EVAL-001",path:"file.js"};
 const before=report("2026-12-01T00:00:00Z",[item]);
 const empty=report("2026-12-02T00:00:00Z",[]);
 const retest={format:"cda.retest.v1",scope,createdAt:"2026-12-03T00:00:00Z",results:[{...item,status:"confirmed_fixed"}]};
 const last=report("2026-12-04T00:00:00Z",[item]);
 assert.equal(projectLocalHistory([["before",before],["empty",empty]]).findings[0].status,"observed");
 assert.equal(projectLocalHistory([["before",before],["retest",retest]]).findings[0].status,"confirmed_in_saved_retest");
 const group=projectLocalHistory([["before",before],["retest",retest],["last",last]]).findings[0];
 assert.equal(group.status,"reopened");assert.equal(group.firstSeen,"2026-12-01T00:00:00.000Z");assert.equal(group.lastSeen,"2026-12-04T00:00:00.000Z");
});
