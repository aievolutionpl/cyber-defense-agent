/** Opt-in, session-lifetime monitor of the public CISA KEV catalog.
 * No device identifiers, model calls, target scans, patch execution or persistent scheduling.
 */
export const KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
const MAX_BYTES = 8 * 1024 * 1024;
const CVE = /^CVE-\d{4}-\d{4,12}$/;
export function parseKevCatalog(data) {
  if (!data || !Array.isArray(data.vulnerabilities) || data.vulnerabilities.length < 1 || data.vulnerabilities.length > 20000 || data.count !== data.vulnerabilities.length) throw new Error("INVALID_KEV_CATALOG");
  const ids = new Set();
  for (const item of data.vulnerabilities) {
    if (!item || typeof item.cveID !== "string" || !CVE.test(item.cveID) || ids.has(item.cveID)) throw new Error("INVALID_KEV_CATALOG");
    ids.add(item.cveID);
  }
  return ids;
}
export async function fetchKevCatalog(fetchImpl = globalThis.fetch, signal = AbortSignal.timeout(20000)) {
  const res = await fetchImpl(KEV_URL,{redirect:"error",signal,headers:{accept:"application/json"}});
  if (!res.ok || !res.body) throw new Error("KEV_UNAVAILABLE");
  const reader=res.body.getReader();
  const chunks=[]; let size=0;
  try {
    while (true) {
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>MAX_BYTES)throw new Error("KEV_TOO_LARGE");
      chunks.push(value);
    }
    return parseKevCatalog(JSON.parse(Buffer.concat(chunks,size).toString("utf8")));
  } finally {
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}
export function createKevMonitor({fetchCatalog=fetchKevCatalog, now=Date.now, intervalMs=3600000}={}) {
  let active=false, generation=0, timer=null, controller=null, catalog=null, checkedAt=null, error=null, busy=false;
  const snapshot=()=>({active,busy,checkedAt,error,catalogCount:catalog?.size??null,stale:checkedAt===null||now()-Date.parse(checkedAt)>2*intervalMs||error!==null,intervalMs,source:"CISA KEV",persistent:false});
  async function refresh(expected=generation) {
    if(!active||busy||expected!==generation)return;
    busy=true; controller=new AbortController();
    try {
      const result=await fetchCatalog(globalThis.fetch,AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]));
      if(active&&expected===generation){catalog=result;checkedAt=new Date(now()).toISOString();error=null;}
    } catch {
      if(active&&expected===generation)error="KEV_UNAVAILABLE";
    } finally {
      if(expected===generation){busy=false;controller=null;if(active){timer=setTimeout(()=>{timer=null;void refresh(expected);},intervalMs);timer.unref?.();}}
    }
  }
  function start(consent) {
    if(consent!==true)throw new Error("CONSENT_REQUIRED");
    if(!active){active=true;generation++;void refresh(generation);}
    return snapshot();
  }
  function stop(){active=false;generation++;clearTimeout(timer);timer=null;controller?.abort();controller=null;busy=false;return snapshot();}
  function match(rows) {
    const state=snapshot();
    return { ...state, matches:catalog?rows.filter(row=>row.provenance!=="demo"&&catalog.has(row.id)).map(row=>({id:row.id,source:row.source,observed:row.observed,stale:row.stale})):[] };
  }
  return {start,stop,snapshot,match};
}
