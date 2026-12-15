import test from 'node:test';
import assert from 'node:assert/strict';
import { preview } from '../tools/workspace-panel/fleet.js';
import { demo } from '../tools/fleet-demo.mjs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const now = Date.parse('2026-01-02T00:00:00Z');
const sample = () => ({...demo(now),filtered:false,format:'cda.fleet.v1'});

test('CLI demo JSON opens with scores recalculated, no imported notes or stale passes',()=>{
  const data = JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../tools/fleet.mjs',import.meta.url)),'--demo','--format','json']));
  data.scores = [{score:100}];
  const result = preview(data,Date.now()+32*86400000);
  assert.equal(result.scores.length,29);
  assert.ok(result.scores.every(s=>s.score===null));
  assert.ok(result.assets.every(a=>!('notes' in a)));
  assert.ok(result.records.every(a=>!('notes' in a)));
});

test('an unrelated low severity alert cannot take the unresolved event reference',()=>{
  const data = sample();
  const high = data.records.find(r=>r.source==='wazuh' && r.status==='new');
  data.records.push({...high,id:'lower',level:2,at:new Date(now+1000).toISOString(),ref:'demo/newer'});
  const check = preview(data,now+2000).scores.find(s=>s.asset===high.asset).checks.find(c=>c.name==='events');
  assert.equal(check.status,'fail');
  assert.equal(check.ref,high.ref);
  assert.equal(check.at,high.at);
});

test('reject mixed evidence, invalid dates, identities, large arrays and invalid metrics',()=>{
  for (const edit of [
    d=>d.demo=false,d=>d.records[0].asset='missing',d=>d.records[0].at='2028-01-01T00:00:00.000Z',
    d=>d.assets.push(d.assets[0]),d=>d.records=Array(3001).fill(d.records[0]),
    d=>d.records.find(r=>r.source==='clamav').detections=-1,
    d=>d.records.find(r=>r.source==='restic'&&r.status==='completed').snapshot=null
  ]) {
    const data=sample(); edit(data);
    assert.throws(()=>preview(data,now));
  }
});

test('a completed backup only contributes a single check',()=>{
  const data={format:'cda.fleet.v1',filtered:true,demo:false,backupDays:1,assets:[{id:'a',name:'Server'}],
    records:[{asset:'a',source:'restic',at:new Date(now).toISOString(),ref:'a'.repeat(64),snapshot:'b'.repeat(64),status:'completed'}]};
  const result=preview(data,now);
  assert.equal(result.scores[0].coverage,25);
  assert.equal(result.filtered,true);
  assert.equal(preview(data,now+86400001).scores[0].score,null);
});
