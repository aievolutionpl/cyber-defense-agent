/** Trusted, built-in modules only. Manifests declare capabilities; the runner validates
 * consent before invoking existing hardened adapters. No dynamic plugin loading or sandbox claim.
 */
import crypto from "node:crypto";
import path from "node:path";
import { authorized } from "./scope.mjs";
import { writeStateFile } from "./safe-write.mjs";
import { review, importScan, retest } from "./engine.mjs";
import { collectInventory, depsInventory } from "./inventory.mjs";
import { checkAdvisories } from "./advisories.mjs";
import { checkWebsite, parseTarget } from "./web.mjs";
import { collectPosture } from "./posture.mjs";
import { reviewUpdates } from "./updates.mjs";

const define=(id,category,permissions,inputs,output,run)=>Object.freeze({
 manifest:Object.freeze({id,category,version:1,permissions:Object.freeze(permissions),inputs:Object.freeze(inputs),output}),run
});
const modules=Object.freeze({
 review:define("review","code",["approved-files"],["scope"],"cda.report.v1",c=>review(c.scope)),
 import:define("import","code",["approved-files"],["scope","input","format"],"cda.report.v1",c=>importScan(c.scope,c.input,{format:c.format})),
 retest:define("retest","code",["approved-files"],["scope","before","after"],"cda.retest.v1",c=>retest(c.scope,c.before,c.after)),
 deps:define("deps","dependencies",["approved-files"],["scope","input"],"cda.inventory.v1",c=>depsInventory(c.scope,c.input)),
 updates:define("updates","software",["approved-files"],["scope","input"],"cda.update-plan.v1",c=>reviewUpdates(c.scope,c.input)),
 inventory:define("inventory","host",["local-inventory","fixed-os-processes"],[],"cda.inventory.v1",c=>collectInventory({consent:c.consent===true})),
 posture:define("posture","host",["local-inventory","fixed-os-processes","optional-vendor-network"],["online"],"cda.posture.v1",c=>collectPosture({consent:c.consent===true,online:c.online===true})),
 advisories:define("advisories","software",["package-disclosure"],["inventory"],"cda.advisories.v1",c=>checkAdvisories(c.inventory,{consent:c.consent===true})),
 web:define("web","website",["authorized-public-web","optional-public-dns"],["url","dns"],"cda.web.v1",c=>checkWebsite(c.url,{consent:c.consent===true,dns:c.dns===true}))
});
export function listModules(){
 return Object.values(modules).map(({manifest})=>({...manifest,permissions:[...manifest.permissions],inputs:[...manifest.inputs]}));
}
export function modulePolicy(id,ctx={}){
 if(!Object.hasOwn(modules,id))throw Error("UNKNOWN_MODULE");
 const m=modules[id].manifest;
 if(m.permissions.includes("approved-files")){
  if(!ctx.scope)throw Error("SCOPE_NOT_APPROVED");
  authorized(ctx.scope);
 }
 if(m.permissions.some(p=>["local-inventory","package-disclosure","authorized-public-web"].includes(p))&&ctx.consent!==true)throw Error(id==="web"?"EXPLICIT_AUTHORIZATION_REQUIRED":"CONSENT_REQUIRED");
 if(id==="web")parseTarget(ctx.url);
 // Fixed destinations of the existing advisory adapter; OS vendor endpoints are controlled
 // by the platform's own tools and not represented as an enforced network allowlist.
 const network=id==="advisories"?{hosts:["api.osv.dev","www.cisa.gov"],kind:"fixed-advisory-services"}:id==="web"?{hosts:[parseTarget(ctx.url).hostname],kind:ctx.dns===true?"public-web-and-dns":"public-web"}:id==="posture"&&ctx.online===true?{hosts:[],kind:"vendor-managed"}:{hosts:[],kind:"none"};
 return {manifest:m,network};
}
const digest=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
const event=(data,previous=null)=>{const record={...data,previous};return {...record,hash:digest(record)};};
export function verifyRunJournal(records){
 if(!Array.isArray(records)||records.length<1||records.length>2)return false;
 let previous=null;
 for(const row of records){
  if(!row||typeof row!=="object")return false;
  const {hash,...record}=row;
  if(record.previous!==previous||hash!==digest(record))return false;
  previous=hash;
 }
 return true;
}
export async function runModule(id,ctx={}, {rootDir}={}){
 const runId=crypto.randomUUID();
 const file=rootDir?path.join(rootDir,".cda","audit",runId+".json"):null;
 const records=[];
 // No raw URLs, file names, credentials, evidence, user questions or reports in audit events.
 const scopeHash=ctx.scope?digest({root:ctx.scope.root,files:ctx.scope.files,approval:ctx.scope.approval}):ctx.url?digest(String(ctx.url)):null;
 const base={format:"cda.module-run.v1",runId,module:id,actor:"local-operator",scopeHash};
 function append(state){
  records.push(event({...base,state,at:new Date().toISOString()},records.at(-1)?.hash??null));
  if(file)writeStateFile(rootDir,file,JSON.stringify(records,null,2)+"\n");
 }
 try{modulePolicy(id,ctx);}catch(error){append("denied");throw error;}
 append("authorized");
 try{
  const report=await modules[id].run(ctx);
  if(report?.format!==modules[id].manifest.output)throw Error("INVALID_MODULE_OUTPUT");
  append("completed");
  return report;
 }catch(error){if(records.length===1)append("failed");throw error;}
}
