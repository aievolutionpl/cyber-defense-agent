import {sha,authorized,approve,propose} from './scope.mjs';
import {parseReport} from './integrations/parsers.mjs';

const sources=['wazuh','clamav','restic','adguard'];
const day=86400000;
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

export function assess(data,now=Date.now()){
  const records=[...data.records].sort((a,b)=>(Date.parse(b.at)||0)-(Date.parse(a.at)||0));
  const scores=data.assets.map(({id:asset})=>{
    const rows=records.filter(r=>r.asset===asset);
    const checks=Object.entries({updates:'updates',malware:'clamav',backup:'restic',events:'wazuh'}).map(([name,source])=>{
      const group=rows.filter(r=>r.source===source), last=group[0];
      const cutoff=now-day*(source==='restic'?(data.backupDays??7):30);
      const fresh=group.filter(r=>Date.parse(r.at)>=cutoff);
      let status='unknown', evidence=last;
      if(last?.at&&!fresh.length)status='stale';
      if(fresh.length){
        const latest=fresh.filter(r=>r.at===last.at);
        if(source==='updates')status=last.status;
        if(source==='restic')status=latest.some(r=>r.status==='failed')?'fail':latest.every(r=>r.status==='completed')?'pass':'unknown';
        if(source==='clamav')status=latest.some(r=>r.detections>0)?'fail':latest.every(r=>r.completed&&r.files>0)?'pass':'unknown';
        if(source==='wazuh'){
          const alert=fresh.find(r=>r.level>=12&&!['resolved','false-positive'].includes(r.status));
          if(alert){status='fail'; evidence=alert}
        }
        if(status==='fail' && source==='restic') evidence=latest.find(r=>r.status==='failed');
        if(status==='fail' && source==='clamav') evidence=latest.find(r=>r.detections>0);
      }
      return {name,status,ref:evidence?.ref??null};
    });
    const known=checks.filter(c=>['pass','fail'].includes(c.status));
    return {asset,checks,score:known.length?Math.round(100*known.filter(c=>c.status==='pass').length/known.length):null,
      coverage:known.length*25,freshness:rows.length?Math.round(100*rows.filter(r=>Date.parse(r.at)>=now-day*(r.source==='restic'?(data.backupDays??7):30)).length/rows.length):null};
  });
  const integrations=sources.map(source=>({source,status:data.disabled?.includes(source)?'disabled':'import-only',
    lastImport:records.find(r=>r.source===source)?.importedAt??null,lastSync:null}));
  return {...data,records,scores,integrations};
}
