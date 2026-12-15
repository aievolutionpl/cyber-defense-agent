import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startMiniUi } from "../tools/ui.mjs";
import { callModel } from "../tools/providers.mjs";

test("Gemini uses the fixed Google endpoint and no tools",async()=>{
 let calls=0;
 const options={provider:"gemini",model:"gemini-4-hydrogen",system:"S",messages:[{role:"user",content:"test"}],env:{GEMINI_API_KEY:"fake-test-key-not-a-real-secret"},fetchImpl:async(url,init)=>{
  calls++;assert.equal(url,"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
  assert.equal(init.headers.authorization,"Bearer fake-test-key-not-a-real-secret");assert.equal(init.redirect,"error");
  assert.equal(JSON.parse(init.body).tools,undefined);
  return new Response(JSON.stringify({choices:[{message:{content:"OK"}}]}));
 }};
 await assert.rejects(callModel(options),/CONSENT_REQUIRED/);assert.equal(calls,0);
 assert.equal((await callModel({...options,consent:true})).text,"OK");assert.equal(calls,1);
});
test("setup requires session token, saves provider locally, and rejects unapproved key storage",async()=>{
 const rootDir=fs.mkdtempSync(path.join(os.tmpdir(),"cda-setup-"));
 let ui;
 try{
  ui=await startMiniUi({port:0,rootDir,openBrowser:false});
  const get=await fetch(ui.url+"setup?lang=en");assert.equal(get.status,200);assert.ok((await get.text()).includes(ui.token));
  const denied=await fetch(ui.url+"api/setup/providers");assert.equal(denied.status,403);await denied.text();
  const headers={"x-cda-token":ui.token,"content-type":"application/json"};
  const status=await fetch(ui.url+"api/setup/providers",{headers});const data=await status.json();assert.ok(data.providers.some(p=>p.id==="gemini"));assert.ok(data.providers.every(p=>!Object.hasOwn(p,"keyHint")));
  const post=body=>fetch(ui.url+"api/setup/save",{method:"POST",headers,body:JSON.stringify(body)});
  const rejected=await post({provider:"gemini",key:"fake-test-key-not-a-real-secret"});assert.equal(rejected.status,403);await rejected.text();
  const saved=await post({provider:"gemini",model:"gemini-4-hydrogen",lang:"en"});assert.equal(saved.status,200);assert.equal((await saved.json()).config.provider,"gemini");
 }finally{if(ui)await new Promise(resolve=>ui.server.close(resolve));fs.rmSync(rootDir,{recursive:true,force:true});}
});
