import test from "node:test";
import assert from "node:assert/strict";
import { createKevMonitor, parseKevCatalog, fetchKevCatalog, KEV_URL } from "../tools/kev-monitor.mjs";

const id="CVE-2026-1234";
const fixture={count:1,vulnerabilities:[{cveID:id}]};
test("public catalogue parser rejects malformed, empty and duplicate records",()=>{
  assert.deepEqual([...parseKevCatalog(fixture)],[id]);
  for(const value of [{count:0,vulnerabilities:[]},{count:2,vulnerabilities:[{cveID:id}]},{count:1,vulnerabilities:[{cveID:"<script>"}]},{count:2,vulnerabilities:[{cveID:id},{cveID:id}]}])assert.throws(()=>parseKevCatalog(value),/INVALID_KEV_CATALOG/);
});
test("fetch uses fixed public destination, forbids redirects, and parses a bounded response",async()=>{
  const result=await fetchKevCatalog(async(url,options)=>{
    assert.equal(url,KEV_URL);assert.equal(options.redirect,"error");assert.equal(options.body,undefined);
    return new Response(JSON.stringify(fixture),{status:200});
  });
  assert.deepEqual([...result],[id]);
  await assert.rejects(()=>fetchKevCatalog(async()=>new Response("{}",{status:200})),/INVALID_KEV_CATALOG/);
  await assert.rejects(()=>fetchKevCatalog(async()=>new Response(new Uint8Array(8*1024*1024+1),{status:200})),/KEV_TOO_LARGE/);
});
test("monitor needs consent, matches saved non-demo observations and stops",async()=>{
  let called=0;
  const monitor=createKevMonitor({fetchCatalog:async()=>{called++;return new Set([id]);}});
  try{
    assert.throws(()=>monitor.start(false),/CONSENT_REQUIRED/);assert.equal(called,0);
    monitor.start(true);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(monitor.snapshot().active,true);assert.equal(monitor.snapshot().catalogCount,1);
    assert.equal(monitor.match([{id,source:"audit",provenance:"unclassified"},{id,source:"demo",provenance:"demo"}]).matches.length,1);
    monitor.stop();assert.equal(monitor.snapshot().active,false);
  }finally{monitor.stop();}
});
test("a stopped in-flight refresh cannot publish a result",async()=>{
  let finish;
  const monitor=createKevMonitor({fetchCatalog:()=>new Promise(resolve=>{finish=resolve;})});
  monitor.start(true);monitor.stop();finish(new Set([id]));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(monitor.snapshot().catalogCount,null);assert.equal(monitor.snapshot().active,false);
});
