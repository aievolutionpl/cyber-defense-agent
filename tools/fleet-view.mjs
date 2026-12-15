import { createHash } from 'node:crypto';

const style = `
*{box-sizing:border-box}
body{margin:0;background:#101214;color:#f3f5f7;font:16px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:1220px;margin:auto;padding:clamp(12px,4vw,56px)}
header,.line,nav{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
header{border-bottom:1px solid #363b40;padding-bottom:18px;font-size:14px}
strong,a,mark{color:#bafd72}mark{background:#25381e;padding:4px 9px}
h1{font-size:clamp(30px,5vw,54px);line-height:1.1;letter-spacing:-.04em;margin:34px 0 8px}
p,small,dt,footer{color:#b5bfc7}p{margin:6px 0 18px}
section,.scores,.facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
section{margin:24px 0}section div,details{background:#191d20;border:1px solid #343b41;border-radius:12px}
section div{padding:16px}section b{display:block;font-size:32px;font-weight:550;font-variant-numeric:tabular-nums}
nav{justify-content:start;margin-bottom:16px}a{padding:6px 12px;border:1px solid #495159;border-radius:30px;text-decoration:none}
a:hover,summary:hover{background:#272d30}:focus-visible{outline:3px solid #bafd72;outline-offset:2px}
details{margin:10px 0}summary{cursor:pointer;padding:16px;border-radius:12px}
summary::marker{color:#bafd72}summary b{font-size:18px}.scores{margin-top:12px}
meter{display:block;width:100%;height:12px;accent-color:#bafd72}meter::-webkit-meter-optimum-value{background:#bafd72}
article{padding:0 16px 16px}article>div,li,footer{border-top:1px solid #394046;padding-top:12px}
ul{padding:0;list-style:none}li{margin-top:14px}.facts{grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));margin:10px 0}
dd{margin:0}code{font-size:13px;color:#c6cfd6}em{font-style:normal;color:#ffb78f}
main:has(#risk:target) details:not(.risk),main:has(#gaps:target) details:not(.gaps){display:none}
a:target{background:#bafd72;color:#101214}footer{margin-top:28px;font-size:14px}
@media(max-width:640px){section,.scores{grid-template-columns:1fr}section div{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px}section b{font-size:22px}}
@media print{body,body *{background:white!important;color:black!important}nav{display:none}main{padding:0}main details[class]{display:block!important}details::details-content{content-visibility:visible!important;display:block!important}li,summary{break-inside:avoid}}
`;
const digest = createHash('sha256').update(style).digest('base64');
const esc = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

const fields = {
  wazuh: ['rule','level','severity','status','notes','id'],
  clamav: ['files','detections','errors','completed','databaseVersion'],
  restic: ['status','files','snapshot'],
  adguard: ['requests','blocked','phishing','parental'],
  updates: ['status']
};
const names = {wazuh:'Wazuh',clamav:'ClamAV',restic:'Restic',adguard:'AdGuard Home'};
const labels = {
  rule:'Reguła',level:'Poziom',severity:'Waga',status:'Status',notes:'Notatki',id:'ID',
  files:'Pliki',detections:'Wykrycia',errors:'Błędy',completed:'Ukończono',databaseVersion:'Wersja bazy',
  snapshot:'Migawka',requests:'Zapytania',blocked:'Zablokowane',phishing:'Phishing',parental:'Kontrola rodzicielska',
  updates:'Aktualizacje',malware:'Złośliwe oprogramowanie',backup:'Kopie zapasowe',events:'Zdarzenia',
  pass:'W normie',fail:'Problem',stale:'Nieaktualne',unknown:'Brak danych',failed:'Błąd',incomplete:'Nieukończono',
  low:'Niska',medium:'Średnia',high:'Wysoka',critical:'Krytyczna',new:'Nowe',resolved:'Rozwiązane',
  acknowledged:'Przyjęte', review:'W analizie','under review':'W analizie','false positive':'Fałszywy alarm',os:'System',project:'Projekt',
  laptop:'Laptop', desktop:'Komputer', server:'Serwer', website:'Strona WWW', agent:'Agent AI'
};

export function render(data, lang='pl') {
  const pl = lang !== 'en';
  const t = (a,b) => pl ? a : b;
  const label = key => pl && Object.hasOwn(labels,key) ? labels[key] :
    esc(String(key).replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase()));
  function value(v) {
    if (v == null || v === '') return label('unknown');
    if (typeof v === 'boolean') return v ? t('Tak','Yes') : t('Nie','No');
    return esc(v);
  }
  const facts = (obj,keys) => '<dl class="facts">'+keys.map(k =>
    `<div><dt>${label(k)}</dt><dd>${['severity','status'].includes(k) && obj[k] ?
      label(String(obj[k]).toLowerCase().replace(/[_-]/g,' ')) : value(obj[k])}</dd></div>`).join('')+'</dl>';
  const history = new Map(data.assets.map(a=>[a.id,[]]));
  for (const r of data.records) history.get(r.asset)?.push(r);
  const scores = new Map(data.scores.map(s=>[s.asset,s]));
  const metrics = {score:t('Ocena','Posture'),coverage:t('Pokrycie','Coverage'),freshness:t('Świeżość danych','Freshness')};
  const meter = (s,k) => {
    const n = s?.[k];
    return `<div>${metrics[k]} · ${Number.isFinite(n) && n>=0 && n<=100 ?
      `<b>${n}%</b><meter aria-label="${metrics[k]}" max="100" value="${n}"></meter>` : label('unknown')}</div>`;
  };
  function event(r) {
    const supported = Object.hasOwn(fields,r.source);
    const name = Object.hasOwn(names,r.source) ? names[r.source] : label(r.source);
    return `<li><div class="line"><b>${name}</b><time>${value(r.at)}</time></div>
      ${supported ? facts(r,fields[r.source]) : ''}<code>${t('Źródło','Reference')} · ${value(r.ref)}</code></li>`;
  }
  let risk = 0, gaps = 0;
  const rows = data.assets.map(a=>{
    const s = scores.get(a.id);
    const checks = s?.checks ?? [];
    const failed = checks.some(c=>c.status==='fail');
    const missing = !checks.length || checks.some(c=>['unknown','stale'].includes(c.status));
    if (failed) risk++;
    if (missing) gaps++;
    const records = history.get(a.id).sort((a,b)=>String(b.at??'').localeCompare(String(a.at??'')));
    return `<details class="${failed?'risk':''} ${missing?'gaps':''}">
      <summary><b>${value(a.name)}</b> · ${label(a.category)} ${failed?`<em> / ${label('fail')}</em>`:''}
        <div class="scores">${Object.keys(metrics).map(k=>meter(s,k)).join('')}</div></summary>
      <article>${facts(a,['id','os','project','notes'])}
      <div>${checks.map(c=>`<p>${label(c.name)} · <b>${label(c.status)}</b></p>`).join('')}</div>
      <h3>${t('Historia','History')} · ${records.length}</h3>
      ${records.length?`<ul>${records.map(event).join('')}</ul>`:t('Brak przypisanych raportów.','No associated reports.')}</article></details>`;
  }).join('');
  const title = t('Bezpieczeństwo zasobów','Asset security');
  const all = t('Zasoby','Assets'), issues = t('Z problemami','With failures'), missing = t('Luki w danych','Evidence gaps');
  return `<!doctype html><html lang="${t('pl','en')}"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${digest}'; base-uri 'none'; form-action 'none'">
    <meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${style}</style></head>
    <body><main><header><strong>◈ Cyber Defense Agent</strong> AI Evolution Polska
      ${data.demo?`<mark>DEMO · ${t('Dane syntetyczne','Synthetic data')}</mark>`:''}</header>
    <h1>${title}</h1><p>${t('Raport historyczny. Rozwiń zasób, aby sprawdzić wyniki i źródła.','Historical report. Expand an asset to inspect checks and sources.')}</p>
    ${data.filtered?'<mark>'+t('Wyniki tylko dla wybranego zakresu','Scores reflect the filtered scope only')+'</mark>':''}
    <section><div>${all}<b>${data.assets.length}</b></div><div>${issues}<b>${risk}</b></div><div>${missing}<b>${gaps}</b></div></section>
    <nav><a id="all" href="#all">${t('Wszystkie','All')}</a>${risk?`<a id="risk" href="#risk">${issues}</a>`:''}
      ${gaps?`<a id="gaps" href="#gaps">${missing}</a>`:''}</nav>
    ${rows || t('Dodaj zasób do rejestru.','Add an asset to the registry.')}
    <aside><h2>${t('Integracje offline','Offline integrations')}</h2>
    ${(data.integrations??[]).map(i=>`<p><b>${value(i.source)}</b> · ${i.status==='disabled'?t('Wyłączono','Disabled'):t('Tylko import','Import only')} · ${t('Ostatni import','Last import')} ${value(i.lastImport)}</p>`).join('')}
    <small>${t('Bez synchronizacji. Portmaster, KeePassXC i Cryptomator są w planach.','No sync. Portmaster, KeePassXC and Cryptomator are planned.')}</small></aside>
    <footer>${t('Sprawdź źródła i daty. Uzupełnij brakujące dane i powtórz ocenę. Wykonanie kopii nie potwierdza możliwości odtworzenia.','Verify sources and dates. Refresh missing evidence and reassess. A completed backup does not verify recovery.')}</footer>
    </main></body></html>`;
}
