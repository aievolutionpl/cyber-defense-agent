import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { RULES, inspect } from "../tools/engine.mjs";
const pack=JSON.parse(fs.readFileSync(new URL("../tools/rules/core.json",import.meta.url),"utf8"));
test("each trusted rule has positive and negative regression fixtures",()=>{
 assert.equal(pack.format,"cda.rule-pack.v1");assert.deepEqual([...pack.rules.map(r=>r.id)].sort(),[...RULES].sort());
 for(const rule of pack.rules){
  const f=rule.fixture;
  assert.ok(inspect(f.path,f.bad).findings.some(x=>x.ruleId===rule.id),rule.id+" vulnerable fixture");
  assert.ok(!inspect(f.path,f.good).findings.some(x=>x.ruleId===rule.id),rule.id+" clean fixture");
 }
});
