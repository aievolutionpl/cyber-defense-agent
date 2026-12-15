import { icon } from "./center-icons.js";

export function mountAgents({ $, el, t, lang, request, select, empty, when, configure }) {
  const providers = new Map([
    ["codex", ["Codex", "OpenAI · CLI"]],
    ["claude-code", ["Claude Code", "Anthropic · CLI"]],
    ["gemini", ["Gemini", "Google · API"]],
    ["ollama", ["Ollama", t("Model lokalny", "Local model")]],
    ["openai", ["OpenAI", "API"]],
    ["anthropic", ["Claude", "Anthropic · API"]],
    ["openrouter", ["OpenRouter", "API"]],
    ["local-openai", [t("Własny model", "Custom model"), t("Lokalne API", "Local API")]],
  ]);
  const tasks = [
    ["priorities", t("Ustal priorytety", "Prioritize findings")],
    ["repair", t("Zaplanuj naprawę", "Plan remediation")],
    ["retest", t("Przygotuj retest", "Prepare a retest")],
  ];
  for (const [value, label] of tasks) $("agentTask").add(new Option(label, value));

  let provider, selected, sourceKey, packet, revision = 0, sending = false;
  const status = text => { $("agentStatus").textContent = text; };
  const selection = () => ({ name:$("agentSource").value, task:$("agentTask").value, provider, lang });

  function clear() {
    revision++;
    packet = null;
    $("share").checked = false;
    $("packet").hidden = $("response").hidden = true;
    for (const id of ["system", "prompt", "answer", "destination"]) $(id).textContent = "";
    status("");
    controls();
  }
  function controls() {
    $("send").disabled = sending || !packet || !$("share").checked;
    $("preview").disabled = sending || !$("agentSource").value;
    $("share").disabled = sending;
  }

  function choose(id) {
    provider = id;
    clear();
    $("configure").onclick = () => configure(id);
    $("agentName").textContent = providers.get(id)[0];
    for (const button of $("agentList").children) button.setAttribute("aria-pressed", String(button.dataset.id === id));
  }
  let states = new Map();
  function updateStates(next) {
    states = next;
    for (const node of document.querySelectorAll(".agent .connection-state")) {
      const state = states.get(node.closest(".agent").dataset.id);
      node.textContent = state?.text || "";
      node.dataset.tone = state?.tone || "";
    }
  }
  function card(id, compact) {
    const [name, subtitle] = providers.get(id);
    const button = el("button", undefined, "agent");
    button.dataset.id = id;
    const logo = el("span", undefined, "logo");
    logo.append(icon(id));
    const label = el("span");
    label.append(el("strong", name), el("small", subtitle));
    const state = el("small",states.get(id)?.text || "","connection-state");
    state.dataset.tone = states.get(id)?.tone || "";
    label.append(state);
    button.append(logo, label);
    if (id === selected) button.append(el("span",t("Domyślny","Default"),"flag"));
    if (compact) button.append(icon("next"));
    button.onclick = () => {
      choose(id);
      if (compact) select("agents");
    };
    return button;
  }
  function render(data) {
    const sources = data.snapshots.filter(s => s.counts);
    const key = JSON.stringify([data.provider, data.includeDemo, sources]);
    if (key === sourceKey) return;
    sourceKey = key;
    const previous = $("agentSource").value;
    selected = providers.has(data.provider) ? data.provider : null;
    const ids = Array.from(providers.keys());
    const top = selected ? [selected, ...ids.filter(id => id !== selected)] : ids;
    $("shortlist").replaceChildren(...top.slice(0,4).map(id => card(id, true)));
    $("agentList").replaceChildren(...ids.map(id => card(id, false)));
    $("agentSource").replaceChildren(...sources.map(s =>
      new Option((s.provenance === "demo" ? "DEMO · " : "") + s.name + " · " + when(s.observed), s.name)));
    if (sources.some(s => s.name === previous)) $("agentSource").value = previous;
    $("compose").hidden = !sources.length;
    $("noSource").hidden = Boolean(sources.length);
    if (!sources.length) $("noSource").replaceChildren(empty());
    choose(provider || selected || ids[0]);
  }
  function discuss(name, task) {
    $("agentSource").value = name;
    if (task) $("agentTask").value = task;
    clear();
    select("agents");
    if ($("agentSource").value !== name) {
      status(t("Raport jest niedostępny lub ukryty. Wybierz źródło.", "Report unavailable or hidden. Choose a source."));
    }
    $("agentSource").focus();
  }
  $("agentSource").onchange = $("agentTask").onchange = clear;
  $("share").onchange = controls;
  $("preview").onclick = async () => {
    clear();
    const current = revision;
    $("preview").disabled = true;
    status(t("Przygotowuję podgląd…","Preparing preview…"));
    try {
      const data = await request("preview", selection());
      if (current !== revision) return;
      const name = providers.get(provider)[0];
      const missing = provider === "local-openai" && !data.model;
      const model = missing ? t("Wymagany model", "Model required") : data.model || t("Model domyślny CLI","CLI default");
      $("destination").textContent = [name, data.destination, model].join(" · ");
      $("system").textContent = data.system;
      $("prompt").textContent = data.prompt;
      $("shareLabel").textContent = t("Zgadzam się na jednorazowe wysłanie widocznych instrukcji i skrótu do ", "I approve sending these instructions and this brief once to ") + name + " (" + data.destination + ").";
      $("packet").hidden = false;
      $("share").parentElement.hidden = $("send").hidden = missing;
      packet = data;
      status(missing ? t("W konfiguracji podaj identyfikator lokalnego modelu.", "Set the local model ID in configuration.") : "");
      $("destination").scrollIntoView({block:"nearest"});
    } catch {
      if (current === revision) status(t("Nie można utworzyć skrótu. Odśwież listę raportów.", "Cannot build the brief. Refresh the report list."));
    } finally { if (current === revision) controls(); }
  };
  $("copy").onclick = async () => {
    const current = revision;
    try {
      await navigator.clipboard.writeText(packet.system + "\n\n" + packet.prompt);
      if (current === revision) status(t("Skopiowano instrukcje i skrót.", "Instructions and brief copied."));
    } catch {
      if (current === revision) status(t("Zaznacz instrukcje i skrót, aby skopiować je ręcznie.", "Select the instructions and brief to copy manually."));
    }
  };
  $("send").onclick = async () => {
    if (sending || !packet || !$("share").checked) return;
    const current = revision;
    sending = true;
    $("share").checked = false;
    $("response").hidden = true;
    controls();
    status(t("Czekam na odpowiedź agenta…", "Waiting for the agent…"));
    try {
      const answer = await request("ask", { ...selection(), digest:packet.digest, consent:true });
      if (current !== revision) return;
      $("answerLabel").textContent = t("Ocena modelu", "Model judgment") + " · " + providers.get(provider)[0] + " · " + answer.model;
      $("answer").textContent = answer.text;
      $("response").hidden = false;
      status(t("Odpowiedź wymaga weryfikacji. Żadnych zmian nie zastosowano.", "Verify the response. No changes were applied."));
      $("answerLabel").scrollIntoView({block:"nearest"});
    } catch (error) {
      if (current !== revision) return;
      const changed = ["PREVIEW_CHANGED", "DESTINATION_CHANGED", "ENOENT"].includes(error.message);
      clear();
      status(changed ? t("Raport lub konfiguracja uległy zmianie. Sprawdź nowy podgląd.", "Report or configuration changed. Review a new preview.")
        : t("Brak odpowiedzi. Sprawdź konfigurację, dostęp i wybrany model.", "No response. Check the configuration, access and selected model."));
    } finally { sending = false; controls(); }
  };
  function invalidate() {
    sourceKey = undefined;
    clear();
    $("agentSource").replaceChildren();
    $("compose").hidden = $("noSource").hidden = true;
  }
  return { render, discuss, invalidate, updateStates, use: choose };
}
