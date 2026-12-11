(() => {
"use strict";
const pl=document.documentElement.lang==="pl", t=(a,b)=>pl?a:b, $=id=>document.getElementById(id);
const labels={eyebrow:t("OPERACJE BEZPIECZEŃSTWA","SECURITY OPERATIONS"),title:"Command Center",subtitle:t("Centrum pracy oparte na dowodach","Evidence-first security workspace"),refresh:t("Odśwież","Refresh"),radarHeading:"Threat Radar",workHeading:t("Działania operatora","Operator actions"),workText:t("Uruchom zatwierdzony audyt lub omów wyniki z agentem w istniejącym panelu.","Run an approved review or discuss findings with the agent in the existing workspace."),openAudit:t("Otwórz panel audytów","Open existing workspace"),scopeNote:t("Ten widok nie uruchamia skanów, nie wysyła danych i nie instaluje aktualizacji.","This view does not start scans, transmit data or install updates."),openRadar:t("Zobacz podatności","View advisories"),assetHeading:t("Zapisane dowody","Evidence snapshots"),assetNote:t("Raporty to migawki, nie liczba unikalnych urządzeń. Pochodzenie nieoznaczonych raportów pozostaje nieznane.","Reports are snapshots, not unique devices. Unlabelled reports have unknown provenance."),advisoryHeading:t("Zapisane obserwacje CVE","Saved CVE observations"),advisoryNote:t("Historyczne dopasowania z audytów OSV/KEV, nie strumień ataków. Brak wyniku nie oznacza bezpieczeństwa.","Historical matches from OSV/KEV audits, not an attack stream. No result does not mean safe."),patchHeading:t("Zapisane aktualizacje","Update observations"),patchNote:t("Liczby dotyczą poszczególnych raportów, mogą się powtarzać. Nie są kolejką wdrożeń.","Counts are per report and may overlap. They are not a deployment queue.")};
for(const [k,v] of Object.entries(labels)) $(k).textContent=v;
const moreLabels={
  demoLabel:t("Pokaż również demo","Include demo reports"),launchEyebrow:t("TWÓJ NASTĘPNY KROK","YOUR NEXT MOVE"),
  launchHeading:t("Zacznij od bezpiecznego audytu.","Start with a safe review."),
  launchText:t("Nie potrzebujesz klucza API. Wybierz demo, komputer, kod lub własną stronę.","No API key required. Choose demo, computer, code or your own website."),
  launchButton:t("Rozpocznij","Get started"),startHeading:t("Wybierz pierwszy audyt","Choose your first review"),
  startNote:t("Otworzymy formularz istniejącego audytu. Nic nie uruchomi się automatycznie.","Open the existing review form. Nothing starts automatically."),
  flowHeading:t("Jak działa Cyber Defense","How Cyber Defense works"),
  flowNote:t("Model AI doradza. Odczyt, wysyłanie danych i naprawy podlegają odrębnym zgodom.","AI advises. Reading, sending data and remediation have separate approval boundaries."),
  searchLabel:t("Znajdź CVE lub źródło","Find CVE or source"),monitorTitle:t("Publiczny katalog zagrożeń","Public threat feed"),monitorNote:t("Opcjonalnie pobieraj publiczny katalog CISA KEV co godzinę, tylko podczas działania lokalnego serwera. Nie wysyłamy listy urządzeń ani CVE. Dopasowania dotyczą maks. 300 zapisanych obserwacji, nie bieżącego stanu urządzeń.","Optionally download the public CISA KEV catalogue hourly while the local server runs. No device inventory or CVE list is sent. Matches cover up to 300 saved observations, not current device state."),monitorConsentLabel:t("Zgadzam się na połączenia z CISA.gov w tej sesji","I approve connections to CISA.gov during this session"),monitorStart:t("Włącz monitoring katalogu","Start catalogue monitor"),monitorStop:t("Zatrzymaj","Stop")
};
for(const [k,v] of Object.entries(moreLabels)) $(k).textContent=v;
const token=document.querySelector('meta[name="cda-token"]').content;
const navLabels={start:t("Pierwsze kroki","Get started"),overview:t("Przegląd","Overview"),assets:t("Zasoby i dowody","Evidence & assets"),radar:"Threat Radar",patches:t("Aktualizacje","Patch Management")};
document.querySelectorAll("nav button[data-view]").forEach(b=>b.textContent=navLabels[b.dataset.view]);
const navLinks=document.querySelectorAll("nav a:not(#setupLink)");$("setupLink").textContent=t("Podłącz AI","Connect AI");navLinks[0].textContent=t("Audyt i ustalenia ↗","Audit & findings ↗");navLinks[1].textContent=t("Agent AI i projekty ↗","AI Analyst & projects ↗");
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const when=x=>x?new Date(x).toLocaleString(pl?"pl-PL":"en-GB"):t("Nieznana data","Unknown date");
function select(view){if(!Object.hasOwn(navLabels,view))return;document.querySelectorAll(".view").forEach(s=>s.hidden=s.id!==view);document.querySelectorAll("nav button").forEach(b=>b.dataset.view===view?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>select(b.dataset.view)));
const missions=[
 ["demo",t("DEMO · BEZ DOSTĘPU DO TWOICH PLIKÓW","DEMO · NO ACCESS TO YOUR FILES"),t("Poznaj system","Explore the system"),t("Przykładowy projekt, raport, poprawka i retest.","Sample project, report, fix and retest.")],
 ["pc",t("LOKALNY ODCZYT","LOCAL READ"),t("Sprawdź komputer","Review this computer"),t("Inwentaryzacja programów; sprawdzanie baz podatności wymaga dodatkowej zgody.","Software inventory; advisory lookup needs separate consent.")],
 ["project",t("ZATWIERDZONE PLIKI","APPROVED FILES"),t("Sprawdź kod","Review code"),t("Wybierz dokładny katalog i listę plików. Bez uruchamiania kodu projektu.","Choose the exact directory and file list. No target code execution.")],
 ["web",t("AUTORYZOWANY ADRES","AUTHORIZED URL"),t("Sprawdź stronę WWW","Review a website"),t("Pasywny przegląd zabezpieczeń własnej strony.","Passive review of a website you are authorized to check.")]
];
for(const [id,tag,title,body] of missions){const card=el("article",undefined,"card mission");const a=el("a",t("Wybierz audyt →","Choose review →"),"button");a.href="/workspace?lang="+(pl?"pl":"en")+"&mission="+id;card.append(el("span",tag,"tag"),el("h3",title),el("p",body),a);$("missionCards").append(card);}
for(const step of [t("Wybierz zakres","Choose scope"),t("Zatwierdź odczyt","Approve access"),t("Przejrzyj dowody","Review evidence"),t("Napraw i zweryfikuj","Fix and verify")])$("flowSteps").append(el("li",step));
function metric(label,value){const x=el("div",undefined,"metric");x.append(el("strong",String(value)),el("span",label));return x;}
function entry(title,detail,flag,risk=false){const x=el("div",undefined,"entry"),left=el("div");left.append(el("strong",title),el("small",detail));x.append(left,el("span",flag,risk?"flag risk":"flag"));return x;}
function list(id,rows){$(id).replaceChildren(...(rows.length?rows:[el("p",t("Brak zapisanych danych. Uruchom zatwierdzony audyt.","No stored data. Run an approved review."),"muted")]));}
let latest=null;
function render(d){
latest=d;
renderMonitor(d.monitor);
$("notice").textContent=t("TRYB LOKALNY · maks. 200 raportów · brak monitoringu na żywo","LOCAL MODE · max. 200 reports · no live monitoring") + " · " + (d.includeDemo?t("demo włączone","demo included"):t("pominięte oznaczone demo: ","labelled demos excluded: ")+d.demoExcluded);
$("metrics").replaceChildren(metric(t("Migawki dowodów","Evidence snapshots"),d.snapshots.length),metric(t("Obserwacje CVE","CVE observations"),d.radarTotal+(d.radarTruncated?"+*":"")),metric(t("Raporty aktualizacji","Update reports"),d.patches.length),metric(t("Nieaktualne / bez daty","Stale / undated"),d.snapshots.filter(x=>x.stale).length));
$("radarSummary").textContent=t("Zapisane obserwacje CVE: ","Saved CVE observations: ")+d.radarTotal+". "+t("Radar jest ilustracją, nie widokiem sieci.","Radar is illustrative, not network telemetry.")+(d.radarTruncated?" "+t("Lista ograniczona do 300 obserwacji; dane mogą być niepełne.","List limited to 300 observations; data may be incomplete."):"");
const kinds={code:t("Kod","Code"),retest:"Retest",inventory:t("Inwentaryzacja","Inventory"),website:t("Strona WWW","Website"),host:t("Komputer","Host"),advisory:t("Podatności","Advisories"),patch:t("Aktualizacje","Updates"),expert:t("Ocena AI","Expert judgment")};
list("snapshotList",d.snapshots.map(s=>entry(s.name,kinds[s.kind]+" · "+when(s.observed),(s.provenance==="demo"?"DEMO · ":"")+(s.stale?t("Nieaktualne","Stale"):s.incomplete?t("Niepełne","Incomplete"):t("Migawka","Snapshot")))));
renderRadar(d);
list("patchList",d.patches.map(s=>entry(s.source,when(s.observed)+" · "+(s.basis==="operator_inventory"?t("Dane operatora","Operator inventory"):t("Raport komputera","Host posture"))+(s.stale?t(" · nieaktualne"," · stale"):""),(s.provenance==="demo"?"DEMO · ":"")+String(s.count)+" "+t("zgłoszonych","reported"))));
}
function renderRadar(d){const query=$("radarFilter").value.trim().toLowerCase();
list("radarList",d.radar.filter(s=>!query||s.id.toLowerCase().includes(query)||s.source.toLowerCase().includes(query)).map(s=>entry(s.id,(s.provenance==="demo"?"DEMO · ":"")+s.source+" · "+when(s.observed)+(s.stale?t(" · nieaktualne"," · stale"):""),(s.priority||"—")+" · "+(s.knownExploited===true?"KEV":s.knownExploited===false?t("Poza KEV (w audycie)","Not in KEV (at review)"):t("KEV nieznane","KEV unknown")),s.knownExploited===true)));

}
let monitorActionPending=false;
function renderMonitor(m){
 if(!m)return;
 $("monitorStatus").textContent=(m.active?t("Włączony","Running"):t("Wyłączony","Stopped"))+" · "+(m.busy?t("Pobieranie…","Fetching…"):m.error?t("Błąd źródła","Source error"):m.checkedAt?when(m.checkedAt):t("Jeszcze nie pobrano","Not fetched"))+(m.stale?t(" · dane nieaktualne lub niedostępne"," · stale or unavailable"):"");
 $("monitorStart").disabled=m.active||monitorActionPending||!$("monitorConsent").checked;
 $("monitorStop").disabled=!m.active||monitorActionPending;
 $("monitorConsent").disabled=m.active||monitorActionPending;
 $("monitorMatches").replaceChildren(el("p",m.catalogCount===null?t("Brak katalogu","No catalogue"):t("Wpisy w ostatnim katalogu: ","Last catalogue entries: ")+m.catalogCount,"muted"),...m.matches.map(x=>entry(x.id,x.source+" · "+when(x.observed)+(x.stale?t(" · nieaktualny raport"," · stale report"):""),t("W katalogu KEV","In KEV catalogue"),true)));
}
async function monitorAction(action){
 if(monitorActionPending)return;
 monitorActionPending=true;
 $("monitorStart").disabled=true;$("monitorStop").disabled=true;$("monitorConsent").disabled=true;
 try {
  const res=await fetch("/api/command-center/monitor",{method:"POST",headers:{"content-type":"application/json","x-cda-token":token},body:JSON.stringify({action,consent:$("monitorConsent").checked})});
  if(!res.ok)throw Error("Unavailable");
  if(action==="stop")$("monitorConsent").checked=false;
 }catch{$("monitorStatus").textContent=t("Nie udało się zmienić stanu monitoringu","Could not change monitor state");}
 finally{monitorActionPending=false;await load();}
}
$("monitorConsent").addEventListener("change",()=>{if(latest)renderMonitor(latest.monitor);});
$("monitorStart").addEventListener("click",()=>monitorAction("start"));
$("monitorStop").addEventListener("click",()=>monitorAction("stop"));
setInterval(()=>{if(latest?.monitor?.active&&!document.hidden)void load();},15000);
async function load(){const b=$("refresh"),toggle=$("includeDemo");if(b.disabled)return;b.disabled=true;toggle.disabled=true;try{const res=await fetch("/api/command-center?demo="+(toggle.checked?"1":"0"),{cache:"no-store",headers:{"x-cda-token":token}});if(!res.ok)throw new Error("Unavailable");render(await res.json());}catch{latest=null;for(const id of ["metrics","snapshotList","radarList","patchList","radarSummary"])$(id).replaceChildren();$("notice").textContent=t("Nie udało się wczytać raportów. Spróbuj ponownie.","Could not load reports. Try again.");}finally{b.disabled=false;toggle.disabled=false;}}
$("refresh").addEventListener("click",load);$("includeDemo").addEventListener("change",load);$("radarFilter").addEventListener("input",()=>{if(latest)renderRadar(latest);});load();
})();