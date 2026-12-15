import { assess } from './fleet-score.js';
import { demo } from './fleet-demo.js';

const limit = 4 * 1024 * 1024;
function check(ok) { if (!ok) throw Error('Invalid fleet report'); }
const count = n => Number.isSafeInteger(n) && n >= 0;

// Only consume fields used in the view. Ignore supplied scores, notes and file paths.
export function preview(data, now = Date.now()) {
  check(data?.format === 'cda.fleet.v1' && typeof data.demo === 'boolean' && typeof data.filtered === 'boolean');
  check(Array.isArray(data.assets) && data.assets.length <= 200 && Array.isArray(data.records) && data.records.length <= 3000);
  const backupDays = data.demo ? 7 : data.backupDays;
  check(Number.isInteger(backupDays) && backupDays >= 1 && backupDays <= 365);
  const ids = new Set(), events = new Set();
  const assets = data.assets.map(({id,name}) => {
    check(typeof id === 'string' && /^[a-z0-9_-]{1,48}$/.test(id) && !ids.has(id));
    check(typeof name === 'string' && name.trim() && name.length <= 100 && !/[\p{Cc}\p{Cf}]/u.test(name));
    ids.add(id);
    return {id,name};
  });
  const records = data.records.map(({asset,source,at,ref,status,level,id,files,detections,completed,errors,requests,blocked,snapshot}) => {
    check(ids.has(asset) && typeof ref === 'string' && (data.demo ? /^demo\/[\w./:-]{1,180}$/.test(ref) : /^[a-f0-9]{64}$/.test(ref)));
    check(at === null || (typeof at === 'string' && Date.parse(at) <= now && new Date(at).toISOString() === at));
    const base = {asset,source,at,ref};
    if (source === 'wazuh') {
      check(typeof id === 'string' && id.length > 0 && id.length <= 100 && !events.has(id));
      events.add(id);
      check(at && count(level) && level <= 16 && ['new','review','acknowledged','resolved','false-positive'].includes(status));
      return {...base,level,status};
    }
    if (source === 'clamav') {
      check(count(files) && count(detections) && count(errors) && typeof completed === 'boolean' && (!completed || !errors));
      return {...base,files,detections,completed};
    }
    if (source === 'restic') {
      check(['failed','incomplete','completed'].includes(status));
      if (status === 'completed') check(typeof snapshot === 'string' && snapshot.length > 0);
      return {...base,status};
    }
    if (source === 'adguard') {
      check(count(requests) && count(blocked) && blocked <= requests);
      return {...base,requests,blocked};
    }
    check(data.demo && source === 'updates' && ['pass','fail'].includes(status));
    return {...base,status};
  });
  return assess({assets,records,backupDays,demo:data.demo,filtered:data.filtered},now);
}

function mount(root) {
  const t = (pl,en) => document.documentElement.lang === 'pl' ? pl : en;
  function add(parent,tag,text='',cls='') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = cls;
    parent.append(node);
    return node;
  }
  add(root,'h2',t('Stan zasobów','Asset health'));
  add(root,'p',t('Otwórz eksport JSON z tools/fleet.mjs. Dane zostają w tej karcie, poza historią i AI.',
    'Open a JSON export from tools/fleet.mjs. Data stays in this tab, outside history and AI.'),'muted');
  const bar = add(root,'div','','fleet-bar');
  const open = add(bar,'button',t('Otwórz JSON','Open JSON'));
  const file = add(bar,'input');
  file.type='file'; file.accept='.json'; file.hidden=true;
  const sample = add(bar,'button',t('Wypróbuj demo','Try demo'));
  const clear = add(bar,'button',t('Wyczyść','Clear'));
  const notice = add(root,'p');
  notice.setAttribute('role','status');
  const content = add(root,'div');
  const names = {updates:t('Aktualizacje','Updates'),malware:'ClamAV',events:'Wazuh',backup:'Restic'};
  const states = {pass:t('Zaliczono','Pass'),fail:t('Problem','Issue'),unknown:t('Brak potwierdzenia','Unverified'),stale:t('Nieaktualne','Stale')};
  const pct = n => n == null ? 'N/A' : n+'%';
  let generation=0;
  function reset() {
    generation++;
    file.value=''; notice.textContent=''; content.replaceChildren(); clear.hidden=true;
  }
  function show(report) {
    clear.hidden=false;
    const rows = report.scores.map((score,i) => ({...score,...report.assets[i],issue:score.checks.some(c=>c.status==='fail')}));
    rows.sort((a,b)=>Number(b.issue)-Number(a.issue));
    notice.textContent = [report.demo?'DEMO':t('Lokalny eksport','Local export'),report.filtered?t('Wycinek danych','Filtered subset'):'',
      t('Zasoby','Assets')+' '+rows.length,t('Z problemami','With issues')+' '+rows.filter(r=>r.issue).length].filter(Boolean).join(' · ');
    add(content,'p',t('Ocena dotyczy rozstrzygniętych kontroli. Pokrycie liczymy z czterech. Restic potwierdza tylko zapis kopii, bez testu odtworzenia.',
      'Posture uses conclusive checks. Coverage is out of four. Restic only indicates snapshot creation. Restore is unverified.'),'muted');
    const controls=add(content,'div','','fleet-bar');
    const search=add(controls,'input'); search.type='search'; search.placeholder=t('Nazwa lub ID','Name or ID');
    search.setAttribute('aria-label',search.placeholder);
    const filter=add(controls,'select'); filter.setAttribute('aria-label',t('Stan zasobu','Asset status'));
    for (const [value,label] of [['all',t('Wszystkie','All')],['fail',states.fail],['stale',states.stale],['unknown',states.unknown]]) add(filter,'option',label).value=value;
    filter.value='all';
    const list=add(content,'div','','fleet-list');
    function draw() {
      list.replaceChildren();
      for (const r of rows) {
        if (!(r.name+' '+r.id).toLowerCase().includes(search.value.trim().toLowerCase())) continue;
        if (filter.value!=='all' && !r.checks.some(c=>c.status===filter.value)) continue;
        const item=add(list,'details');
        const head=add(item,'summary');
        add(head,'strong',r.name+(r.issue?' · '+states.fail:''),r.issue?'issue':'');
        add(head,'span',t('Ocena ','Posture ')+pct(r.score)+' · '+t('Pokrycie ','Coverage ')+pct(r.coverage)+' · '+t('Świeżość ','Freshness ')+pct(r.freshness));
        add(item,'small','ID · '+r.id);
        for (const c of r.checks) add(item,'p',[names[c.name],states[c.status],c.at,c.ref?.slice(0,12)].filter(Boolean).join(' · '),c.status==='fail'?'issue':'');
        const dns=report.records.find(e=>e.source==='adguard' && e.asset===r.id);
        if(dns) add(item,'p','AdGuard Home · '+dns.blocked+' / '+dns.requests+t(' zapytań zablokowanych',' requests blocked')+' · '+(dns.at||t('Bez daty','Undated')));
      }
      if (!list.childElementCount) add(list,'p',t('Brak pasujących zasobów','No matching assets'));
    }
    search.oninput=filter.onchange=draw;
    draw();
  }
  reset();
  open.onclick=()=>file.click();
  clear.onclick=()=>{reset();open.focus()};
  sample.onclick=()=>{reset();show(preview({...demo(),filtered:false,format:'cda.fleet.v1'}))};
  file.onchange=async()=>{
    const chosen=file.files[0];
    if (!chosen) return;
    reset();
    const turn=generation;
    clear.hidden=false;
    try {
      check(chosen.size<=limit);
      const raw=await chosen.text();
      if (turn===generation) show(preview(JSON.parse(raw)));
    } catch {
      if (turn===generation) {
        reset();
        notice.textContent=t('Wybierz prawidłowy eksport cda.fleet.v1 do 4 MiB.','Choose a valid cda.fleet.v1 export up to 4 MiB.');
      }
    }
  };
}
if (typeof document !== 'undefined') mount(document.getElementById('fleet'));
