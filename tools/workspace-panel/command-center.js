import { menu, navigationLabels } from "./navigation.js";
import { icon, miniature, svg } from "./center-icons.js";
import { mountConnections } from "./setup.js";
import { mountAgents } from "./agent-review.js";
import { mountPlan } from "./repair-plan.js";
import { localizeFinding } from "./report-copy.js";
import { mountHistory } from "./history.js";
import { mountSearch } from "./quick-search.js";

const lang = document.documentElement.lang, pl = lang === "pl";
const t = (a,b) => pl ? a : b, $ = id => document.getElementById(id);
const labels = {
  search:t("Szukaj","Search"), quickTitle:t("Szybkie wyszukiwanie","Quick search"),
  queue:t("Kolejka zadań","Task queue"), copyPlan:t("Kopiuj listę bez nazw","Copy anonymous list"),
  planNote:t("Etapy zapisują się lokalnie. Zadanie oznaczone „Do retestu” nadal wymaga weryfikacji.","Stages are saved locally. A task marked “Ready for retest” still needs verification."),
  historyTitle:t("Ustalenia w czasie","Findings over time"),
  chosenReport:t("Wybrany raport","Selected report"), details:t("Szczegóły","Details"),
  compareTitle:t("Porównaj audyty kodu","Compare code reviews"), compare:t("Porównaj","Compare"),
  compareNote:t("Wybierz dwa lokalne audyty tego samego projektu z wybranego okresu. Brak wcześniejszego ustalenia w nowym raporcie wymaga weryfikacji.","Select two local reviews of the same project in this period. A finding missing from a later report still needs verification."),
  before:t("Wcześniejszy raport","Earlier report"), after:t("Późniejszy raport","Later report"),
  ...navigationLabels,
  newAudit:t("Nowy audyt","New audit"), loading:t("Wczytuję raporty…","Loading reports…"), demoLabel:t("Pokaż demo","Include demo"),
  globeTitle:t("Obszary audytu","Audit areas"), project:t("Projekt i kod","Project & code"), pc:t("Komputer","Computer"), web:t("Strona WWW","Website"),
  mapCaption:t("Przeciągnij, aby obrócić","Drag to rotate"), allAgents:t("Wszystkie integracje","All integrations"),
  recent:t("Ostatnie raporty","Recent reports"), all:t("Zobacz wszystkie","View all"), priorities:t("Priorytety ustaleń","Finding priorities"),
  countNote:t("Suma obserwacji P0–P3 w raportach. Wyniki mogą się powtarzać.","P0–P3 observations across reports. Results can overlap."),
  startHeading:t("Co chcesz sprawdzić?","What would you like to review?"),
  startNote:t("Wybór otwiera formularz. Audyt uruchomisz po sprawdzeniu zakresu.","Choose an area to open the form. Review the scope before starting."),
  flowHeading:t("Przebieg audytu","Review process"),
  flowNote:t("Odczyt plików i przesyłanie danych wymagają osobnych zgód. Decyzja o naprawie należy do Ciebie.","File access and data sharing need separate approval. You decide which fixes to apply."),
  assetHeading:t("Zapisane raporty","Saved reports"), documents:t("Dokumenty i PDF →","Documents & PDF →"),
  assetNote:t("Każdy wiersz to osobny zapis. Nieoznaczone raporty mają nieznane pochodzenie. Starsze niż 7 dni lub z nieprawidłową datą wymagają ponownej weryfikacji.","Each row is a snapshot. Unlabelled reports have unknown provenance. Verify results older than seven days or with invalid dates."),
  searchReports:t("Nazwa raportu","Report name"), filter:t("Filtr raportów","Filter reports"),
  advisoryHeading:t("Zapisane obserwacje CVE","Saved CVE observations"),
  advisoryNote:t("Dopasowania z audytów OSV i KEV są historyczne. Brak wyników nie oznacza bezpieczeństwa.","OSV and KEV matches are historical. A lack of results does not establish safety."),
  patchHeading:t("Raporty aktualizacji","Update reports"),
  patchNote:t("Liczby odnoszą się do poszczególnych raportów i mogą się powtarzać. Zmiany wprowadzasz samodzielnie.","Counts apply to individual snapshots and may overlap. You apply changes manually."),
  searchLabel:t("Znajdź CVE lub źródło","Find CVE or source"), monitorTitle:t("Publiczny katalog zagrożeń","Public threat feed"),
  monitorNote:t("Opcjonalnie pobieraj katalog CISA KEV co godzinę podczas pracy serwera. Lista urządzeń i CVE pozostaje lokalna. Porównujemy do 300 zapisanych obserwacji z pominięciem demo.","Optionally download CISA KEV hourly while the server runs. Inventory and CVEs stay local. Matches cover up to 300 saved observations, excluding demos."),
  monitorConsentLabel:t("Zgadzam się na połączenia z CISA.gov w tej sesji","I approve connections to CISA.gov during this session"),
  monitorStart:t("Włącz monitoring katalogu","Start catalogue monitor"),monitorStop:t("Zatrzymaj","Stop"),
  chooseAgent:t("Wybierz agenta","Choose an agent"), chats:t("Rozmowy z Codexem →","Codex conversations →"),
  agentNote:t("Wybierz dostawcę do jednorazowej analizy. Zapisany wybór domyślny nie potwierdza połączenia.","Choose a provider for one analysis. A saved default does not confirm connectivity."),
  configure:t("Skonfiguruj i przetestuj →","Set up and test →"), source:t("Raport źródłowy","Source report"), task:t("Zadanie","Task"),
  preview:t("Przygotuj podgląd","Prepare preview"), system:t("Instrukcje systemowe","System instructions"), copy:t("Kopiuj instrukcje i skrót","Copy instructions and brief"),
  briefNote:t("Sprawdź instrukcje i skrót do 30 ustaleń. Wysyłka może wiązać się z opłatą. Używaj wyłącznie zaufanych modeli i serwerów.","Review the instructions and up to 30 summarized findings. Sending may incur charges. Use trusted models and servers only."),
  send:t("Wyślij do agenta","Send to agent"),
  json:t("Otwórz źródło JSON","Open JSON source"), discuss:t("Omów z AI","Discuss with AI"),
};
const token = document.querySelector('meta[name="cda-token"]').content;
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const describe = (node, text) => { node.setAttribute("aria-label", text); node.title = text; };
const when = time => time ? new Date(time).toLocaleString(pl?"pl-PL":"en-GB", {dateStyle:"medium", timeStyle:"short"}) : t("Brak daty","Undated");
for (const node of document.querySelectorAll("[data-label]")) node.textContent = labels[node.dataset.label];
for (const node of document.querySelectorAll("[data-icon]")) node.prepend(icon(node.dataset.icon));
describe($("refresh"), t("Odśwież raporty","Refresh reports"));
describe($("agentSetup"), labels.setup);
describe($("reset"), t("Przywróć widok","Reset view"));
describe($("world"), t("Globus poglądowy. Obracaj strzałkami. Home przywraca widok. Łuki są ilustracją.","Illustrative globe. Rotate with arrow keys. Home resets the view. Arcs are decorative."));
document.querySelector(".languages [lang="+lang+"]").setAttribute("aria-current","true");
import("./globe.js").then(({ mountGlobe }) => {
  mountGlobe($("world"), { pause:$("pause"), reset:$("reset"), onMotion(running) {
    $("pause").replaceChildren(icon(running ? "pause" : "play"));
    describe($("pause"), running ? t("Wstrzymaj animację","Pause animation") : t("Wznów animację","Play animation"));
    document.querySelector(".controls").hidden = false;
  }});
}).catch(() => { $("world").hidden = true; document.querySelector(".map-caption").hidden = true; });

async function request(action, payload) {
  const res = await fetch("/api/command-center" + (payload ? "/" : "") + action, {
    cache:"no-store", headers:{"x-cda-token":token, ...(payload ? {"content-type":"application/json"} : {})},
    ...(payload ? { method:"POST", body:JSON.stringify(payload) } : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "UNAVAILABLE");
  if (action === "detail") data.findings = data.findings.map(item => localizeFinding(item,lang));
  if (action === "plan" && data.tasks) data.tasks = data.tasks.map(item => localizeFinding(item,lang));
  return data;
}

let latest = null;
const connections = mountConnections({ $, el, t, lang, token, select,
  onSaved(config) {
    agents.use(config.provider);
    if (latest) {
      latest.provider = config.provider;
      agents.render(latest);
    }
  },
  onStatus: states => agents.updateStates(states),
  useAgent: id => agents.use(id),
});
const agents = mountAgents({ $, el, t, lang, request, select, empty, when, configure: connections.configure });
$("advanced").textContent = t("Zaawansowane narzędzia i eksport ustaleń →","Advanced tools and finding export →");
$("showFindings").onclick = () => showAssets("findings");
let timeline, plan;
let handoff;
try {
  if (location.hash === "#agents") handoff = sessionStorage.getItem("cda-advice-source");
  sessionStorage.removeItem("cda-advice-source");
} catch { /* The source picker also works without browser storage. */ }
if (handoff && /^(?:demo(?:-|$)|run-demo-)/.test(handoff)) $("includeDemo").checked = true;

function select(view, focus = true) {
  if (!$(view)?.classList.contains("view")) view = "overview";
  if (view !== "timeline") timeline?.stop();
  if (view === "plan") plan?.open();
  document.querySelector(".statusbar").hidden = $("refresh").hidden = view === "setup";
  if (view === "setup") connections.open();
  else connections.leave();
  for (const section of document.querySelectorAll(".view")) section.hidden = section.id !== view;
  for (const button of document.querySelectorAll("nav [data-view]")) {
    if (button.dataset.view === view) button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  }
  $("title").textContent = view === "overview" ? "Command Center" : view === "start" ? labels.newAudit : labels[view];
  for (const link of document.querySelectorAll(".languages a")) link.hash = view;
  menu(false);
  if (focus) {
    if (location.hash !== "#" + view) history.pushState(null,"","#"+view);
    $("main").focus({ preventScroll:true });
    window.scrollTo(0,0);
  }
}
for (const button of document.querySelectorAll("[data-view]")) button.onclick = () => select(button.dataset.view);
addEventListener("popstate", () => select(location.hash.slice(1), false));
const initial = location.hash.slice(1);
if (location.pathname === "/setup" || initial === "ai") {
  history.replaceState(null, "", "/command-center"+location.search+"#setup");
}
if (initial === "findings") {
  history.replaceState(null, "", "#assets");
} else if (["system", "audit", "expert"].includes(initial)) {
  location.replace("/tools?lang="+lang+"#"+initial);
} else if (initial === "reports") history.replaceState(null, "", "#assets");
select(location.hash.slice(1), false);

const missions = [
  ["demo",labels.demo,t("Wypróbuj raport i retest na przykładowych danych.","Try a report and retest on sample data.")],
  ["project",labels.project,t("Wybierz katalog i dokładną listę plików. Kod projektu nie będzie uruchamiany.","Choose a directory and exact files. Project code will not run.")],
  ["pc",labels.pc,t("Przejrzyj ustawienia i programy. Sprawdzenie zewnętrznych baz wymaga osobnej zgody.","Review settings and software. Advisory lookups need separate consent.")],
  ["web",labels.web,t("Pasywny przegląd witryny, do której masz uprawnienia.","Passive review of an authorized website.")],
];
for (const [id, name, body] of missions) {
  const link = el("a",undefined,"card mission");
  link.href = "/workspace?lang="+lang+"&mission="+id;
  const heading = el("h3",name);
  heading.prepend(icon(({project:"code",web:"globe"})[id] || id));
  link.append(heading, el("p",body,"muted"), icon("arrow"));
  $("missionCards").append(link);
}
for (const step of [t("Wybierz zakres","Choose scope"),t("Zatwierdź odczyt","Approve access"),t("Przejrzyj dowody","Review evidence"),t("Napraw i zweryfikuj","Fix and verify")]) $("flowSteps").append(el("li",step));

function empty() {
  const box = el("div",undefined,"empty");
  const hiddenDemo = latest?.demoExcluded > 0;
  const heading = hiddenDemo ? t("Raporty demo są ukryte","Demo reports are hidden") : t("Brak raportów do wyświetlenia","No reports to display");
  const button = el("button", hiddenDemo ? labels.demoLabel + " ("+latest.demoExcluded+")" : labels.demo);
  button.onclick = () => hiddenDemo ? $("includeDemo").click() : $("demo").click();
  box.append(icon("files"), el("strong",heading), button);
  const guide = el("details");
  guide.append(el("summary",t("Pierwsze kroki","Getting started")));
  const steps = el("ol");
  for (const step of [
    t("Włącz demo, aby poznać panel na przykładowych danych.","Enable the demo to explore the dashboard using sample data."),
    t("W planie napraw wybierz zadanie i ustaw etap. Podsumowanie dla klienta pokazuje tylko liczby i metadane.","Choose a repair task and set its stage. The client summary shows only counts and metadata."),
    t("W historii porównaj dwa audyty. Naprawę potwierdza dopiero zgodny retest.","Compare two reviews in History. Only a matching retest confirms a fix."),
  ]) steps.append(el("li",step));
  guide.append(steps);
  for (const [view,label] of [["start",labels.newAudit],["plan",labels.plan],["timeline",labels.timeline]]) {
    const link = el("button",label);
    link.type = "button";
    link.onclick = () => select(view);
    guide.append(link);
  }
  box.append(guide);
  return box;
}
const pri = ["P0","P1","P2","P3"];
const total = counts => pri.reduce((sum,p) => sum + (counts?.[p] || 0), 0);
function showAssets(filter) {
  $("assetFilter").value = filter;
  $("assetSearch").value = "";
  renderAssets();
  select("assets");
}
function metric(art, title, value, action) {
  const node = el("button",undefined,"metric "+art);
  node.append(el("span",title),el("strong",value),miniature(art));
  node.onclick = action;
  return node;
}
function renderSummary(data) {
  const counts = Object.fromEntries(pri.map(p => [p,data.snapshots.reduce((n,s) => n + (s.counts?.[p] || 0), 0)]));
  const size = total(counts);
  const missed = data.snapshots.some(s => !s.counts);
  $("metrics").replaceChildren(
    metric("files", labels.assets, data.snapshots.length, () => showAssets("all")),
    metric("scan", labels.findings, size + (missed ? "*" : ""), () => showAssets("findings")),
    metric("radar",t("Obserwacje CVE","CVE observations"),data.radarTotal + (data.radarTruncated ? "*" : ""), () => select("radar")),
    metric("updates", t("Raporty aktualizacji","Update reports"),data.patches.length, () => select("patches")),
  );
  const ring = el("div",undefined,"ring");
  const chart = svg("svg",{viewBox:"0 0 120 120", "aria-hidden":"true"});
  const shape = {cx:60, cy:60, r:50, fill:"none", "stroke-width":11, pathLength:100};
  chart.append(svg("circle",{...shape,stroke:"#23344a"}));
  const key = el("div",undefined,"legend");
  const names = [t("Krytyczne","Critical"),t("Wysokie","High"),t("Średnie","Medium"),t("Niskie","Low")];
  let offset = 0;
  for (const [i,p] of pri.entries()) {
    const length = size ? counts[p]*100/size : 0;
    if (length) {
      const segment = svg("circle", {...shape, class:p, stroke:"currentColor", "stroke-dasharray":(length-Math.min(1,length*.1))+" 100", "stroke-dashoffset":-offset});
      const title = svg("title", {});
      title.textContent = p+" · "+names[i]+" · "+counts[p];
      segment.append(title);
      segment.onclick = () => showAssets(p);
      chart.append(segment);
    }
    offset += length;
    const row = el("button",undefined,p);
    row.append(el("i"),el("span",p+" · "+names[i]),el("strong",counts[p]));
    row.onclick = () => showAssets(p);
    key.append(row);
  }
  ring.append(chart,el("strong",size));
  $("priorityChart").replaceChildren(ring,key);
}

const kinds = {code:t("Kod","Code"),retest:"Retest",inventory:t("Inwentaryzacja","Inventory"),website:labels.web,host:labels.pc,advisory:"CVE",patch:labels.patches,expert:t("Ocena AI","Model judgment")};
const shared = { $, el, t, labels, kinds, describe, when, pri, total, openDetail };
plan = mountPlan({ ...shared, request, empty, discuss:agents.discuss });
timeline = mountHistory({ ...shared, lang, request, empty, discuss:agents.discuss });
const search = mountSearch({ ...shared, select, showAssets, menu, stop:timeline.stop, showRadar(id) {
  $("radarFilter").value = id;
  renderRadar();
  select("radar");
}});
const filters = {all:t("Wszystkie","All"), findings:t("Z ustaleniami P0–P3","With P0–P3 findings"),stale:t("Stare lub bez daty","Stale or undated"),incomplete:t("Niepełne","Incomplete")};
for (const id of [...Object.keys(filters), ...pri, ...Object.keys(kinds)]) $("assetFilter").add(new Option(filters[id] || kinds[id] || id, id));
if (initial === "findings") $("assetFilter").value = "findings";
function reportRow(s) {
  const row = el("div", undefined, "report-row");
  row.append(icon(({code:"code",host:"pc",website:"globe",retest:"refresh",advisory:"radar",expert:"bot"})[s.kind] || "files"));
  const name = el("div");
  const link = el("button",s.name,"report-name");
  link.setAttribute("aria-haspopup","dialog");
  link.onclick = () => {
    const value = $("assetFilter").value;
    const priority = !$("assets").hidden && pri.includes(value) ? value : "all";
    openDetail(s.name,{priority});
  };
  name.append(link,el("small",[kinds[s.kind],when(s.observed),s.stale && t("Nieaktualny","Stale"),s.incomplete && t("Niepełny","Incomplete")].filter(Boolean).join(" · ")));
  row.append(name);
  if (s.provenance === "demo") row.append(el("span","DEMO","flag"));
  if (s.counts) {
    const p = pri.find(p => s.counts[p]);
    row.append(el("span",p ? p+" · "+s.counts[p] : "—","flag "+(p || "")));
    const discuss = el("button",undefined,"icon-only");
    discuss.append(icon("bot"));
    describe(discuss,labels.discuss+" · "+s.name);
    discuss.onclick = () => agents.discuss(s.name);
    row.append(discuss);
  } else row.append(el("small", t("Brak podsumowania","Summary unavailable")));
  return row;
}

let detailRequest = 0;
describe($("closeDetail"), t("Zamknij","Close"));
$("closeDetail").onclick = () => $("detail").close();
async function openDetail(name, { priority = "all", page = 0 } = {}) {
  const current = ++detailRequest, box = $("detailBody");
  const paging = $("detail").open;
  $("detailTitle").textContent = name;
  $("detailMeta").textContent = labels.loading;
  $("json").href = "/report/"+encodeURIComponent(name)+".json";
  $("openPlan").hidden = $("discuss").hidden = true;
  box.replaceChildren();
  if (!paging) $("detail").showModal();
  try {
    const data = await request("detail", { name, priority, page });
    if (current !== detailRequest || !$("detail").open) return;
    $("detailMeta").textContent = [data.demo && "DEMO", kinds[data.kind], when(data.observed),
      data.incomplete && t("Niepełne dane","Incomplete data")].filter(Boolean).join(" · ");
    const stats = el("div",undefined,"detail-stats");
    for (const p of ["all",...pri,"IDEA"]) {
      const label = p === "all" ? filters.all+" · "+data.total : p+" · "+data.counts[p];
      const button = el("button",label,"flag "+p);
      button.setAttribute("aria-pressed",String(priority === p));
      button.disabled = p !== "all" && !data.counts[p];
      button.onclick = () => openDetail(name,{priority:p});
      stats.append(button);
    }
    box.append(stats);
    if (paging) {
      stats.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      $("detail").scrollTop = 0;
    }
    if (data.retest) {
      box.append(el("h3", t("W zapisanym reteście","In the saved retest")));
      const names = {confirmed_fixed:t("Potwierdzone naprawy","Confirmed fixes"),still_present:t("Nadal obecne","Still present"),insufficient_data:t("Brak wystarczających danych","Insufficient data")};
      for (const [id,n] of Object.entries(data.retest)) box.append(entry(names[id],"",n,id !== "confirmed_fixed" && n > 0));
    }
    if (!data.total) box.append(el("p",t("Brak ustaleń w tym zapisie nie potwierdza bezpieczeństwa całego systemu.","An empty result does not establish the safety of the entire system."),"muted"));
    for (const f of data.findings) {
      const section = el("details");
      section.append(el("summary",f.priority+" · "+f.title));
      if (f.fix) section.append(el("p", f.fix));
      if (f.verify) section.append(el("p", f.verify, "muted"));
      box.append(section);
    }
    if (data.matching > 12) {
      const bar = el("div",undefined,"detail-pages");
      for (const direction of [-1,1]) {
        const button = el("button",undefined,"icon-only");
        const prev = direction === -1;
        button.append(icon(prev ? "previous" : "next"));
        describe(button,prev ? t("Poprzednia strona","Previous page") : t("Następna strona","Next page"));
        button.disabled = prev ? page === 0 : (page+1)*12 >= data.matching;
        button.onclick = () => openDetail(name,{priority,page:page+direction});
        bar.append(button);
        if (prev) bar.append(el("span",(page*12+1)+"–"+(page*12+data.findings.length)+" / "+data.matching));
      }
      box.append(bar);
    }
    if (data.available < data.total) box.append(el("p",t("Filtry obejmują pierwsze ","Filters cover the first ")+data.available+" / "+data.total+t(" ustaleń. Pełna lista w źródle JSON."," findings. See the JSON source for the complete list."),"muted"));
    $("openPlan").hidden = !total(data.counts);
    $("openPlan").onclick = () => {
      $("detail").close();
      plan.pick(name, priority);
      select("plan");
    };
    $("discuss").hidden = false;
    $("discuss").onclick = () => { $("detail").close(); agents.discuss(name); };
  } catch {
    if (current === detailRequest) $("detailMeta").textContent = t("Brak podsumowania. Sprawdź plik źródłowy.","Summary unavailable. Check the source file.");
  }
}
function renderAssets() {
  if (!latest) return;
  const query = $("assetSearch").value.trim().toLowerCase(), filter = $("assetFilter").value;
  const rows = latest.snapshots.filter(s => {
    if (!s.name.toLowerCase().includes(query)) return false;
    if (filter === "findings") return total(s.counts) > 0;
    if (pri.includes(filter)) return s.counts?.[filter] > 0;
    if (filter === "stale" || filter === "incomplete") return s[filter];
    return filter === "all" || s.kind === filter;
  });
  $("snapshotList").replaceChildren(...(rows.length ? rows.map(reportRow) : [latest.snapshots.length ? el("p",t("Brak pasujących raportów.","No matching reports."),"muted") : empty()]));
}
$("assetSearch").oninput = $("assetFilter").onchange = renderAssets;
function entry(title,detail,flag,risk=false) {
  const row = el("div",undefined,"entry"), left = el("div");
  left.append(el("strong",title),el("small",detail));
  row.append(left,el("span",flag,risk ? "flag risk" : "flag"));
  return row;
}
function list(id, rows) {
  $(id).replaceChildren(...(rows.length ? rows : [el("p",t("Brak pasujących danych.","No matching data."),"muted")]));
}
function renderRadar() {
  if (!latest) return;
  const query = $("radarFilter").value.trim().toLowerCase();
  list("radarList", latest.radar.filter(s => !query || s.id.toLowerCase().includes(query) || s.source.toLowerCase().includes(query))
    .map(s => entry(s.id,(s.provenance === "demo" ? "DEMO · " : "") + s.source + " · " + when(s.observed) + (s.stale ? t(" · nieaktualne"," · stale") : ""),
      (s.priority || "—")+" · "+(s.knownExploited === true ? "KEV" : s.knownExploited === false ? t("Poza KEV w audycie","Outside KEV at review") : t("KEV nieznane","KEV unknown")),s.knownExploited === true)));
}
$("radarFilter").oninput = renderRadar;

let monitorActionPending = false;
function renderMonitor(m) {
  $("monitorStatus").textContent = (m.active?t("Włączony","Running"):t("Wyłączony","Stopped"))+" · "+
    (m.busy?t("Pobieranie…","Fetching…"):m.error?t("Błąd źródła","Source error"):m.checkedAt?when(m.checkedAt):t("Jeszcze nie pobrano","Not fetched"))+
    (m.stale && m.checkedAt ? t(" · dane nieaktualne"," · stale"):"");
  $("monitorStart").disabled = m.active || monitorActionPending || !$("monitorConsent").checked;
  $("monitorStop").disabled = !m.active || monitorActionPending;
  $("monitorConsent").disabled = m.active || monitorActionPending;
  $("monitorMatches").replaceChildren(el("p",m.catalogCount===null?t("Brak katalogu","No catalogue"):t("Wpisy w ostatnim katalogu: ","Last catalogue entries: ")+m.catalogCount,"muted"),
    ...m.matches.map(x => entry(x.id,x.source+" · "+when(x.observed)+(x.stale?t(" · nieaktualny raport"," · stale report"):""),t("W katalogu KEV","In KEV catalogue"),true)));
}
async function monitorAction(action) {
  if (monitorActionPending) return;
  monitorActionPending = true;
  renderMonitor(latest.monitor);
  let failed = false;
  try {
    await request("monitor",{ action, consent:$("monitorConsent").checked });
    $("monitorConsent").checked = false;
  } catch { failed = true; }
  finally { monitorActionPending = false; await load(); }
  if (failed) $("monitorStatus").textContent = t("Nie udało się zmienić stanu monitoringu.","Could not change monitor state.");
}
$("monitorConsent").onchange = () => { if (latest) renderMonitor(latest.monitor); };
$("monitorStart").onclick = () => monitorAction("start");
$("monitorStop").onclick = () => monitorAction("stop");
setInterval(() => { if (latest?.monitor.active && !document.hidden) void load(); },15000);

function render(data, refresh) {
  latest = data;
  const notes = [t("Zapisane raporty","Saved reports")+" · "+t("maks. 200","max. 200")];
  if (data.includeDemo) notes.push(data.snapshots.some(s => s.provenance === "demo") ?
    t("w tym demo","including demos") : t("brak raportów demo","no demo reports"));
  if (data.snapshots.some(s => !s.counts) || data.radarTruncated) notes.push(t("* ograniczone dane","* limited data"));
  $("notice").textContent = notes.join(" · ");
  renderMonitor(data.monitor);
  renderSummary(data);
  agents.render(data);
  timeline.render(data, refresh);
  plan.render(data, refresh);
  search.render(data);
  if (handoff) {
    agents.discuss(handoff);
    handoff = null;
  }
  $("recentList").replaceChildren(...(data.snapshots.length ? data.snapshots.slice(0,4).map(reportRow) : [empty()]));
  renderAssets();
  renderRadar();
  $("radarSummary").textContent = data.radarTruncated ? t("Widok ograniczony do 300 obserwacji. Dane mogą być niepełne.","View limited to 300 observations. Data may be incomplete.") : "";
  list("patchList",data.patches.map(s => entry(s.source,when(s.observed)+" · "+(s.basis === "operator_inventory"?t("Dane operatora","Operator inventory"):t("Raport komputera","Host posture"))+(s.stale?t(" · nieaktualne"," · stale"):""),(s.provenance === "demo"?"DEMO · ":"")+s.count+t(" zgłoszonych"," reported"))));
}
async function load(refresh = false) {
  if ($("refresh").disabled || monitorActionPending) return;
  $("refresh").disabled = $("includeDemo").disabled = true;
  try { render(await request("?demo="+($("includeDemo").checked ? "1" : "0")), refresh); }
  catch {
    latest = null;
    timeline.invalidate();
    plan.render(null);
    search.render(null);
    agents.invalidate();
    for (const id of ["metrics","snapshotList","recentList","priorityChart","radarList","patchList","radarSummary","monitorStatus","monitorMatches","shortlist","agentList","agentName"]) $(id).replaceChildren();
    $("monitorStart").disabled = $("monitorStop").disabled = true;
    $("notice").textContent = t("Nie udało się wczytać raportów. Odśwież panel.","Could not load reports. Refresh to retry.");
  } finally { $("refresh").disabled = $("includeDemo").disabled = false; }
}
$("refresh").onclick = $("includeDemo").onchange = () => load(true);
load();
