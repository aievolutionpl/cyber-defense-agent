/** Public web transport. DNS is checked before a connection and the socket uses only the
 * validated address, not a second DNS lookup. No proxy, credentials, automatic redirects or
 * user-supplied executable. Conservative public-address policy (not an egress firewall).
 */
import net from "node:net";
import http from "node:http";
import https from "node:https";
import dns from "node:dns/promises";
import { Readable } from "node:stream";
import { deny } from "./scope.mjs";

const blocked4=new net.BlockList();
for(const [ip,bits] of [["0.0.0.0",8],["10.0.0.0",8],["100.64.0.0",10],["127.0.0.0",8],["169.254.0.0",16],["172.16.0.0",12],["192.0.0.0",24],["192.0.2.0",24],["192.88.99.0",24],["192.168.0.0",16],["198.18.0.0",15],["198.51.100.0",24],["203.0.113.0",24],["224.0.0.0",3],["168.63.129.16",32]])blocked4.addSubnet(ip,bits,"ipv4");
const global6=new net.BlockList();
global6.addSubnet("2000::",3,"ipv6");
const blocked6=new net.BlockList();
for(const [ip,bits] of [["2001::",23],["2001:db8::",32],["2002::",16],["3fff::",20]])blocked6.addSubnet(ip,bits,"ipv6");
export const hostnameOf = value => String(value).replace(/^\[|\]$/g,"").toLowerCase().replace(/\.$/,"");
export function isPublicAddress(address){
 const version=net.isIP(address);
 if(version===4)return !blocked4.check(address,"ipv4");
 if(version===6)return !address.includes("%")&&global6.check(address,"ipv6")&&!blocked6.check(address,"ipv6");
 return false;
}
export function assertPublicHost(value){
 const host=hostnameOf(value);
 if(!host||(!net.isIP(host)&&(!host.includes(".")||/(?:^|\.)(?:localhost|local|internal|lan|home|corp|onion|invalid|home\.arpa)$/.test(host))))deny("WEB_PRIVATE_TARGET_BLOCKED");
 if(net.isIP(host)&&!isPublicAddress(host))deny("WEB_PRIVATE_TARGET_BLOCKED");
 return host;
}
export async function resolvePublicHost(host,{lookup=dns.lookup}={}){
 host=assertPublicHost(host);
 if(net.isIP(host))return {address:host,family:net.isIP(host)};
 let timer;
 try{
  const records=await Promise.race([lookup(host,{all:true,verbatim:true}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("WEB_DNS_TIMEOUT")),5000);timer.unref?.();})]);
  if(!Array.isArray(records)||!records.length||records.some(r=>!isPublicAddress(r.address)||net.isIP(r.address)!==r.family))deny("WEB_PRIVATE_TARGET_BLOCKED");
  return records[0];
 }finally{clearTimeout(timer);}
}
export function pinnedLookup(record){
 return (_host,options,callback)=>{
  if(typeof options==="function"){callback=options;options={};}
  if(options?.all)callback(null,[record]);else callback(null,record.address,record.family);
 };
}
export function assertWebRedirect(start,next){
 assertPublicHost(next.hostname);
 if(next.username||next.password||!["http:","https:"].includes(next.protocol)||hostnameOf(start.hostname)!==hostnameOf(next.hostname)||start.port!==next.port)deny("WEB_REDIRECT_OUTSIDE_SCOPE");
 if(start.protocol==="https:"&&next.protocol==="http:")deny("WEB_REDIRECT_OUTSIDE_SCOPE");
}
export async function publicWebFetch(value,{headers={},signal}={}){
 const url=new URL(value);
 if(url.username||url.password||!["http:","https:"].includes(url.protocol))throw new Error("INVALID_URL");
 const host=assertPublicHost(url.hostname), record=await resolvePublicHost(host);
 const timeout=signal||AbortSignal.timeout(20000);
 return new Promise((resolve,reject)=>{
  const transport=url.protocol==="https:"?https:http;
  const req=transport.request({hostname:host,port:url.port||undefined,path:url.pathname+url.search,method:"GET",headers:{...headers,"accept-encoding":"identity"},lookup:pinnedLookup(record),family:record.family,autoSelectFamily:false,agent:false,signal:timeout},res=>{
   try {
   const hs=new Headers();
   for(let i=0;i<res.rawHeaders.length;i+=2)hs.append(res.rawHeaders[i],res.rawHeaders[i+1]);
   const status=res.statusCode||502;
   if(status<200||status>599){res.destroy();reject(new Error("TARGET_UNREACHABLE"));return;}
   // No content decompression: refuse compressed bodies rather than processing unbounded data.
   const encoding=hs.get("content-encoding");
   const noBody=[204,205,304].includes(status)||Boolean(encoding&&encoding.toLowerCase()!=="identity");
   if(noBody)res.destroy();
   resolve(new Response(noBody?null:Readable.toWeb(res),{status,headers:hs}));
   } catch (error) { res.destroy(); reject(error); }
  });
  req.on("error",reject);req.end();
 });
}
