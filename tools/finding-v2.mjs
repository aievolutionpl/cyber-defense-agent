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
  if(findings.length+rows.length>max)truncated=true;
  findings.push(...rows.slice(0,Math.max(0,max-findings.length)));
  if(findings.length>=max){truncated=true;break;}
 }
 return {format:"cda.findings.v2",findings,truncated,invalidReports,sourceLimit:200,limits:["Read-only projection of saved reports; not live coverage.","Observation status is not a verified remediation state; consult the original retest.","No identity correlation across machines without a stable approved asset identity."]};
}
