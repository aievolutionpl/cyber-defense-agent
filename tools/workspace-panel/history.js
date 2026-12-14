import { icon, svg } from "./center-icons.js";

// Each pedestal is one independent snapshot. Only the heights above the
// pedestal encode counts. Empty and unavailable snapshots have distinct labels.
function tower(row, peak, pri) {
  const art = svg("svg",{ viewBox:"0 0 80 190", "aria-hidden":"true", preserveAspectRatio:"none" });
  const layer = (parent,d,cls) => parent.appendChild(svg("path",{ d, class:cls }));
  layer(art,"M4 161 40 147 76 161V169L40 183 4 169Z","plinth");
  layer(art,"M4 161 40 147 76 161 40 175Z","cap");
  layer(art,"M10 166 40 178 70 166","rim");
  const stack = svg("g",{class:"tower"});
  let y = 160;
  for (const p of [...pri].reverse()) {
    const count = row.counts?.[p];
    if (!count) continue;
    const top = y - count / peak * 137;
    const segment = svg("g",{class:p});
    layer(segment,`M13 ${top} 40 ${top+10}V${y+10}L13 ${y}Z`,"front");
    layer(segment,`M40 ${top+10} 67 ${top}V${y}L40 ${y+10}Z`,"side");
    layer(segment,`M13 ${top} 40 ${top-10} 67 ${top} 40 ${top+10}Z`,"roof");
    layer(segment,`M13 ${y} 40 ${y+10} 67 ${y}`,"edge");
    stack.append(segment);
    y = top;
  }
  if (y === 160) layer(stack,"M22 160 40 153 58 160 40 167Z",row.counts ? "zero" : "unknown");
  art.append(stack);
  return art;
}

export function mountHistory({ $, el, t, lang, labels, kinds, describe, when, pri, total, request, openDetail, discuss, empty }) {
  let rows = [], index = 0, start = 0, timer, dataKey, data, revision = 0;
  const range = $("historyRange"), plot = $("historyPlot"), seek = $("historySeek");
  const before = $("historyBefore"), after = $("historyAfter");
  const pageSize = 8;
  const shortDate = new Intl.DateTimeFormat(lang === "pl" ? "pl-PL" : "en-GB",{ day:"numeric", month:"short" });
  const priorities = [t("Krytyczne","Critical"),t("Wysokie","High"),t("Średnie","Medium"),t("Niskie","Low")];
  const option = r => new Option((r.provenance === "demo" ? "DEMO · " : "") + r.name + " · " + when(r.observed),r.name);
  const caption = r => [r.name, kinds[r.kind], when(r.observed), r.counts ? total(r.counts)+" P0–P3" : t("Brak danych","Unknown")].join(" · ");
  for (const [days,label] of [[0,t("Cała historia","All time")],[7,t("7 dni","7 days")],[30,t("30 dni","30 days")],[90,t("90 dni","90 days")]]) {
    range.add(new Option(label,days));
  }
  describe(range,t("Okres","Time range"));
  describe(seek,t("Wybierz raport na osi czasu","Select a report on the timeline"));
  describe($("historyPrev"),t("Poprzedni raport","Previous report"));
  describe($("historyNext"),t("Następny raport","Next report"));
  for (const [i,p] of pri.entries()) {
    const key = el("span",p,p);
    key.prepend(el("i"));
    key.title = priorities[i];
    $("historyLegend").append(key);
  }

  function playback() {
    $("historyPlay").replaceChildren(icon(timer ? "pause" : "play"));
    describe($("historyPlay"),timer ? t("Wstrzymaj odtwarzanie","Pause replay") : t("Odtwórz historię","Replay history"));
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    playback();
  }
  function pick(next, manual = true) {
    if (manual) stop();
    if (!rows.length) return;
    index = Math.max(0,Math.min(rows.length-1,next));
    if (index < start || index >= start + pageSize) {
      start = index < start ? Math.max(0,index-pageSize+1) : Math.min(index,rows.length-pageSize);
      draw();
    }
    const active = rows[index];
    for (const button of plot.querySelectorAll(".snapshot")) button.setAttribute("aria-pressed",String(Number(button.value) === index));
    seek.value = index;
    seek.setAttribute("aria-valuetext",caption(active));
    $("historyIndex").textContent = (index+1)+" / "+rows.length;
    $("historyPrev").disabled = index === 0;
    $("historyNext").disabled = index === rows.length-1;
    $("historyPlay").disabled = seek.disabled = rows.length < 2;
    const focus = $("historyFocus"), flags = el("div",undefined,"history-flags");
    if (active.provenance === "demo") flags.append(el("span","DEMO","flag"));
    if (active.incomplete) flags.append(el("span",t("Niepełny","Incomplete"),"flag risk"));
    if (active.stale) flags.append(el("span",t("Nieaktualny","Stale"),"flag risk"));
    focus.replaceChildren(el("h3",active.name),el("small",kinds[active.kind]+" · "+when(active.observed)),flags);
    if (active.counts) {
      const bars = el("div",undefined,"history-bars");
      for (const [i,p] of pri.entries()) {
        const bar = el("div",undefined,p);
        const meter = el("progress");
        meter.max = Math.max(1,total(active.counts));
        meter.value = active.counts[p];
        meter.setAttribute("aria-hidden","true");
        bar.append(el("span",p+" · "+priorities[i]),meter,el("strong",active.counts[p]));
        bars.append(bar);
      }
      focus.append(bars);
    } else focus.append(el("p",t("Brak podsumowania","Summary unavailable"),"muted"));
    $("historyDiscuss").disabled = !active.counts;
  }

  function draw() {
    plot.replaceChildren();
    const peak = Math.max(1,...rows.map(s => total(s.counts)));
    for (const [i,row] of rows.slice(start,start+pageSize).entries()) {
      const button = el("button",undefined,"snapshot");
      button.value = start+i;
      describe(button,caption(row));
      const label = el("span","#"+(start+i+1));
      label.append(el("small",shortDate.format(Date.parse(row.observed))));
      button.append(el("strong",row.counts ? total(row.counts) : "—"),tower(row,peak,pri),label);
      button.onclick = () => pick(start+i);
      plot.append(button);
    }
  }

  function clearResult() {
    revision++;
    $("compareResult").replaceChildren();
    $("compareStatus").textContent = "";
    $("compareRun").disabled = !before.value || !after.value;
  }
  function laterThan(r) {
    return rows.filter(other => other.reviewGroup === r.reviewGroup && Date.parse(other.observed) > Date.parse(r.observed));
  }
  function updateAfter() {
    const baseline = rows.find(r => r.name === before.value);
    after.replaceChildren(...(baseline ? laterThan(baseline).reverse().map(option) : []));
    clearResult();
  }
  function comparisons() {
    const baselines = rows.filter(r => r.reviewGroup && laterThan(r).length).reverse();
    before.replaceChildren(...baselines.map(option));
    updateAfter();
    $("compareInputs").hidden = !baselines.length;
    if (!baselines.length) $("compareStatus").textContent = t("Brak zgodnej pary raportów w tym okresie.","No compatible pair of reports in this period.");
  }
  before.onchange = updateAfter;
  after.onchange = clearResult;
  $("compareRun").onclick = async () => {
    stop();
    clearResult();
    const current = revision, name = after.value;
    $("compareRun").disabled = true;
    $("compareStatus").textContent = t("Porównuję zapisy…","Comparing snapshots…");
    try {
      const result = await request("compare",{before:before.value,after:name,includeDemo:data.includeDemo});
      if (current !== revision) return;
      const groups = [
        ["added",t("Nowe","New")],["existing",t("Nadal obecne","Still present")],
        ["unverified",t("Do weryfikacji","Unverified absence")],["confirmed",t("Potwierdzone naprawy","Confirmed fixes")],
      ];
      const stats = el("div",undefined,"change-stats");
      for (const [key,label] of groups) {
        const counts = result[key], cell = el("div",undefined,key);
        const levels = pri.filter(p => counts[p]).map(p => p+" × "+counts[p]);
        cell.append(el("span",label),el("strong",total(counts)),el("small",levels.join(" · ") || "—"));
        stats.append(cell);
      }
      const footer = el("div",undefined,"actions");
      const details = el("button",t("Otwórz późniejszy raport","Open later report"));
      details.onclick = () => openDetail(name);
      const retest = el("button",t("Zaplanuj retest z AI","Plan a retest with AI"));
      retest.prepend(icon("bot"));
      retest.onclick = () => discuss(name,"retest");
      footer.append(details,retest);
      const notes = [t("Wynik historyczny. Potwierdzenia pochodzą z retestu tej pary raportów.","Historical results. Confirmations require a saved retest for this exact pair.")];
      if (result.incomplete) notes.push(t("Zakres kontroli jest niepełny.","Coverage is incomplete."));
      if (result.scopeChanged) notes.push(t("Lista plików się zmieniła.","File scope changed."));
      $("compareStatus").textContent = notes.join(" ");
      $("compareResult").replaceChildren(stats,footer);
      $("compareResult").scrollIntoView({block:"nearest"});
    } catch {
      if (current === revision) $("compareStatus").textContent = t("Nie można porównać raportów. Odśwież listę.","Cannot compare reports. Refresh the list.");
    } finally { if (current === revision) $("compareRun").disabled = false; }
  };

  function filter() {
    stop();
    const now = Date.parse(data.generatedAt), days = Number(range.value);
    const dated = data.snapshots.filter(s => s.observed && Date.parse(s.observed) <= now + 300000);
    rows = dated.filter(r => !days || now - Date.parse(r.observed) <= days*86400000)
      .sort((a,b) => Date.parse(a.observed)-Date.parse(b.observed));
    const omitted = data.snapshots.length - dated.length;
    const note = t("Każda kolumna to osobny raport P0–P3. Odstępy oznaczają kolejność zapisów.","Each column counts P0–P3 findings in one report. Spacing shows order only.");
    $("historyNote").textContent = note + (omitted ? t(" Pominięte z powodu daty: "," Excluded by date: ")+omitted : "");
    $("historyControls").hidden = $("historyLegend").hidden = !rows.length;
    $("historyActions").hidden = !rows.length;
    index = Math.max(0,rows.length-1);
    start = Math.max(0,rows.length-pageSize);
    seek.max = index;
    if (rows.length) {
      draw();
      pick(index);
    } else {
      plot.replaceChildren(data.snapshots.length ? el("p",t("Brak raportów z tego okresu.","No reports in this period."),"muted") : empty());
      $("historyFocus").replaceChildren(el("p",t("Wybierz okres z danymi.","Choose a period with data."),"muted"));
    }
    comparisons();
  }
  range.onchange = filter;
  $("historyPrev").onclick = () => pick(index-1);
  $("historyNext").onclick = () => pick(index+1);
  seek.oninput = () => pick(Number(seek.value));
  $("historyPlay").onclick = () => {
    if (timer) return stop();
    if (index === rows.length-1) pick(0);
    timer = setInterval(() => {
      pick(index+1,false);
      if (index === rows.length-1) stop();
    },1800);
    playback();
  };
  $("historyDetails").onclick = () => { stop(); openDetail(rows[index].name); };
  $("historyDiscuss").onclick = () => discuss(rows[index].name);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",stop);

  function render(next, refresh) {
    data = next;
    range.disabled = false;
    const key = JSON.stringify([data.includeDemo,data.snapshots]);
    if (dataKey === key && !refresh) return;
    dataKey = key;
    filter();
  }
  function invalidate() {
    stop();
    dataKey = data = undefined;
    rows = [];
    range.disabled = true;
    $("historyControls").hidden = $("historyLegend").hidden = $("historyActions").hidden = true;
    for (const target of [plot,$("historyFocus"),$("historyNote")]) target.replaceChildren();
    comparisons();
  }
  invalidate();
  return { render, invalidate, stop };
}
