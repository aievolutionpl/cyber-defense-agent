import { icon } from "./center-icons.js";

// Local navigation only. Never start a workflow or contact a provider from search.
export function mountSearch({ $, el, t, labels, kinds, describe, when, pri, select, showAssets, menu, stop, showRadar, openDetail }) {
  const dialog = $("quick"), query = $("quickQuery"), list = $("quickList");
  const views = {overview:"grid",timeline:"timeline",plan:"plan",assets:"files",radar:"radar",patches:"updates",agents:"bot",start:"plus"};
  const fold = value => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("ł","l");
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
  $("quickOpen").querySelector("kbd").textContent = shortcut;
  describe($("quickOpen"),labels.quickTitle+" · "+shortcut);
  describe($("quickClose"),t("Zamknij","Close"));
  query.placeholder = t("Raport, priorytet, CVE lub widok…","Report, priority, CVE or view…");
  query.setAttribute("aria-label",query.placeholder);
  let data, available = [], index = -1;

  function highlight(next) {
    if (!available.length) return;
    index = (next + available.length) % available.length;
    for (const [i, row] of [...list.children].entries()) row.setAttribute("aria-selected",String(i === index));
    query.setAttribute("aria-activedescendant",list.children[index].id);
    list.children[index].scrollIntoView({block:"nearest"});
  }
  function run(item) {
    if (!item) return;
    dialog.close();
    item.go();
  }
  function search() {
    const text = fold(query.value.trim());
    const terms = text.split(/\s+/);
    const candidates = [];
    const add = (title, note, glyph, go, aliases = "") => {
      const match = fold([title,note,aliases].join(" "));
      if (terms.every(term => match.includes(term))) candidates.push({title,note,glyph,go,rank:fold(title).startsWith(text) ? 0 : 1});
    };
    for (const [key,glyph] of Object.entries(views)) {
      add(key==="start" ? labels.newAudit : labels[key],t("Widok","View"),glyph,()=>select(key));
    }
    for (const row of data?.snapshots ?? []) {
      const tags = [row.provenance==="demo" && "DEMO",kinds[row.kind],when(row.observed)].filter(Boolean);
      add(row.name,tags.join(" · "),"files",()=>openDetail(row.name),pri.filter(p=>row.counts?.[p]).join(" "));
    }
    for (const p of pri) add(p,labels.priorities,"scan",()=>showAssets(p));
    for (const row of data?.radar ?? []) add(row.id,row.source,"radar",()=>showRadar(row.id),row.priority);
    const results = candidates.sort((a,b) => a.rank-b.rank);
    available = results.slice(0,40);
    index = -1;
    query.removeAttribute("aria-activedescendant");
    list.replaceChildren(...available.map((item,i) => {
      const row = el("div",undefined,"quick-row"), label = el("div");
      row.id = "result-"+i;
      row.setAttribute("role","option");
      label.append(el("strong",item.title),el("small",item.note));
      row.append(icon(item.glyph),label,icon("next"));
      row.onclick = () => run(item);
      return row;
    }));
    $("quickNote").textContent = !results.length ? t("Brak wyników","No results") :
      (results.length>40 ? t("Pierwsze 40 z ","First 40 of ")+results.length+" · " : "") +
      t("↑ ↓ wybierz · Enter otwórz · Esc zamknij","↑ ↓ select · Enter open · Esc close");
    highlight(0);
  }
  function open() {
    if (document.querySelector("dialog[open]")) return;
    menu(false);
    stop();
    query.value = "";
    dialog.showModal();
    query.focus();
    search();
  }
  $("quickOpen").onclick = open;
  $("quickClose").onclick = () => dialog.close();
  query.oninput = search;
  query.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === "Enter") run(available[index]);
    else if (event.key === "ArrowDown") highlight(index + 1);
    else if (event.key === "ArrowUp") highlight(index - 1);
    else if (event.key === "Escape") dialog.close();
    else return;
    event.preventDefault();
  };
  document.addEventListener("keydown",event => {
    const shortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
    const slash = event.key === "/" && !event.target.closest("input,select,textarea,[contenteditable]");
    if ((!shortcut && !slash) || event.altKey || event.isComposing || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    open();
  });
  dialog.onclose = () => { available = []; list.replaceChildren(); query.value = ""; };
  return { render(next) {
    if (dialog.open) {
      const changed = JSON.stringify([data?.snapshots,data?.radar]) !== JSON.stringify([next?.snapshots,next?.radar]);
      data = next;
      if (changed) search();
    } else data = next;
  }};
}
