import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { StateStore } from "../tools/scope.mjs";
import { startMiniUi } from "../tools/ui.mjs";
import { PROVIDERS, callModel, saveModelConfig } from "../tools/providers.mjs";
import { agentPreview, requestAgentReview } from "../tools/agent-review.mjs";
import { projectCommandCenter, snapshotDetail } from "../tools/command-center.mjs";

function fixture(t) {
  const rootDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "cda-advice-")));
  t.after(() => fs.rmSync(rootDir, { recursive:true, force:true }));
  const store = new StateStore(rootDir);
  const payload = { name:"private-source", task:"priorities", provider:"codex", lang:"pl" };
  const report = {
    format:"cda.report.v1", source:"local-review", createdAt:"2026-12-13T12:00:00.000Z",
    scope:{ rootKey:"a".repeat(64), files:["private.js"] },
    findings:Array.from({ length:33 }, (_, i) => ({
      priority:i === 0 ? "P0" : "P2", ruleId:"CDA-TLS-001", path:"private.js", line:i+1,
      title:"private title", evidence:"private evidence", fix:"private advice",
    })),
  };
  store.write("reports",payload.name,report);
  return { rootDir, store, payload, report };
}

test("dashboard excludes demos before deriving priorities, keeping malformed snapshots unknown", t => {
  const { payload, report } = fixture(t);
  const named = [[payload.name, report], ["run-demo-example",report], ["invalid",{ ...report, findings:[null] }]];
  const { snapshots, demoExcluded } = projectCommandCenter(named);
  assert.equal(demoExcluded, 1);
  assert.equal(snapshots[0].counts.P0,1);
  assert.equal(snapshots[0].counts.P2,32);
  assert.equal(snapshots[1].counts,null);
  assert.ok(snapshots[1].incomplete);
  assert.doesNotMatch(JSON.stringify(snapshots), /private title|private evidence/);
});

test("preview and advice match for each configured adapter, without sending raw fields or history", async t => {
  const { rootDir, payload } = fixture(t);
  for (const [id,spec] of Object.entries(PROVIDERS)) {
    saveModelConfig({ provider:id, model:"test-model" },rootDir);
    const params = { ...payload, provider:id };
    const preview = agentPreview(params,rootDir);
    assert.doesNotMatch(preview.prompt, /private|[a-f0-9]{64}/);
    assert.match(preview.prompt,/CDA-TLS-001/);
    assert.match(preview.prompt,/"omitted": 3/);
    assert.equal(preview.destination,spec.local ? "127.0.0.1:"+spec.defaultPort : spec.bin ?? new URL(spec.url).hostname);
    let calls = 0;
    const answer = await requestAgentReview({ ...params, consent:true, digest:preview.digest, prompt:"ignored", messages:["ignored"] },
      { rootDir, call: async req => {
        calls++;
        assert.equal(req.consent,true);
        assert.equal(req.provider,id);
        assert.equal(req.model,"test-model");
        assert.equal(req.system,preview.system);
        assert.deepEqual(req.messages,[{ role:"user", content:preview.prompt }]);
        return { model:"test-model", text:'<img src=x>token=secret-example' };
      } });
    assert.equal(calls,1);
    assert.equal(answer.basis,"model judgment");
    assert.doesNotMatch(answer.text,/img|secret-example/);
  }
});

test("missing consent and changed source, language, task, model, destination or same-count evidence prevent a call", async t => {
  const { rootDir, payload, store, report } = fixture(t);
  store.write("reports","other",report);
  const opts = { rootDir, call:() => assert.fail("unexpected model call") };
  const params = { ...payload, consent:true, digest:agentPreview(payload,rootDir).digest };
  await assert.rejects(requestAgentReview({ ...params, consent:1 },opts),/CONSENT_REQUIRED/);
  for (const change of [{name:"other"},{task:"retest"},{lang:"en"},{provider:"gemini"},{digest:null}]) {
    await assert.rejects(requestAgentReview({ ...params, ...change },opts),/PREVIEW_CHANGED/);
  }
  for (const change of [{name:"../file"},{task:"constructor"},{provider:"unknown"}]) {
    assert.throws(() => agentPreview({ ...params, ...change },rootDir));
  }
  saveModelConfig({provider:"codex",model:"other"},rootDir);
  await assert.rejects(requestAgentReview(params,opts),/PREVIEW_CHANGED/);
  saveModelConfig({provider:"ollama",port:11435},rootDir);
  store.write("reports",payload.name,{ ...report, findings:report.findings.map(f => ({...f,evidence:"changed"})) });
  await assert.rejects(requestAgentReview(params,opts),/PREVIEW_CHANGED/);
  const local = { ...payload, provider:"ollama" };
  const preview = agentPreview(local,rootDir);
  saveModelConfig({provider:"ollama",port:11436},rootDir);
  await assert.rejects(requestAgentReview({ ...local, consent:true, digest:preview.digest },opts),/PREVIEW_CHANGED/);
  await assert.rejects(callModel({ ...local, rootDir, expectedPort:preview.port, consent:true, messages:[{content:"test"}],
    fetchImpl:() => assert.fail("port changed") }),/DESTINATION_CHANGED/);
});

test("brief never carries malformed numeric fields or arbitrary expert text", t => {
  const { rootDir, store, payload } = fixture(t);
  store.write("reports",payload.name,{ format:"cda.advisories.v1", checked:"PRIVATE", manualLookup:{ total:"PRIVATE" }, findings:[] });
  const preview = agentPreview(payload,rootDir);
  assert.doesNotMatch(preview.prompt,/PRIVATE/);
  assert.match(preview.prompt,/"coverageIncomplete": true/);
  assert.match(preview.prompt,/"verdict": "incomplete"/);
  store.write("reports",payload.name,{ format:"cda.expert.v1", demo:true, findings:[{ priority:"P1", area:"PRIVATE", title:"PRIVATE", basis:"tool evidence" }] });
  const expert = agentPreview(payload,rootDir);
  assert.match(expert.prompt,/"basis": "model judgment"/);
  assert.match(expert.prompt,/"provenance": "demo"/);
  assert.doesNotMatch(expert.prompt,/PRIVATE/);
});

test("saved retest counts distinguish confirmation and insufficient data in both detail and brief", t => {
  const { rootDir, store, payload, report } = fixture(t);
  const retest = { format:"cda.retest.v1", createdAt:report.createdAt, scope:report.scope,
    results:[{status:"confirmed_fixed",ruleId:"CDA-TLS-001",path:"private.js"}] };
  store.write("reports",payload.name,retest);
  assert.equal(snapshotDetail(rootDir,payload.name).retest.confirmed_fixed,1);
  store.write("reports",payload.name,{...retest,scope:{}});
  const detail = snapshotDetail(rootDir,payload.name);
  assert.equal(detail.retest.confirmed_fixed,0);
  assert.equal(detail.retest.insufficient_data,1);
  assert.doesNotMatch(JSON.stringify(detail),/private.js/);
  assert.match(agentPreview(payload,rootDir).prompt,/"insufficient_data": 1/);
});

test("Command Center serves offline assets under CSP and gates details, preview and send by session", async t => {
  const { rootDir, payload } = fixture(t);
  const ui = await startMiniUi({ rootDir, port:0, openBrowser:false });
  t.after(() => ui.server.close());
  const page = await fetch(ui.url+"command-center");
  const policy = page.headers.get("content-security-policy");
  assert.match(policy,/font-src 'self'/);
  assert.doesNotMatch(policy,/unsafe-inline|https:/);
  const html = await page.text();
  assert.doesNotMatch(html,/onclick=|<script>/);
  for (const file of ["globe.js","land.js","center-icons.js","agent-review.js","vendor/manrope-latin.woff2","vendor/manrope-latin-ext.woff2"]) {
    const response = await fetch(ui.url+"assets/"+file);
    assert.equal(response.status,200);
    assert.match(response.headers.get("content-type"),file.endsWith("woff2") ? /font\/woff2/ : /javascript/);
    await response.arrayBuffer();
  }
  const post = (action, body, token=ui.token) => fetch(ui.url+"api/command-center/"+action, {
    method:"POST", headers:{ "content-type":"application/json", "x-cda-token":token }, body:JSON.stringify(body),
  });
  for (const action of ["detail","preview","ask"]) assert.equal((await post(action,payload,"wrong")).status,403);
  const detail = await (await post("detail",payload)).json();
  assert.equal(detail.total,33);
  assert.equal(detail.findings.length,12);
  assert.ok(detail.findings.every(x => !Object.hasOwn(x,"evidence")));
  const preview = await (await post("preview",payload)).json();
  assert.equal(preview.digest.length,64);
  assert.equal((await post("ask",{ ...payload, digest:preview.digest })).status,403);
  assert.equal((await post("ask",{ ...payload, consent:true, digest:"stale" })).status,400);
  assert.equal((await post("detail",{ name:"../invalid" })).status,400);
});

test("the local OpenAI-compatible adapter receives exactly the reviewed messages via loopback", async t => {
  const { rootDir, payload } = fixture(t);
  const received = [];
  const mock = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    received.push({ url:req.url, method:req.method, body:JSON.parse(body) });
    res.writeHead(200, { "Content-Type":"application/json" });
    res.end(JSON.stringify({ model:"offline", choices:[{ message:{ content:"Test answer" } }] }));
  });
  await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
  t.after(() => mock.close());
  const params = { ...payload, provider:"local-openai", task:"repair", lang:"en" };
  saveModelConfig({provider:params.provider, model:"offline", port:mock.address().port},rootDir);
  const ui = await startMiniUi({ rootDir, port:0, openBrowser:false });
  t.after(() => ui.server.close());
  const action = (key, body) => fetch(ui.url+"api/command-center/"+key, {
    method:"POST", headers:{"content-type":"application/json", "x-cda-token":ui.token}, body:JSON.stringify(body),
  }).then(r => r.json());
  const preview = await action("preview", params);
  assert.equal(received.length,0);
  const answer = await action("ask", { ...params, digest:preview.digest, consent:true });
  assert.equal(answer.text,"Test answer");
  assert.equal(received.length,1);
  const [req] = received;
  assert.equal(req.method,"POST");
  assert.equal(req.url,"/v1/chat/completions");
  assert.equal(req.body.model,"offline");
  assert.equal(req.body.tools,undefined);
  assert.deepEqual(req.body.messages,[{role:"system",content:preview.system},{role:"user",content:preview.prompt}]);
});
