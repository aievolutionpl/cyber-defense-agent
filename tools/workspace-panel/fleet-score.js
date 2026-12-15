const sources=['wazuh','clamav','restic','adguard'];
const day=86400000;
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
      return {name,status,ref:evidence?.ref??null,at:evidence?.at??null};
    });
    const known=checks.filter(c=>['pass','fail'].includes(c.status));
    return {asset,checks,score:known.length?Math.round(100*known.filter(c=>c.status==='pass').length/known.length):null,
      coverage:known.length*25,freshness:rows.length?Math.round(100*rows.filter(r=>Date.parse(r.at)>=now-day*(r.source==='restic'?(data.backupDays??7):30)).length/rows.length):null};
  });
  const integrations=sources.map(source=>({source,status:data.disabled?.includes(source)?'disabled':'import-only',
    lastImport:records.find(r=>r.source===source)?.importedAt??null,lastSync:null}));
  return {...data,records,scores,integrations};
}
