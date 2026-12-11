/** Transitional normalized findings projection. Stored reports remain authoritative;
 * no destructive migration, automatic remediation claim or cross-asset deduplication.
 */
import { createHash } from "node:crypto";
import { collect } from "./visual.mjs";
import { redact } from "./redact.mjs";
export const FINDING_FORMAT="cda.finding.v2";
const hash=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const clean=(value,max)=>redact(String(value??""),Infinity).replace(/[\u0000-\u001f\u007f]/g," ").slice(0,max);
const priorities=["P0","P1","P2","P3","IDEA"];
const supported=new Set(["cda.report.v1","cda.retest.v1","cda.advisories.v1","cda.web.v1","cda.posture.v1","cda.inventory.v1","cda.update-plan.v1","cda.expert.v1"]);
export function normalizeReport(name,report){
 if(!/^[a-zA-Z0-9_-]{1,64}$/.test(name)||!report||!supported.has(report.format))return [];
 const timestamp=report.updatedAt??report.createdAt??report.observedAt;
 const observedAt=typeof timestamp==="string"&&Number.isFinite(Date.parse(timestamp))?new Date(timestamp).toISOString():null;
 const projected=collect([[name,report]]).findings;
 return projected.slice(0,2000).map((f,index)=>{
  const basis=report.format==="cda.expert.v1"?"model-judgment":report.format==="cda.update-plan.v1"?"operator-reported":report.format==="cda.advisories.v1"?"advisory-match":report.format==="cda.report.v1"&&report.source!=="local-review"?"imported-scanner":"tool-observation";
  // Only previously supported local code rule+file correlation is carried forward.
  const correlationKey=report.format==="cda.report.v1"&&report.source==="local-review"&&f.ref?hash(f.ref):null;
  return {format:FINDING_FORMAT,id:hash([name,report.format,observedAt,f.loc??null,index,f.title]),source:{report:name,format:report.format,observedAt,provenance:report.demo===true||/^(?:demo(?:-|$)|run-demo-)/.test(name)?"demo":"unclassified"},priority:priorities.includes(f.priority)?f.priority:"P3",category:clean(f.area,40)||"other",title:clean(f.title,240),remediation:clean(f.fix,600),verification:clean(f.verify,300),basis,status:"observed",correlationKey,evidenceRef:{report:name,digest:hash([f.evidence??"",f.loc??null])}};
 });
}
export function projectFindings(named,{limit=1000}={}){
 const max=Math.min(2000,Math.max(1,Number.isInteger(limit)?limit:1000));
 const findings=[];let truncated=named.length>200;const invalidReports=[];
 for(const [name,report] of named.slice(0,200)){
  let rows;
  try{rows=normalizeReport(name,report);}catch{invalidReports.push(name);continue;}
  if(rows.length>=400||findings.length+rows.length>max)truncated=true;
  findings.push(...rows.slice(0,Math.max(0,max-findings.length)));
  if(findings.length>=max){truncated=true;break;}
 }
 return {format:"cda.findings.v2",findings,truncated,invalidReports,sourceLimit:200,limits:["Read-only projection of saved reports; not live coverage.","Observation status is not a verified remediation state; consult the original retest.","No identity correlation across machines without a stable approved asset identity."]};
}

/** Bounded history for local code rules only, using recorded observations and saved retests.
 * Missing observations never close a finding. No association between unidentified hosts.
 */
export function projectLocalHistory(named){
 const groups=new Map();let truncated=named.length>200;
 const time=r=>{const t=r.updatedAt??r.createdAt??r.observedAt;return typeof t==="string"&&Number.isFinite(Date.parse(t))?new Date(t).toISOString():null;};
 const eligible=(name,r)=>r&&r.demo!==true&&!/^(?:demo(?:-|$)|run-demo-)/.test(name)&&/^[a-f0-9]{64}$/.test(r.scope?.rootKey??"");
 for(const [name,r] of named.slice(0,200)){
  if(!eligible(name,r)||r.format!=="cda.report.v1"||r.source!=="local-review"||!Array.isArray(r.findings))continue;
  const at=time(r);if(!at)continue;
  if(r.findings.length>2000)truncated=true;
  for(const f of r.findings.slice(0,2000)){
   if(typeof f?.ruleId!=="string"||typeof f?.path!=="string")continue;
   const key=hash(`${r.scope.rootKey}:${f.ruleId}:${f.path}`);
   let group=groups.get(key);
   if(!group){if(groups.size>=2000){truncated=true;continue;}group={correlationKey:key,firstSeen:at,lastSeen:at,observations:0,lastConfirmedRetest:null,lastInconclusiveRetest:null};groups.set(key,group);}
   if(at<group.firstSeen)group.firstSeen=at;
   if(at>group.lastSeen)group.lastSeen=at;
   group.observations++;
  }
 }
 for(const [name,r] of named.slice(0,200)){
  if(!eligible(name,r)||r.format!=="cda.retest.v1"||!Array.isArray(r.results))continue;
  const at=time(r);if(!at)continue;
  if(r.results.length>2000)truncated=true;
  for(const f of r.results.slice(0,2000)){
   if(typeof f?.ruleId!=="string"||typeof f?.path!=="string")continue;
   const group=groups.get(hash(`${r.scope.rootKey}:${f.ruleId}:${f.path}`));if(!group||at<=group.firstSeen)continue;
   if(f.status==="confirmed_fixed"&&(!group.lastConfirmedRetest||at>group.lastConfirmedRetest))group.lastConfirmedRetest=at;
   if(f.status==="insufficient_data"&&(!group.lastInconclusiveRetest||at>group.lastInconclusiveRetest))group.lastInconclusiveRetest=at;
   if(f.status==="still_present"&&at>group.lastSeen)group.lastSeen=at;
  }
 }
 const findings=[...groups.values()].map(g=>({...g,status:g.lastInconclusiveRetest&&g.lastInconclusiveRetest>g.lastSeen&&(!g.lastConfirmedRetest||g.lastInconclusiveRetest>=g.lastConfirmedRetest)?"insufficient_data":g.lastConfirmedRetest&&g.lastConfirmedRetest>g.lastSeen?"confirmed_in_saved_retest":g.lastConfirmedRetest&&g.lastSeen>g.lastConfirmedRetest?"reopened":"observed"}));
 return {format:"cda.finding-history.v1",findings,truncated,sourceLimit:200,scope:"local-code-only",live:false};
}
