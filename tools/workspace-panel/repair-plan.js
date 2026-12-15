import { icon, svg } from "./center-icons.js";

// All report text is local, untrusted text. Clipboard output uses only enum values and ordinals.
export function mountPlan({ $, el, t, labels, pri, total, describe, empty, request, discuss, openDetail, when, kinds }) {
  const stages = { todo:t("Do zrobienia","To do"), working:t("W toku","In progress"), ready:t("Do retestu","Ready for retest") };
  const areas = { code:t("Kod","Code"), dependencies:t("Zależności","Dependencies"), software:t("Programy","Software"),
    website:labels.web, database:t("Baza danych","Database"), network:t("Sieć","Network"), host:labels.pc, other:t("Inne","Other") };
  const source = $("planSource"), priority = $("planPriority"), size = 6;
  const status = text => { $("planStatus").textContent = text; };
  const number = task => "#" + String(task.index + 1).padStart(2,"0");
  const taskName = task => task.title || areas[task.area];
  let data, report, plan, selected = 0, filter = "all", page = 0, sequence = 0, saving = false;

  const continuity = el("div", "", "plan-continuity");
  $("planInfo").after(continuity);
  function present() {
    if (!plan) return;
    const dialog = el("dialog", "", "plan-brief");
    dialog.setAttribute("aria-label",t("Podsumowanie planu","Plan summary"));
    const heading = el("h2",labels.plan);
    const brand = el("input");
    brand.type = "text";
    brand.maxLength = 72;
    brand.placeholder = t("Nazwa firmy (opcjonalna)","Company name (optional)");
    brand.setAttribute("aria-label",brand.placeholder);
    brand.autocomplete = "off";
    const client = el("p","");
    brand.oninput = () => { client.textContent = brand.value; };
    dialog.append(el("strong","CYBER DEFENSE AGENT"),brand,client,heading,
      el("p",[plan.demo && "DEMO",kinds[report.kind],when(report.observed),
        plan.expert && t("Ocena modelu","Model judgment"),
        report.stale && t("Nieaktualny","Stale"),
        plan.incomplete && t("Niepełne dane","Incomplete data")].filter(Boolean).join(" · ")),
      el("p",t("Zadania w planie: ","Tasks in plan: ")+plan.tasks.length+" / "+plan.total));
    for (const [key,label] of Object.entries(stages)) {
      const row = el("div",label);
      row.append(el("strong",String(plan.tasks.filter(task => task.stage === key).length)));
      dialog.append(row);
    }
    dialog.append(el("p",pri.map(level => level+" · "+plan.tasks.filter(task => task.priority === level).length).join("   /   ")),
      el("p",t("Etapy pracy nie potwierdzają naprawy. Wymagany jest retest.","Task stages do not confirm a fix. Retesting is required.")));
    const print = el("button",t("Drukuj / PDF","Print / PDF"));
    print.onclick = () => window.print();
    const close = el("button",t("Zamknij","Close"));
    close.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.append(print,close);
    document.body.append(dialog);
    dialog.showModal();
  }
  function showHistory() {
    continuity.replaceChildren();
    const ready = plan.tasks.filter(task => task.stage === "ready").length;
    if (ready) continuity.append(el("p",t("Do ponownego sprawdzenia: ","Awaiting retest: ")+ready));
    const summary = el("button",t("Podsumowanie dla klienta / PDF","Client summary / PDF"));
    summary.type = "button";
    summary.onclick = present;
    continuity.append(summary);
    if (!report.reviewGroup) return;
    const earlier = data.snapshots.filter(s => s.reviewGroup === report.reviewGroup &&
      Date.parse(s.observed) < Date.parse(report.observed)).sort((a,b) => Date.parse(b.observed)-Date.parse(a.observed));
    if (!earlier.length) return;
    const history = el("details");
    history.append(el("summary",t("Historia liczby ustaleń · zakres mógł się zmienić","Finding counts · scope may vary")));
    const rows = [...earlier.slice(0,5).reverse(),report];
    const max = Math.max(1,...rows.map(row => total(row.counts)));
    for (const row of rows) {
      const count = total(row.counts);
      const line = el("div",when(row.observed)+" · "+count+(row.incomplete ? t(" (niepełne)"," (partial)") : ""));
      const bar = el("meter");
      bar.max = max;
      bar.value = count;
      bar.setAttribute("aria-label",when(row.observed));
      line.append(bar);
      history.append(line);
    }
    continuity.append(history);
    const before = earlier[0].name;
    const button = el("button",t("Wznów z poprzedniego planu","Resume previous work"));
    button.type = "button";
    button.disabled = saving;
    continuity.append(el("p",t("Zgodne zadania z poprzedniego raportu wrócą do etapu „W toku”.","Matching active tasks return to In progress.")+" · "+before),button);
    button.onclick = async () => {
      if (!plan || saving) return;
      const current = sequence;
      saving = button.disabled = true;
      try {
        const result = await request("plan",{action:"resume",name:report.name,includeDemo:data.includeDemo,before,revision:plan.revision});
        if (sequence !== current) return;
        invalidate();
        await open();
        if (sequence === current + 2 && plan) status(t("Wznowione zadania: ","Tasks resumed: ")+result.resumed);
      } catch {
        if (sequence !== current) return;
        saving = button.disabled = false;
        status(t("Odśwież panel i sprawdź zgodność zakresu oraz kompletność obu raportów.","Refresh and check both reports for matching scope and complete coverage."));
      }
    };
  }
  describe(priority, labels.priorities);
  for (const p of ["all",...pri]) priority.add(new Option(p==="all" ? t("Wszystkie","All") : p,p));
  $("planActions").setAttribute("aria-label",t("Zmień etap","Change stage"));
  $("planStages").setAttribute("aria-label",t("Filtruj według etapu","Filter by stage"));
  for (const [id,label] of Object.entries({all:t("Razem","Total"), ...stages})) {
    const button = el("button");
    button.dataset.stage = id;
    button.append(el("span",label),el("strong"));
    button.onclick = () => { filter = id; page = 0; draw(); };
    $("planStages").append(button);
    if (id === "all") continue;
    const bar = svg("rect",{y:0,height:1,width:0,"data-stage":id});
    $("planProgress").append(bar);
    const action = el("button",label);
    action.dataset.stage = id;
    action.onclick = () => change(id);
    $("planActions").append(action);
  }
  priority.onchange = () => { page = 0; draw(); };
  source.onchange = () => { pick(source.value); open(); };
  $("planDetails").onclick = () => openDetail(source.value);

  function pick(name, level = "all") {
    source.value = name;
    priority.value = pri.includes(level) ? level : "all";
    selected = page = 0;
    filter = "all";
    invalidate();
  }
  function invalidate() {
    sequence++;
    plan = null;
    continuity.replaceChildren();
    saving = false;
    $("planBoard").hidden = $("planStages").hidden = $("planProgress").hidden = true;
    $("planCopy").disabled = true;
    for (const id of ["planItems","planTag","planTitle","planInfo","planSteps","planPages"]) $(id).replaceChildren();
    status("");
  }
  function render(next, refresh) {
    if (data && next && !refresh && data.includeDemo === next.includeDemo &&
        JSON.stringify(data.snapshots) === JSON.stringify(next.snapshots)) return;
    data = next;
    const previous = source.value;
    invalidate();
    const available = data?.snapshots.filter(s => total(s.counts)) ?? [];
    source.replaceChildren(...available.map(s => new Option((s.provenance==="demo" ? "DEMO · " : "") + s.name,s.name)));
    $("planContent").hidden = !available.length;
    $("planEmpty").hidden = !data || !!available.length;
    $("planEmpty").replaceChildren();
    if (!available.length) {
      if (data) $("planEmpty").append(!data.snapshots.length || data.demoExcluded ? empty() :
        el("p",t("Brak ustaleń P0–P3 do zaplanowania. Sprawdź zakres i ograniczenia raportów.","No P0–P3 tasks to plan. Check report scope and limitations.")));
      return;
    }
    if (available.some(s => s.name === previous)) source.value = previous;
    else pick(source.value);
    if (!$("plan").hidden) open();
  }

  async function open() {
    if (!data || !source.value || plan) return;
    report = data.snapshots.find(s => s.name === source.value);
    const current = ++sequence;
    status(labels.loading);
    try {
      const result = await request("plan",{action:"read",name:report.name,includeDemo:data.includeDemo});
      if (current !== sequence) return;
      plan = result;
      const meta = [result.demo && "DEMO",result.expert ? t("Ocena modelu","Model judgment") : kinds[report.kind],
        when(report.observed),report.stale && t("Nieaktualny","Stale"),result.incomplete && t("Niepełne dane","Incomplete data")];
      if (result.tasks.length < result.total) meta.push(t("Pierwsze ","First ")+result.tasks.length+" / "+result.total);
      $("planInfo").textContent = meta.filter(Boolean).join(" · ");
      status(result.tasks.length ? "" : t("Raport się zmienił. Odśwież panel.","Report changed. Refresh the dashboard."));
      if (!result.tasks.length) return;
      $("planBoard").hidden = $("planStages").hidden = $("planProgress").hidden = false;
      $("planCopy").disabled = false;
      showHistory();
      draw();
    } catch {
      if (current === sequence) status(t("Nie udało się otworzyć planu. Odśwież panel.","Could not load the plan. Refresh the dashboard."));
    }
  }

  function draw() {
    const tasks = plan.tasks;
    let x = 0;
    for (const button of $("planStages").children) {
      const stage = button.dataset.stage;
      const count = stage === "all" ? tasks.length : tasks.filter(task => task.stage === stage).length;
      button.setAttribute("aria-pressed",String(stage === filter));
      button.querySelector("strong").textContent = count;
      if (stage === "all") continue;
      const bar = $("planProgress").querySelector('[data-stage="'+stage+'"]');
      const width = count*100/tasks.length;
      bar.setAttribute("x",x);
      bar.setAttribute("width",width);
      x += width;
    }
    const matches = tasks.filter(task => (filter === "all" || task.stage === filter) &&
      (priority.value === "all" || task.priority === priority.value));
    page = Math.min(page, Math.max(0, Math.ceil(matches.length/size)-1));
    const visible = matches.slice(page*size,(page+1)*size);
    if (!visible.some(task => task.index === selected)) selected = visible[0]?.index;
    $("planItems").replaceChildren();
    for (const task of visible) {
      const row = el("button");
      row.dataset.stage = task.stage;
      row.setAttribute("aria-pressed",String(selected === task.index));
      const info = el("span");
      info.append(el("strong",taskName(task)),el("small",number(task)+" · "+areas[task.area]+" · "+stages[task.stage]));
      row.append(el("span",task.priority,"flag "+task.priority),info,icon("next"));
      row.onclick = () => {
        for (const other of $("planItems").children) other.setAttribute("aria-pressed",String(other === row));
        selected = task.index;
        show(task);
        if (matchMedia("(max-width: 800px)").matches) $("planTitle").focus();
      };
      $("planItems").append(row);
    }
    if (!visible.length) $("planItems").append(el("p",t("Brak zadań dla tych filtrów.","No tasks match these filters."),"muted"));
    const pages = $("planPages");
    pages.replaceChildren();
    pages.hidden = matches.length <= size;
    if (!pages.hidden) {
      for (const step of [-1,1]) {
        const button = el("button",undefined,"icon-only");
        button.append(icon(step < 0 ? "previous":"next"));
        describe(button,step < 0 ? t("Poprzednia strona","Previous page") : t("Następna strona","Next page"));
        button.disabled = step < 0 ? !page : (page+1)*size >= matches.length;
        button.onclick = () => { page += step; draw(); $("planItems").firstChild.focus(); };
        pages.append(button);
        if (step < 0) pages.append(el("span",(page*size+1)+"–"+(page*size+visible.length)+" / "+matches.length));
      }
    }
    $("planFocus").hidden = !visible.length;
    if (visible.length) show(tasks[selected]);
  }

  function show(task) {
    $("planTag").replaceChildren(el("span",task.priority,"flag "+task.priority),el("span",number(task)+" · "+areas[task.area]));
    $("planTitle").textContent = taskName(task);
    const steps = $("planSteps");
    steps.replaceChildren();
    for (const [label,text] of [[t("Wpływ","Impact"),task.impact],[t("Sugerowana naprawa","Suggested fix"),task.fix],
      [t("Jak sprawdzić","How to verify"),task.verify]]) {
      if (text) steps.append(el("h3",label),el("p",text));
    }
    if (!steps.children.length) steps.append(el("p",t("Sprawdź szczegóły w źródle raportu.","Check the source report for details.")));
    for (const action of $("planActions").children) {
      action.setAttribute("aria-pressed",String(action.dataset.stage === task.stage));
      action.setAttribute("aria-disabled",String(saving));
    }
    const retest = task.stage === "ready";
    $("planDiscuss").replaceChildren(icon("bot"), el("span",retest ? t("Zaplanuj retest z AI","Plan retest with AI") : t("Omów naprawy z AI","Discuss repairs with AI")));
    $("planDiscuss").onclick = () => discuss(report.name,retest ? "retest":"repair");
  }

  async function change(stage) {
    if (!plan || saving || plan.tasks[selected].stage === stage) return;
    const current = sequence, task = plan.tasks[selected];
    saving = true;
    show(task);
    status(t("Zapisuję…","Saving…"));
    try {
      const { revision } = await request("plan",{action:"update",name:report.name,includeDemo:data.includeDemo,
        index:task.index,stage,revision:plan.revision});
      if (current !== sequence) return;
      plan.revision = revision;
      task.stage = stage;
      saving = false;
      showHistory();
      draw();
      if (selected !== task.index && $("planActions").contains(document.activeElement)) {
        $("planStages").querySelector('[aria-pressed="true"]').focus();
      }
      status(t("Zapisano lokalnie","Saved locally")+" · "+number(task)+" · "+stages[stage]);
    } catch (error) {
      if (current !== sequence) return;
      invalidate();
      status(error.message === "PLAN_CHANGED" ? t("Raport lub plan się zmienił. Odśwież przed kolejnym zapisem.","The report or plan changed. Refresh before editing.") :
        t("Nie udało się zapisać etapu. Odśwież panel.","Could not save this stage. Refresh the dashboard."));
      $("refresh").focus();
    }
  }
  $("planCopy").onclick = async () => {
    if (!plan || saving) return;
    const current = sequence;
    const lines = [(plan.demo ? "DEMO · " : "") + labels.plan + " · " + plan.tasks.length + "/" + plan.total,
      t("Etapy pracy nie potwierdzają naprawy.","Task stages do not confirm a fix.")];
    for (const task of plan.tasks) lines.push([number(task),task.priority,areas[task.area],stages[task.stage]].join(" · "));
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      if (current === sequence) status(t("Skopiowano listę bez nazw i dowodów.","List copied without names or evidence."));
    } catch {
      if (current === sequence) status(t("Brak dostępu do schowka.","Clipboard unavailable."));
    }
  };
  return { render, pick, open };
}
