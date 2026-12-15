import {test} from 'node:test';
import assert from 'node:assert/strict';
import {brief} from '../tools/fleet-brief.mjs';

const now = Date.UTC(2026, 9, 15);
const secret = '[inject](https://example.org/)';
const event = {asset:secret, source:'wazuh', at:new Date(now).toISOString(), notes:secret, ref:secret, severity:'high', status:'new'};
const data = {demo:true, assets:[{id:secret, name:secret}], records:[
  event, {...event, status:'resolved'}, {...event, at:null}, {...event, at:new Date(now+1).toISOString()},
  {...event, at:new Date(now-7*86400000).toISOString()}, {...event, source:secret}, {...event, asset:'outside'},
  {...event, source:'restic', status:'completed'}
], scores:[{asset:secret, score:null, coverage:0, freshness:100}]};

test('Markdown uses a fixed projection and marks demo in every mode', () => {
  for (const mode of ['daily','weekly','monthly','executive','technical','backup','events','comparison']) {
    for (const lang of ['pl','en']) {
      const output = brief(data,lang,mode,now);
      assert.match(output,/DEMO/);
      assert.doesNotMatch(output,/inject|example.org/);
    }
  }
  assert.throws(() => brief(data,'en',secret));
});
test('weekly boundaries and current event status', () => {
  const summary = brief(data,'en','comparison',now);
  assert.match(summary,/Wazuh · records: 1 → 2/);
  assert.match(summary,/Wazuh · 1 · Open events/);
  assert.match(summary,/omitted: 2/);
});
test('missing values stay unknown and backups never imply recovery', () => {
  const report = brief(data,'en','executive',now);
  assert.match(report,/Posture: unknown/);
  assert.match(report,/Coverage: 0%/);
  const backup = brief(data,'en','backup',now);
  assert.doesNotMatch(backup,/Wazuh/);
  assert.match(backup,/recovery remain unverified/);
  assert.match(backup,/Completed \/ incomplete: 1 \/ 0/);
});
