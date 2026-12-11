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
