import { icon } from "./center-icons.js";

// Test receipts live only in the open Command Center. Never cache keys or prompts.
export function mountConnections({ $, el, t, lang, token, select, onSaved, onStatus, useAgent }) {
  const names = { codex:"Codex", "claude-code":"Claude Code", openai:"OpenAI", anthropic:"Anthropic",
    gemini:"Gemini", openrouter:"OpenRouter", ollama:"Ollama", "local-openai":"LM Studio / llama.cpp" };
  const groups = [
    [t("Subskrypcja · CLI","Subscription · CLI"), ["codex","claude-code"]],
    [t("Klucz API","API key"), ["openai","anthropic","gemini","openrouter"]],
    [t("Na tym komputerze","On this computer"), ["ollama","local-openai"]],
  ];
  const labels = {
    connectTitle:t("Połączenia z modelami","Model connections"),
    connectHint:t("Wybierz sposób dostępu. Możesz sprawdzić model przed zmianą domyślnego agenta.",
      "Choose how to connect. Test a model before changing your default agent."),
    rescanLabel:t("Sprawdź ponownie lokalnie","Refresh local status"),
    copyLoginLabel:t("Kopiuj polecenie","Copy command"),
    loginCheck:t("Sprawdź logowanie · codex login status","Check sign-in · codex login status"),
    keyLabel:t("Klucz do testu lub zapisu","Key for testing or saving"),
    keyLink:t("Uzyskaj klucz ↗","Get a key ↗"),
    storeLabel:t("Zapisz ten klucz w pliku użytkownika poza repozytorium. Zastąpi poprzedni klucz tego dostawcy. Plik nie jest szyfrowany.",
      "Save this key in a user file outside the repository. This replaces the previous key for this provider. The file is unencrypted."),
    portLabel:t("Port serwera · 127.0.0.1","Server port · 127.0.0.1"),
    modelListLabel:t("Wybierz z listy","Select a listed model"),
    probeTitle:t("Test połączenia","Connection test"),
    testText:t("Sprawdź połączenie","Test connection"),
    save:t("Zapisz jako domyślny","Save as default"),
    toAgentLabel:t("Przejdź do agenta","Go to agent"),
    dashboard:t("← Wróć do przeglądu","← Back to overview"),
  };
  for (const [id,text] of Object.entries(labels)) $(id).textContent = text;

  const receipts = new Map();
  let data, current, draft, busy = false, turn = 0;
  let requested = new URLSearchParams(location.search).get("provider");
  const find = id => data?.providers.find(p => p.id === id);
  const savedModel = p => data.config.models?.[p.id] || "";
  const endpoint = p => p.local ? "127.0.0.1:" + $("port").value : names[p.id];
  const key = () => $("key").value.trim();
  const model = () => $("model").value.trim();
  const message = (id,text,tone = "") => { $(id).textContent = text; $(id).dataset.tone = tone; };
  async function request(path, body) {
    const response = await fetch(path === "login" ? "/api/codex/check" : "/api/setup/" + path, {
      method:body ? "POST" : "GET", cache:"no-store",
      headers:{"x-cda-token":token,"content-type":"application/json"},
      body:body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    return result;
  }
  function state(p) {
    const receipt = receipts.get(p.id);
    if (receipt) return receipt;
    if (p.loginStatus) return p.loginStatus;
    if (p.local) return {text:t("Port ","Port ")+p.port+ t(" · bez testu"," · untested")};
    if (p.kind === "cli") return {text:p.installed ? t("Wykryto CLI","CLI detected") : t("Brak CLI","CLI missing"),tone:p.installed?"info":"warn"};
    return {text:p.ready ? t("Wykryto klucz","Key detected") : t("Brak klucza","Key missing"),tone:p.ready?"info":"warn"};
  }
  function paint() {
    const states = new Map(data.providers.map(p => [p.id,state(p)]));
    for (const button of $("providers").querySelectorAll("button")) {
      const id = button.dataset.provider, s = states.get(id);
      button.setAttribute("aria-pressed",String(id === current.id));
      button.querySelector(".default-mark").hidden = data.config.provider !== id;
      const caption = button.querySelector("small");
      caption.textContent = s.text;
      caption.dataset.tone = s.tone || "";
    }
    onStatus(states);
  }
  function badge(p) {
    const logo = el("span",undefined,"logo");
    logo.append(icon(p.id));
    return logo;
  }
  function directory() {
    $("providers").replaceChildren();
    for (const [label,ids] of groups) {
      $("providers").append(el("h3",label));
      for (const id of ids) {
        const p = find(id);
        const b = el("button");
        b.dataset.provider = b.dataset.id = id;
        const name = el("span");
        name.append(el("strong",names[id]),el("small"));
        b.append(badge(p), name, el("span",t("Domyślny","Default"),"default-mark"));
        b.onclick = () => { if (busy) return;
          if (current !== p) pick(p);
          if (matchMedia("(max-width:870px)").matches) $("config").focus(); };
        $("providers").append(b);
      }
    }
  }
  function controls() {
    $("rescan").disabled = busy;
    for (const node of document.querySelectorAll("#providers button, #config input, #config select, #copyLogin, #loginCheck")) node.disabled = busy;
    if (!current) return;
    const p = current, typed = Boolean(key()), needsKey = p.variable && !p.ready && !typed;
    const invalidPort = p.local && !$("port").validity.valid;
    const invalidModel = (p.id === "local-openai" && !model()) || (model() && !/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]{0,99}$/.test(model()));
    const invalidKey = typed && (key().length < 16 || /\s/.test(key()));
    const blocked = busy || invalidPort || invalidModel || needsKey || invalidKey || (p.kind === "cli" && !p.installed);
    $("storeLine").hidden = !typed || p.keySource === "env";
    $("testConsent").disabled = Boolean(blocked);
    $("test").disabled = blocked || !$("testConsent").checked;
    $("discover").disabled = Boolean(busy || invalidPort || needsKey || invalidKey);
    $("save").disabled = Boolean(blocked || (typed && (!$("storeKey").checked || p.keySource === "env")));
    $("toAgent").disabled = Boolean(blocked) || typed || model() !== savedModel(p) || (p.local && Number($("port").value) !== p.port);
    $("testLabel").textContent = t("Wyślij jedną wiadomość testową do ","Send one test message to ") + endpoint(p)
      + " · " + (model() || p.defaultModel || t("domyślny model CLI","CLI default"))
      + t(". Bez raportów.",". No reports.") + (p.local ? "" : t(" Mogą obowiązywać opłaty lub limity."," Charges or usage limits may apply."));
    $("modelHint").textContent = invalidPort ? t("Podaj port od 1024 do 65535.","Enter a port from 1024 to 65535.")
      : invalidKey ? t("Klucz musi mieć co najmniej 16 znaków i nie może zawierać spacji.","Use a key of at least 16 characters without spaces.")
      : invalidModel ? t("Wybierz lub wpisz prawidłowy identyfikator modelu.","Choose or enter a valid model ID.")
      : p.kind === "cli" ? t("Puste pole użyje modelu ustawionego w CLI.","Leave blank for the CLI default.")
      : p.local ? t("Lista pochodzi z lokalnego serwera. Wybierz zaufany serwer.","The list comes from the local server. Choose a trusted server.")
      : t("Pobranie listy wysyła klucz do dostawcy. Nie każdy model obsługuje czat.","Fetching the list sends the key to the provider. Some models do not support chat.");
  }
  function resetList() {
    $("modelList").replaceChildren();
    $("modelList").hidden = $("modelListLabel").hidden = true;
    message("discoverStatus","");
  }
  function edit() {
    draft = null;
    receipts.delete(current.id);
    $("testConsent").checked = false;
    message("result",""); message("saveStatus","");
    paint(); controls();
  }
  function pick(p) {
    draft = null;
    current = p;
    const cli = p.kind === "cli";
    $("config").hidden = false;
    $("connectHeader").dataset.id = p.id;
    $("connectHeader").replaceChildren(badge(p),el("h2",names[p.id]),el("small",groups.find(([,ids]) => ids.includes(p.id))[0]));
    $("cliBox").hidden = !cli;
    $("loginCheck").hidden = p.id !== "codex" || !p.installed;
    message("loginStatus",p.loginStatus?.text || "",p.loginStatus?.tone);
    $("keyBox").hidden = !p.variable;
    $("localBox").hidden = !p.local;
    $("model").required = p.id === "local-openai";
    $("modelLabel").textContent = $("model").required ? t("Wymagany model","Required model") : t("Model","Model");
    $("model").value = savedModel(p);
    $("model").placeholder = p.defaultModel || (cli ? t("Domyślny model CLI","CLI default") : t("Identyfikator modelu","Model ID"));
    $("port").value = p.port ?? "";
    $("key").value = "";
    $("storeKey").checked = $("testConsent").checked = false;
    $("discover").hidden = cli;
    $("discover").textContent = t("Pobierz modele","Fetch models");
    $("keyLink").href = p.keyUrl || "";
    $("keySource").textContent = p.variable || "";
    $("key").placeholder = p.ready ? t("Użyj wykrytego klucza","Use detected key") : t("Wklej klucz","Paste key");
    $("command").textContent = cli ? (p.installed ? (p.id === "codex" ? "codex login" : "claude") : p.install) : "";
    const account = p.id === "codex" ? "ChatGPT" : "Claude";
    $("instructions").textContent = cli
      ? (p.installed ? t("Wykryto CLI. Test sprawdzi dostęp do modelu. ","CLI detected. Test to verify model access. ")
        : t("Zainstaluj CLI w terminalu, a następnie odśwież stan lokalny. ","Install the CLI in your terminal, then refresh local status. "))
        + t("Użyj konta ","Use an eligible ") + account + t(" z dostępem do CLI. "," account. ")
        + (p.id === "codex" ? t("Zaloguj się poleceniem codex login.","Run codex login to sign in.") : t("Uruchom claude i wpisz /login.","Start claude and enter /login."))
      : p.local ? (p.id === "ollama" ? t("Uruchom Ollama i pobierz listę zainstalowanych modeli.","Start Ollama and fetch your installed models.")
          : t("Włącz lokalny serwer zgodny z OpenAI w LM Studio lub llama.cpp.","Start your local OpenAI-compatible server in LM Studio or llama.cpp."))
      : (p.keySource === "env" ? t("Aktywny klucz ze środowiska ma pierwszeństwo. Wklejony klucz posłuży wyłącznie do próby.","An environment key takes priority. A pasted key is temporary.")
        : p.keySource === "file" ? t("Wykryto klucz w pliku użytkownika.","Key detected in your user file.")
        : t("Wklej klucz do jednorazowego testu lub ustaw zmienną środowiskową.","Paste a key for a one-off test or set the environment variable."))
        + t(" Dostęp API jest rozliczany osobno od subskrypcji czatu."," API billing is separate from chat subscriptions.");
    resetList();
    message("saveStatus","");
    const receipt = receipts.get(p.id);
    message("result",receipt?.detail || "",receipt?.tone);
    for (const a of document.querySelectorAll(".languages a")) {
      const url = new URL(a.href);
      url.searchParams.set("provider",p.id);
      a.href = url.href;
    }
    paint(); controls();
  }
  function explain(code) {
    switch (code) {
      case "CLI_NOT_INSTALLED": return t("Zainstaluj CLI i odśwież stan lokalny.","Install the CLI and refresh local status.");
      case "PROVIDER_AUTH_FAILED": return current.kind === "cli"
        ? t("Zaloguj się ponownie w terminalu i sprawdź, czy plan obejmuje CLI.","Sign in again in the terminal and check your plan includes CLI access.")
        : t("Dostawca odrzucił dostęp. Sprawdź klucz i uprawnienia projektu.","Access denied. Check the API key and project permissions.");
      case "PROVIDER_RATE_LIMITED": return t("Osiągnięto limit. Sprawdź dostępne środki lub spróbuj później.","Limit reached. Check your quota or try later.");
      case "MODEL_NOT_FOUND": case "PROVIDER_HTTP_ERROR": return t("Sprawdź identyfikator i dostęp do modelu czatowego. Możesz pobrać listę modeli.","Check the chat model ID and access. Try fetching the model list.");
      case "LOCAL_MODEL_UNREACHABLE": case "LOCAL_REDIRECT_BLOCKED": return t("Sprawdź, czy lokalny serwer działa na tym porcie bez przekierowań.","Check that the local server is running on this port without redirects.");
      case "LOCAL_CLOUD_MODEL_BLOCKED": return t("Wybierz lokalny model Ollama.","Choose a local Ollama model.");
      case "API_KEY_MISSING": case "INVALID_API_KEY_FORMAT": return t("Sprawdź format klucza API.","Check your API key format.");
      case "ENV_KEY_ACTIVE": return t("Klucz w środowisku ma pierwszeństwo. Odśwież stan lokalny.","An environment key takes priority. Refresh local status.");
      case "PROVIDER_TIMEOUT": return t("Upłynął czas oczekiwania. Sprawdź serwer i spróbuj ponownie.","Timed out. Check the server and retry.");
      case "CLI_FAILED": return t("Sprawdź wersję CLI, logowanie i wybrany model w terminalu.","Check your CLI version, sign-in and selected model in the terminal.");
      case "INVALID_PROVIDER_RESPONSE": case "EMPTY_MODEL_RESPONSE": case "RESPONSE_TOO_LARGE":
        return t("Nie udało się odczytać odpowiedzi. Sprawdź zgodność modelu z API.","Could not read the response. Check model compatibility with the API.");
      default: return t("Sprawdź połączenie i ustawienia dostawcy.","Check connectivity and provider settings.");
    }
  }
  async function run(action) {
    if (busy) return;
    const id = ++turn;
    busy = true;
    controls();
    try { await action(id); }
    finally { if (id === turn) { busy = false; controls(); } }
  }
  function refresh(reset) {
    if (reset) { receipts.clear(); onStatus(new Map()); }
    return run(async id => {
      message("connectStatus",t("Sprawdzam CLI i obecność kluczy…","Checking CLIs and keys…"));
      try {
        const result = await request("providers");
        if (id !== turn) return;
        for (const p of result.providers) {
          const old = find(p.id);
          if (!old || ["keySource","installed","ready","port"].some(k => p[k] !== old[k])
            || (result.config.models?.[p.id] || "") !== savedModel(old)) receipts.delete(p.id);
        }
        data = result;
        directory();
        pick(find(requested) || find(current?.id) || find(data.config.provider) || find("codex"));
        requested = null;
        message("connectStatus",t("Wykrycie CLI lub klucza to pierwszy krok. Test modelu potwierdzi dostęp w tej sesji.",
          "Detecting a CLI or key is the first step. Test the model to confirm access in this session."));
      } catch {
        if (id !== turn) return;
        $("config").hidden = true;
        $("providers").replaceChildren();
        message("connectStatus",t("Nie można odczytać ustawień. Odśwież stronę.","Cannot load settings. Reload the page."),"warn");
      }
    });
  }
  function params() {
    return {provider:current.id, ...(current.local ? {port:$("port").value} : {}), ...(key() ? {key:key()} : {})};
  }
  $("rescan").onclick = () => refresh(true);
  $("testConsent").onchange = $("storeKey").onchange = controls;
  $("model").oninput = () => { $("modelList").value = model(); edit(); };
  $("modelList").onchange = () => { $("model").value = $("modelList").value; edit(); };
  $("key").oninput = $("port").oninput = () => { $("storeKey").checked = false; resetList(); edit(); };
  $("loginCheck").onclick = () => run(async id => {
    message("loginStatus",t("Sprawdzam logowanie…","Checking sign-in…"));
    try {
      const health = await request("login",{consent:true});
      if (turn !== id) return;
      current.loginStatus = health.authenticated
        ? {text:t("Zalogowano w CLI","Signed in to CLI"),tone:"info"}
        : {text:t("Sprawdź logowanie w CLI","Check CLI sign-in"),tone:"warn"};
      if (!health.authenticated) {
        receipts.delete(current.id);
        edit();
      }
      message("loginStatus",current.loginStatus.text,current.loginStatus.tone);
      paint();
    } catch {
      if (turn === id) message("loginStatus",t("Nie można potwierdzić logowania.","Could not verify sign-in."),"warn");
    }
  });
  $("copyLogin").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("command").textContent);
      message("saveStatus",t("Skopiowano polecenie.","Command copied."));
    } catch { message("saveStatus",t("Zaznacz i skopiuj polecenie ręcznie.","Select and copy the command manually.")); }
  };
  $("discover").onclick = () => run(async id => {
    resetList();
    $("testConsent").checked = false;
    message("discoverStatus",t("Pobieram modele…","Fetching models…"));
    try {
      const result = current.local ? await request("local-models",{...params(),consent:true})
        : await request("models",{...params(),listConsent:true});
      if (turn !== id) return;
      const list = $("modelList");
      list.add(new Option(t("Wybierz model","Choose a model"),""));
      for (const name of result.models) list.add(new Option(name,name));
      list.hidden = $("modelListLabel").hidden = !result.models.length;
      message("discoverStatus",result.models.length ? t("Liczba modeli na liście: ","Models listed: ")+result.models.length+
        (result.truncated ? t(" · część listy"," · partial list") : "") : t("Brak modeli. Wpisz identyfikator ręcznie.","No models found. Enter the ID manually."));
    } catch (e) { if (turn === id) message("discoverStatus",explain(e.message),"warn"); }
  });
  $("test").onclick = () => {
    if (!$("testConsent").checked || $("test").disabled) return;
    $("testConsent").checked = false;
    message("saveStatus","");
    run(async id => {
      const p = current;
      const target = endpoint(p) + " · " + (model() || p.defaultModel || "CLI");
      const temporary = key() || model() !== savedModel(p) || (p.local && Number($("port").value) !== p.port);
      message("result",t("Czekam na odpowiedź…","Waiting for a response…"),"pending");
      let receipt;
      try {
        const result = await request("test",{...params(),model:model(),testConsent:true});
        receipt = {tone:"ok",text:t("Odpowiedział","Responded")+" · "+result.ms+" ms"};
      } catch (error) {
        receipt = {tone:"warn",text:t("Test nieudany","Test failed"),reason:explain(error.message)};
      }
      if (turn !== id) return;
      const time = new Date().toLocaleTimeString(lang === "pl" ? "pl-PL" : "en-GB");
      receipt.detail = [receipt.text,target,time,receipt.reason].filter(Boolean).join(" · ");
      if (p.id === "codex" && receipt.tone === "ok") {
        delete p.loginStatus;
        message("loginStatus","");
      }
      draft = temporary && (!key() || $("storeKey").checked) ? receipt : null;
      const note = temporary ? t(" Test ustawień roboczych. Zapisana konfiguracja bez zmian."," Draft tested. Saved settings unchanged.") : "";
      if (!temporary) receipts.set(p.id,receipt);
      message("result",receipt.detail+note,receipt.tone);
      if (key() && !$("storeKey").checked) {
        $("key").value = "";
        resetList();
        message("saveStatus",p.keySource === "env" ? t("Usunięto klucz jednorazowy. Aktywny jest klucz ze środowiska.","One-off key cleared. The environment key is active.") : t("Usunięto klucz jednorazowy. Aby go zachować, wpisz go ponownie i zaznacz zapis.",
          "One-off key cleared. To keep it, enter it again and opt in to saving."));
      }
      paint();
    });
  };
  $("save").onclick = () => run(async id => {
    const p = current, storing = Boolean(key());
    message("saveStatus",t("Zapisuję…","Saving…"));
    try {
      const result = await request("save",{...params(),model:model(),lang,storeKey:$("storeKey").checked});
      if (id !== turn) return;
      data.config = result.config;
      if (p.local) p.port = result.config.localPorts[p.id];
      if (storing) { p.ready = true; p.keySource = "file"; }
      if (draft) receipts.set(p.id,draft);
      pick(p);
      onSaved(result.config);
      message("saveStatus",t("Zapisano domyślnego agenta. ","Default agent saved. ")+names[p.id],"ok");
    } catch (e) {
      if (turn === id) message("saveStatus",t("Nie udało się zapisać. ","Could not save. ")+explain(e.message),"warn");
    } finally {
      if (turn === id) { draft = null; $("key").value = ""; $("storeKey").checked = $("testConsent").checked = false; }
    }
  });
  $("toAgent").onclick = () => { useAgent(current.id); select("agents"); };
  function leave() {
    draft = null;
    turn++;
    busy = false;
    $("key").value = "";
    $("storeKey").checked = $("testConsent").checked = false;
    for (const a of document.querySelectorAll(".languages a")) a.search = "?lang="+a.lang;
  }
  return {
    open() { refresh(false); },
    configure(id) { requested = id; select("setup"); },
    leave,
  };
}
