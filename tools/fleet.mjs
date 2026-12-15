#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {loadFleet,assess} from './fleet-core.mjs';
import {demo} from './fleet-demo.mjs';
import {render} from './fleet-view.mjs';
import {brief} from './fleet-brief.mjs';

try {
  const string={type:'string'}, flag={type:'boolean'};
  const {values:v,positionals:files}=parseArgs({allowPositionals:true,options:{
    demo:flag,approve:flag,manifest:string,root:string,asset:string,source:string,from:string,to:string,search:string,
    lang:{...string,default:'pl'},format:{...string,default:'html'},mode:{...string,default:'executive'}
  }});
  if(!['pl','en'].includes(v.lang)||!['html','json','md','csv'].includes(v.format)||
    !['daily','weekly','monthly','executive','technical','backup','events','comparison'].includes(v.mode))throw Error();
  if(v.demo?(v.approve||v.root||v.manifest||files.length):(!v.approve||!v.root||!v.manifest))throw Error();
  const data=v.demo?demo():loadFleet(v.root,v.manifest,files,v.approve);
  if(v.asset!==undefined){
    data.assets=data.assets.filter(a=>a.id===v.asset);
    if(!data.assets.length)throw Error();
    data.records=data.records.filter(r=>r.asset===v.asset);
  }
  if(v.search){
    const query=v.search.toLowerCase();
    data.assets=data.assets.filter(a=>Object.values(a).some(val=>String(val).toLowerCase().includes(query)));
    const selected=new Set(data.assets.map(a=>a.id));
    data.records=data.records.filter(r=>selected.has(r.asset));
  }
  if(v.source){
    if(!['updates','wazuh','clamav','restic','adguard'].includes(v.source))throw Error();
    data.records=data.records.filter(r=>r.source===v.source);
  }
  if(v.from||v.to){
    for(const date of [v.from,v.to].filter(Boolean)){
      if(!/^\d{4}-\d\d-\d\d$/.test(date)||new Date(date).toISOString().slice(0,10)!==date)throw Error();
    }
    if(v.from&&v.to&&v.from>v.to)throw Error();
    data.records=data.records.filter(r=>r.at&&(!v.from||r.at.slice(0,10)>=v.from)&&(!v.to||r.at.slice(0,10)<=v.to));
  }
  data.filtered=Boolean(v.source||v.from||v.to||v.asset||v.search);
  const report=assess({...data,format:'cda.fleet.v1'});
  const csv=()=>['demo,asset,score,coverage,freshness',...report.scores.map(s=>
    [report.demo,'asset_'+s.asset,s.score,s.coverage,s.freshness].join(','))].join('\r\n');
  console.log(({html:()=>render(report,v.lang),json:()=>JSON.stringify(report,null,2),
    md:()=>brief(report,v.lang,v.mode),csv})[v.format]());
} catch {
  console.error('Fleet: check options, explicit file approvals, asset IDs, dates and export formats. See docs/FLEET.md');
  process.exitCode=1;
}
