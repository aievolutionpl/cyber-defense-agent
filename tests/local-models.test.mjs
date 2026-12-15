import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import {callModel,discoverLocalModels,saveModelConfig,loadModelConfig,validateLocalPort} from "../tools/providers.mjs";
const tmp=t=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),"cda-local-model-"));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;};
test("local endpoints accept numeric ports only and preserve independent provider configuration",t=>{
 const rootDir=tmp(t);
 for(const p of ["http://example.com","1234/path","1234?x",0,80,65536,"1e4","1234.0"])assert.throws(()=>validateLocalPort(p),/INVALID_LOCAL_PORT/);
 saveModelConfig({provider:"ollama",model:"llama3.2",port:11435},rootDir);
 saveModelConfig({provider:"local-openai",model:"my-model",port:1235},rootDir);
 saveModelConfig({provider:"codex"},rootDir);
 assert.deepEqual(loadModelConfig(rootDir).localPorts,{ollama:11435,"local-openai":1235});
 assert.throws(()=>saveModelConfig({provider:"openai",port:1234},rootDir),/NOT_LOCAL_PROVIDER/);
 assert.throws(()=>saveModelConfig({provider:"ollama",model:"example:cloud"},rootDir),/LOCAL_CLOUD_MODEL_BLOCKED/);
});
test("model discovery is consent gated, bounded to fixed loopback paths and filters marked cloud models",async()=>{
 let calls=0;
 const fetchImpl=async(url,opts)=>{calls++;assert.equal(url,"http://127.0.0.1:11434/api/tags");assert.equal(opts.method,"GET");assert.equal(opts.redirect,"error");assert.equal(opts.body,undefined);return new Response(JSON.stringify({models:[{name:"qwen:8b"},{name:"bad:cloud"},{name:"remote",remote_host:"https://example.com"},{name:"qwen:8b"},{name:"<script>"}]}));};
 await assert.rejects(discoverLocalModels({provider:"ollama",fetchImpl}),/CONSENT_REQUIRED/);
 assert.equal(calls,0);
 assert.deepEqual((await discoverLocalModels({provider:"ollama",consent:true,port:11434,fetchImpl})).models,["qwen:8b"]);
 await assert.rejects(discoverLocalModels({provider:"openai",consent:true,fetchImpl}),/NOT_LOCAL_PROVIDER/);
});
test("custom model discovery and chat work against a real local mock server; redirects never followed",async t=>{
 const rootDir=tmp(t);let redirect=false,requests=[];
 const server=http.createServer(async(req,res)=>{
  requests.push(req.url);
  if(redirect){res.writeHead(302,{location:"http://127.0.0.1:"+server.address().port+"/unexpected"});res.end();return;}
  res.setHeader("content-type","application/json");
  if(req.url==="/v1/models"){res.end(JSON.stringify({data:[{id:"my-local-model"}]}));return;}
  let raw="";for await(const chunk of req)raw+=chunk;
  const body=JSON.parse(raw);
  assert.equal(req.url,"/v1/chat/completions");assert.equal(req.headers.authorization,undefined);assert.equal(body.model,"my-local-model");assert.equal(body.tools,undefined);
  res.end(JSON.stringify({choices:[{message:{content:"OK"}}]}));
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const port=server.address().port;
 saveModelConfig({provider:"local-openai",port,model:"my-local-model"},rootDir);
 assert.deepEqual((await discoverLocalModels({provider:"local-openai",consent:true,rootDir})).models,["my-local-model"]);
 const options={provider:"local-openai",model:"my-local-model",system:"Test",messages:[{role:"user",content:"test"}],consent:true,rootDir};
 assert.equal((await callModel(options)).text,"OK");
 redirect=true;await assert.rejects(callModel(options),/LOCAL_REDIRECT_BLOCKED/);
 assert.deepEqual(requests,["/v1/models","/v1/chat/completions","/v1/chat/completions"]);
});

test("Ollama discovery and chat use only the configured loopback server and require explicit consent", async t => {
  const rootDir = tmp(t);
  const requests = [];
  let redirect = false;
  const server = http.createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    requests.push({ path: req.url, method: req.method, authorization: req.headers.authorization, body: raw ? JSON.parse(raw) : null });
    if (redirect) {
      res.writeHead(302, { location: "/unexpected" });
      res.end();
      return;
    }
    res.setHeader("content-type", "application/json");
    if (req.url === "/api/tags") {
      res.end(JSON.stringify({ models: [{ name: "llama3.2" }, { name: "remote", remote_host: "https://example.test" }, { name: "example:cloud" }] }));
    } else if (req.url === "/api/chat") {
      res.end(JSON.stringify({ model: "llama3.2", message: { content: "Synthetic test response" }, prompt_eval_count: 4, eval_count: 3 }));
    } else {
      res.writeHead(404);
      res.end("{}");
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const port = server.address().port;
  saveModelConfig({ provider: "ollama", model: "llama3.2", port }, rootDir);
  const options = { provider: "ollama", model: "llama3.2", system: "Synthetic test", messages: [{ role: "user", content: "Explain a fictional finding" }], rootDir, timeoutMs: 5000 };
  await assert.rejects(discoverLocalModels({ provider: "ollama", rootDir }), /CONSENT_REQUIRED/);
  await assert.rejects(callModel(options), /CONSENT_REQUIRED/);
  await assert.rejects(callModel({ ...options, consent: true, model: "example:cloud" }), /LOCAL_CLOUD_MODEL_BLOCKED/);
  assert.equal(requests.length, 0);
  const discovered = await discoverLocalModels({ provider: "ollama", rootDir, consent: true });
  assert.deepEqual(discovered.models, ["llama3.2"]);
  assert.equal(discovered.port, port);
  const result = await callModel({ ...options, consent: true });
  assert.equal(result.text, "Synthetic test response");
  assert.equal(result.model, "llama3.2");
  assert.deepEqual(result.usage, { input: 4, output: 3 });
  assert.deepEqual(requests[0], { path: "/api/tags", method: "GET", authorization: undefined, body: null });
  assert.deepEqual(requests[1], {
    path: "/api/chat", method: "POST", authorization: undefined,
    body: { model: "llama3.2", stream: false, messages: [{ role: "system", content: options.system }, ...options.messages] },
  });
  redirect = true;
  await assert.rejects(callModel({ ...options, consent: true }), /LOCAL_REDIRECT_BLOCKED/);
  assert.deepEqual(requests.map(req => req.path), ["/api/tags", "/api/chat", "/api/chat"]);
});
