import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadFleet,assess} from '../tools/fleet-core.mjs';
import {demo} from '../tools/fleet-demo.mjs';

test('explicit approval, deduplication, association and review boundaries',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'fleet-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const put=(file,data)=>fs.writeFileSync(path.join(root,file),JSON.stringify(data));
  const cfg={assets:[{id:'a',name:'A',category:'server'},{id:'b',name:'B',category:'desktop'}],
    imports:['one','two'].map(file=>({asset:'a',source:'wazuh',file}))};
  const alert={timestamp:'2024-01-01T00:00:00Z',id:'1704067200.12',rule:{id:'52502',level:13},full_log:'PRIVATE'};
  put('one',alert);put('two',alert);
  const read=(consent=true,files=['one','two'])=>{put('cfg',cfg);return loadFleet(root,'cfg',files,consent)};
  assert.throws(()=>read(false));assert.throws(()=>read(true,['one']));
  const data=read();
  assert.equal(data.records.length,1);
  assert.ok(!JSON.stringify(data).includes('PRIVATE'));
  cfg.reviews=[{asset:'a',id:data.records[0].id,status:'resolved'}];
  assert.equal(read().records[0].status,'resolved');
  cfg.reviews[0].asset='b';assert.throws(()=>read());
  cfg.reviews=[];cfg.imports[1].asset='b';assert.throws(()=>read());
  cfg.imports[1].asset='a';cfg.disabled=['wazuh'];assert.throws(()=>read());
  cfg.disabled=[];cfg.assets[1].id='a';assert.throws(()=>read());
});

test('missing, stale, failed and limited evidence remain separate',()=>{
  const now=Date.parse('2026-01-20T00:00:00Z');
  const data={assets:[{id:'a'}],records:[],backupDays:2};
  const score=()=>assess(data,now).scores[0];
  assert.equal(score().score,null);
  data.records.push({asset:'a',source:'restic',status:'completed',at:'2026-01-17T00:00:00Z'});
  assert.equal(score().checks[2].status,'stale');
  data.backupDays=4;
  assert.equal(score().score,100);assert.equal(score().coverage,25);
  data.records.push({asset:'a',source:'clamav',at:'2026-01-19T00:00:00Z',detections:1});
  assert.equal(score().score,50);
  assert.equal(assess(demo(now),now).scores.length,29);
});

test('failed checks reference the evidence that caused the failure',()=>{
  const now=Date.parse('2026-01-20T00:00:00Z');
  const latest={asset:'a',at:'2026-01-19T00:00:00Z',ref:'unrelated'};
  const records=[
    {...latest,source:'wazuh',level:4},
    {...latest,source:'wazuh',level:13,at:'2026-01-18T00:00:00Z',ref:'alert'},
    {...latest,source:'restic',status:'completed'},
    {...latest,source:'restic',status:'failed',ref:'backup'},
    {...latest,source:'clamav',detections:0,files:10,completed:true},
    {...latest,source:'clamav',detections:1,ref:'scan'}
  ];
  const [score]=assess({assets:[{id:'a'}],records},now).scores;
  assert.deepEqual(score.checks.filter(c=>c.status==='fail').map(c=>c.ref),['scan','backup','alert']);
});

import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('CLI filters, invalid ranges and demo isolation',()=>{
  const run=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('../tools/fleet.mjs',import.meta.url)),'--demo','--format','json',...args],{encoding:'utf8'});
  const data=JSON.parse(run('--source','restic','--from','2000-01-01').stdout);
  assert.ok(data.filtered&&data.records.length&&data.records.every(r=>r.source==='restic'));
  assert.equal(JSON.parse(run('--search','demo-desktop-1').stdout).assets.length>0,true);
  assert.equal(run('--to','2025-02-30').status,1);
  assert.equal(run('--approve','private.json').status,1);
});
