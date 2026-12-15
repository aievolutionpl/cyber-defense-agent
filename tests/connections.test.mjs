import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { startMiniUi } from "../tools/ui.mjs";
import {
  saveModelConfig, loadModelConfig, listApiModels, testConnection, callModel,
  credentialsFile, PROVIDERS,
} from "../tools/providers.mjs";

const key = "example-fixture-only".repeat(2);
function temp(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "connection-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test("migrate the old default and remember model and port independently per provider", t => {
  const dir = temp(t);
  fs.mkdirSync(path.join(dir, ".cda"));
  fs.writeFileSync(path.join(dir, ".cda", "config.json"), JSON.stringify({
    provider: "codex", model: "example-1", models: { anthropic: "bad model", ollama: "x-cloud" },
  }));
  saveModelConfig({ provider: "local-openai", model: "private:v1", port: 9999 }, dir);
  saveModelConfig({ provider: "openrouter", model: "vendor/model" }, dir);
  assert.deepEqual(loadModelConfig(dir).models, { codex: "example-1", "local-openai": "private:v1", openrouter:"vendor/model" });
  saveModelConfig({ provider: "codex", model: "" }, dir);
  const config = loadModelConfig(dir);
  assert.equal(config.model, null);
  assert.deepEqual(config.models, { "local-openai": "private:v1", openrouter:"vendor/model" });
  assert.equal(config.localPorts["local-openai"], 9999);
});

test("model catalog uses explicit opt-in, fixed hosts, no prompts or redirects, validated IDs", async () => {
  const urls = {
    openai: "https://api.openai.com/v1/models",
    anthropic: "https://api.anthropic.com/v1/models",
    gemini: "https://generativelanguage.googleapis.com/v1beta/openai/models",
    openrouter: "https://openrouter.ai/api/v1/models",
  };
  for (const [provider, endpoint] of Object.entries(urls)) {
    const calls = [];
    const opts = { env: {}, fetchImpl: async (...args) => {
      calls.push(args);
      return Response.json({ data:["v/z", "abc", key, "x y", "<svg>", "abc"].map(id => ({id})), has_more:true });
    }};
    await assert.rejects(listApiModels({provider,key,testConsent:true},opts), {code:"CONSENT_REQUIRED"});
    assert.equal(calls.length, 0);
    const result = await listApiModels({provider,key,listConsent:true,url:"https://example.invalid/"},opts);
    assert.deepEqual(result, {provider, models:["abc","v/z"],truncated:true});
    assert.equal(calls.length, 1);
    const [[url, req]] = calls;
    assert.equal(url, endpoint);
    assert.equal(req.method, "GET");
    assert.equal(req.redirect, "error");
    assert.equal(req.body, undefined);
    assert.equal(req.headers["x-api-key"] || req.headers.authorization.replace(/^Bearer /,""), key);
  }
});

test("catalog bounds and errors never expose upstream error bodies", async () => {
  const list = response => listApiModels({provider:"openai",key,listConsent:true},{fetchImpl:async () => response});
  await assert.rejects(list(new Response(key, {status:401})), e => e.code === "PROVIDER_AUTH_FAILED" && !e.message.includes(key));
  await assert.rejects(list(new Response("x".repeat(4*1024*1024+1))), {code:"RESPONSE_TOO_LARGE"});
  await assert.rejects(list(Response.json({models:[]})), {code:"INVALID_PROVIDER_RESPONSE"});
  await assert.rejects(listApiModels({provider:"ollama",key,listConsent:true}), {code:"UNKNOWN_PROVIDER"});
});

test("test requires separate consent and rejects unsupported destinations before any call", async () => {
  let calls = 0;
  const probe = params => testConnection(params, {call:async () => { calls++; }});
  for (const [params,code] of [
    [{provider:"codex", listConsent:true}, "CONSENT_REQUIRED"],
    [{provider:"claude-code", key, testConsent:true}, "PROVIDER_HAS_NO_KEY"],
    [{provider:"openai", port:1234, testConsent:true}, "NOT_LOCAL_PROVIDER"],
    [{provider:"ollama", port:"host:443", testConsent:true}, "INVALID_LOCAL_PORT"],
    [{provider:"ollama", model:"test-cloud", testConsent:true}, "LOCAL_CLOUD_MODEL_BLOCKED"],
    [{provider:"local-openai", testConsent:true}, "LOCAL_MODEL_REQUIRED"],
  ]) await assert.rejects(probe(params), {code});
  assert.equal(calls, 0);
});

test("one fixed test message, temporary credentials and no stored state or model output", async t => {
  const rootDir = temp(t);
  const env = { CDA_CONFIG_HOME:rootDir, OPENAI_API_KEY:"previous" };
  for (const provider of Object.keys(PROVIDERS)) {
    const variable = PROVIDERS[provider].env;
    const result = await testConnection({
      provider, ...(variable ? { key } : {}), model:"fixture", testConsent:true,
      system:"forbidden", messages:[{ content:"forbidden" }], report:"forbidden",
    }, {env, rootDir, call:async options => {
      if (variable) assert.equal(options.env[variable], key);
      assert.equal(options.probe, true);
      assert.equal(options.system, "Reply only with OK.");
      assert.deepEqual(options.messages, [{role:"user",content:"Connection test."}]);
      assert.equal(options.report, undefined);
      return { text:key, model:key, ms:15 };
    }});
    assert.equal(result.ms, 15);
    assert.ok(!JSON.stringify(result).includes(key));
  }
  assert.equal(env.OPENAI_API_KEY, "previous");
  assert.equal(fs.existsSync(credentialsFile(env)), false);
  assert.deepEqual(fs.readdirSync(rootDir), []);
});

test("API probe uses a bounded chat request and requires a text response", async () => {
  let req;
  const probe = content => testConnection({ provider:"openai", model:"fixture", key, testConsent:true }, {
    call:args => callModel({...args, fetchImpl:async (url, options) => {
      req = {url, ...options};
      return Response.json({choices:[{message:{content}}]});
    }}),
  });
  assert.equal((await probe("OK")).ok, true);
  assert.equal(req.url, PROVIDERS.openai.url);
  assert.equal(req.headers.authorization, "Bearer "+key);
  assert.equal(req.redirect,"error");
  assert.equal(JSON.parse(req.body).max_completion_tokens,512);
  await assert.rejects(probe({}), {code:"INVALID_PROVIDER_RESPONSE"});
  await assert.rejects(probe(""), {code:"EMPTY_MODEL_RESPONSE"});
});

test("panel aliases and session-protected test through a temporary loopback server", async t => {
  const rootDir = temp(t);
  const calls = [];
  const local = http.createServer(async (req,res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    calls.push({url:req.url, auth:req.headers.authorization, body:JSON.parse(body)});
    if (calls.length > 1) {
      res.writeHead(401);
      res.end(JSON.stringify({error:{message:key}}));
    } else res.end(JSON.stringify({choices:[{message:{content:"OK"}}]}));
  });
  await new Promise(resolve => local.listen(0, "127.0.0.1", resolve));
  t.after(() => local.close());
  const ui = await startMiniUi({port:0,openBrowser:false,rootDir});
  t.after(() => ui.server.close());
  for (const route of ["", "command-center", "setup"]) {
    const html = await (await fetch(ui.url+route)).text();
    assert.match(html, /id="navigation"/);
    assert.match(html, /id="providers"/);
    assert.match(html, /id="world"/);
  }
  const body = {provider:"local-openai",port:local.address().port,model:"fixture", testConsent:true};
  const post = (data, token = ui.token) => fetch(ui.url+"api/setup/test", {
    method:"POST", headers:{"content-type":"application/json","x-cda-token":token}, body:JSON.stringify(data),
  });
  assert.ok(!(await post(body,"invalid")).ok);
  assert.equal((await post({...body,testConsent:false})).status, 403);
  assert.equal(calls.length,0);
  const result = await (await post(body)).json();
  assert.equal(result.ok, true);
  assert.equal(result.port, body.port);
  assert.equal(calls[0].url, "/v1/chat/completions");
  assert.equal(calls[0].auth, undefined);
  assert.equal(calls[0].body.model,"fixture");
  assert.equal(calls[0].body.messages.length, 2);
  assert.deepEqual(await (await post(body)).json(), {ok:false,error:"PROVIDER_AUTH_FAILED"});
  assert.equal(loadModelConfig(rootDir).provider,null);
});
