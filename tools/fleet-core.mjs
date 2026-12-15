import {sha,authorized,approve,propose} from './scope.mjs';
import {parseReport} from './integrations/parsers.mjs';

const sources=['wazuh','clamav','restic','adguard'];

function requireValid(ok){if(!ok)throw Error('Invalid fleet configuration or conflicting evidence')}
function field(value,max=100){
  requireValid(typeof value==='string' && value.length<=max && !/[\p{Cc}\p{Cf}]/u.test(value));
  return value.trim();
}

// No filename in the manifest grants read permission. Each must also be a CLI argument.
export function loadFleet(root,manifest,files,consent,now=Date.now()){
  requireValid(files.length<=64 && new Set([manifest,...files]).size===files.length+1);
  const reader=authorized(approve(propose(root,[manifest,...files]),root,consent));
  const cfg=JSON.parse(reader.read(manifest));
  requireValid(Array.isArray(cfg.assets)&&cfg.assets.length>0&&cfg.assets.length<=200);
  const ids=new Set(), names=new Set();
  const assets=cfg.assets.map(a=>{
    const id=field(a.id,48), name=field(a.name);
    requireValid(/^[a-z0-9_-]+$/.test(id)&&name&&!ids.has(id)&&!names.has(name.toLowerCase()));
    requireValid(['desktop','laptop','server','website','project','backup','agent'].includes(a.category));
    ids.add(id); names.add(name.toLowerCase());
    return {id,name,category:a.category,os:field(a.os??''),project:field(a.project??''),notes:field(a.notes??'',300)};
  });
  const disabled=cfg.disabled??[];
  requireValid(Array.isArray(disabled)&&disabled.every(s=>sources.includes(s)));
  const backupDays=cfg.backupDays??7;
  requireValid(Number.isInteger(backupDays)&&backupDays>=1&&backupDays<=365);
  const records=[], seen=new Map(), owners=new Map(), used=new Set();
  let bytes=0;
  for(const {asset,source,file} of cfg.imports??[]){
    requireValid(ids.has(asset)&&sources.includes(source)&&!disabled.includes(source)&&files.includes(file)&&!used.has(file));
    used.add(file);
    const raw=reader.read(file), ref=sha(raw);
    bytes+=Buffer.byteLength(raw);
    requireValid(bytes<=8388608&&(!owners.has(ref)||owners.get(ref)===asset));
    owners.set(ref,asset);
    for(const row of parseReport(source,raw)){
      requireValid(!row.at||Date.parse(row.at)<=now);
      const key=source==='wazuh'?row.id:ref;
      const fingerprint=sha(JSON.stringify([asset,row]));
      if(seen.has(key)){requireValid(seen.get(key)===fingerprint);continue}
      seen.set(key,fingerprint);
      records.push({...row,asset,ref,importedAt:new Date(now).toISOString(),...(source==='wazuh'?{status:'new',notes:''}:{})});
      requireValid(records.length<=3000);
    }
  }
  requireValid(used.size===files.length);
  const events=new Map(records.filter(r=>r.source==='wazuh').map(r=>[r.id,r]));
  for(const item of cfg.reviews??[]){
    const event=events.get(item.id);
    requireValid(event&&event.asset===item.asset&&['new','review','acknowledged','resolved','false-positive'].includes(item.status));
    event.status=item.status;event.notes=field(item.notes??'',300);
  }
  return {demo:false,assets,records,backupDays,disabled};
}

export { assess } from './workspace-panel/fleet-score.js';
