import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { StateStore, propose, approve } from '../tools/scope.mjs';
import { review, retest } from '../tools/engine.mjs';
import { approveGuidedAudit, startGuidedAudit, repairGuide } from '../tools/guided-reviews.mjs';
import { startMiniUi } from '../tools/ui.mjs';

test('guided verification requires fresh approval and binds historical results to both snapshots', async t => {
  const rootDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cda-repair-')));
  t.after(() => fs.rmSync(rootDir, {recursive:true, force:true}));
  const store = new StateStore(rootDir);
  const target = path.join(rootDir, 'package.json');
  const params = {workflow:'project', target:rootDir, files:['package.json'], consent:true};
  let scope;
  const options = {rootDir, awaitCompletion:true, stepRunner: async step => {
    const arg = key => step.args[step.args.indexOf(key) + 1];
    const read = key => store.read('reports', arg(key));
    if (step.id === 'scope') {
      scope = propose(rootDir, params.files);
      return JSON.stringify(scope);
    }
    if (step.id === 'approve') scope = approve(scope, rootDir, true);
    if (step.id === 'review') store.write('reports', arg('--name'), review(scope));
    if (step.id === 'retest') store.write('reports', arg('--name'), retest(scope, read('--before'), read('--after')));
    return '';
  }};
  async function run(args) {
    const pending = await startGuidedAudit(args, options);
    assert.equal(pending.status, 'awaiting_approval');
    assert.equal(pending.steps.find(step => step.id === 'review').status, 'pending');
    return approveGuidedAudit(pending.runId, {...options, approvalToken:pending.pendingApproval.token});
  }
  fs.writeFileSync(target, '{"dependencies":{"lodash":"4.17.20"}}');
  const first = await run(params);
  const [finding] = repairGuide(rootDir, first.runId).findings;
  assert.equal(finding.ruleId, 'CDA-DEP-001');
  assert.equal(finding.evidence, undefined);
  const repeat = {...params, baselineRunId:first.runId};
  for (const change of [{files:['other.json']}, {target:os.tmpdir()}, {projectId:'other'}, {consent:false}]) {
    assert.throws(() => startGuidedAudit({...repeat,...change}, options), /INVALID_BASELINE/);
  }
  const unchanged = await run(repeat);
  assert.equal(repairGuide(rootDir, unchanged.runId).comparison.results[0].status, 'still_present');
  fs.writeFileSync(target, '{"dependencies":{"lodash":"4.17.21"}}');
  const fixed = await run(repeat);
  assert.equal(repairGuide(rootDir, fixed.runId).comparison.results[0].status, 'confirmed_fixed');
  assert.ok(fixed.steps.at(-1).args.includes(fixed.runId + '-retest'));
  const name = first.runId + '-review';
  store.write('reports', name, {...store.read('reports', name), createdAt:'changed'});
  assert.throws(() => repairGuide(rootDir, fixed.runId), /INVALID_BASELINE/);
});

test('guide requires a local session and exposes saved recommendations without raw web evidence', async t => {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cda-guide-'));
  const ui = await startMiniUi({rootDir, port:0, openBrowser:false});
  t.after(() => { ui.server.close(); fs.rmSync(rootDir, {recursive:true, force:true}); });
  const store = new StateStore(rootDir);
  store.write('runs','sample',{runId:'sample',workflow:'web',status:'completed',reports:['sample-web.json']});
  store.write('reports','sample-web',{format:'cda.web.v1',findings:[{title:'Sample',fix:'Review settings',priority:'P2',evidence:'omitted'}]});
  const url = ui.url + 'api/repair-guide?id=sample';
  assert.equal((await fetch(url)).status,403);
  const response = await fetch(url,{headers:{'X-CDA-Token':ui.token}});
  const {findings} = await response.json();
  assert.equal(findings[0].fix,'Review settings');
  assert.equal(findings[0].evidence,undefined);
});
