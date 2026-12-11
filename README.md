<p align="center">
  <img src="docs/assets/product-preview.png" alt="Cyber Defense Agent — polski skill bezpieczeństwa dla agentów AI od AI Evolution Polska" width="100%" />
</p>

<h1 align="center">🛡️ Cyber Defense Agent (v0.3)</h1>
<p align="center">
  <strong>Wiesz, co poprawić. Masz na to dowód.</strong><br/>
  Przegląd kodu, agentów AI i konfiguracji. Zatwierdzony zakres, konkretne dowody, plan naprawy i retest.<br/>
  <em>Polskie narzędzie open-source stworzone i rozwijane przez <a href="https://github.com/aievolutionpl"><strong>AI Evolution Polska</strong></a>.</em>
</p>

<p align="center">
  <a href="https://aievolutionpl.github.io/cyber-defense-agent/"><img src="docs/assets/explore.svg" alt="Otwórz interaktywną prezentację online" width="640" /></a>
</p>

<p align="center">
  <img alt="Node 22+" src="https://img.shields.io/badge/node-22%2B-34d399?style=flat-square" />
  <img alt="zero npm deps in CLI" src="https://img.shields.io/badge/CLI-zero%20npm%20deps-34d399?style=flat-square" />
  <img alt="tests" src="https://img.shields.io/badge/tests-118%20passing-34d399?style=flat-square" />
  <img alt="license MIT" src="https://img.shields.io/badge/license-MIT-38bdf8?style=flat-square" />
  <img alt="models" src="https://img.shields.io/badge/models-Claude%20%C2%B7%20Codex%20%C2%B7%20OpenRouter%20%C2%B7%20Ollama-a78bfa?style=flat-square" />
</p>

<p align="center">
  🇵🇱 <strong>Polski (Domyślny)</strong> ·
  <a href="#english-documentation">🇬🇧 Read in English</a> ·
  <a href="#szybki-start-w-60-sekund">🚀 Szybki start</a> ·
  <a href="https://aievolutionpl.github.io/cyber-defense-agent/">🌐 Strona PL</a> ·
  <a href="https://aievolutionpl.github.io/cyber-defense-agent/en/">🌐 Website EN</a> ·
  <a href="examples/sample-audit-report-pl.pdf">📄 Przykładowy raport PDF (PL)</a>
</p>

---

## 🚀 Zacznij tutaj / Start here

<p align="center"><img src="docs/assets/cyber-defense-evidence.svg" alt="Cyber Defense Agent — komputer, kod, WWW i raport" width="720" /></p>

Wymagania: Node.js 22+ i Git. Nie potrzebujesz klucza API ani konta AI do lokalnego demo.

```sh
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/cda.mjs ui --lang pl
```

1. Otwórz **Command Center Next** z panelu albo adres podany w terminalu.
2. Wybierz **Pierwsze kroki → Poznaj system**. Otworzy się formularz bez automatycznego uruchamiania.
3. Uruchom demo. Przejrzyj przykładowy raport i wynik retestu.
4. Wybierz komputer, kod lub autoryzowaną stronę. Każda operacja wymaga odpowiedniej zgody.
5. Opcjonalnie podłącz AI w istniejącym panelu, aby omówić wyniki.

Panel Next korzysta wyłącznie z zapisanych raportów. Oznaczone demo jest domyślnie ukryte, a inne raporty nie mają automatycznie potwierdzonego pochodzenia. Opcjonalny Threat Radar pobiera publiczny katalog CISA KEV co godzinę, tylko po zgodzie i podczas działania lokalnego serwera. Dopasowuje zapisane CVE, nie monitoruje aktywności urządzeń i nie instaluje aktualizacji.

**English:** Run `node tools/cda.mjs ui --lang en`, open Command Center Next, select Get started and choose Demo. No AI account is required. See the [getting started guide](docs/GETTING_STARTED.md) and [implementation roadmap](docs/COMMAND_CENTER_NEXT.md).

## Uruchom lokalny panel

W katalogu repozytorium, z Node.js 22 lub nowszym, wpisz `node tools/cda.mjs ui --lang pl`. Otwórz adres lokalny podany przez CLI. W Command Center wybierz **Projekty i raporty**. W **Projektach** nadaj nazwę pracy i wybierz **Nowe sprawdzenie → Demo**. Ekran wyniku pozwala otworzyć HTML, pobrać PDF i omówić wynik z Codexem. Generowanie PDF wymaga lokalnego Chrome lub Edge. W razie problemów otwórz HTML i wybierz **Drukuj → Zapisz jako PDF**.

W **Audyt** widzisz wykonywany etap, liczbę ukończonych kroków i czas pracy. Gdy istnieje historia podobnych przeglądów, panel szacuje pozostały czas. Po zakończeniu sekcja **Co zrobić dalej?** pokazuje do trzech ustaleń z wybranego raportu. **Omów z Codexem** otwiera pytanie i podgląd podsumowania. Możesz zmienić pytanie i wybrać źródło przed wysłaniem.

W **Ustawieniach** możesz sprawdzić połączenie z Codex CLI. Rozmowy i zadania przypisane do projektu pozostają dostępne po restarcie. Wcześniejsze sprawdzenia znajdziesz w grupie **Bez projektu**. Do udostępnienia agentowi streszczenia użyj **Wyjaśnij mi to** przy raporcie i sprawdź podgląd przed wysłaniem.

## ✨ Nowość w v0.4: audyt strony, stan komputera i aktualizacje

| Polecenie | Co sprawdza | Zgoda |
|---|---|---|
| `node tools/cda.mjs web --url https://twoja-strona.pl --name strona --authorized --dns` | TLS i stare wersje protokołu, nagłówki (jakość CSP), cookies, **wycieki kluczy API w kodzie JS** (50+ formatów: AWS, GitHub, Stripe, OpenAI, Anthropic, Supabase…), przestarzałe biblioteki, skompromitowane CDN (polyfill.io), brak SRI, publiczne source mapy, strony debug, robots.txt, security.txt oraz z `--dns` **SPF, DMARC i CAA**. Ocena A–F dla każdego obszaru i **gotowe poprawki** pod nginx, Apache, Next.js, Netlify/Cloudflare | `--authorized`, osobno `--dns` |
| `node tools/cda.mjs posture --name komputer --yes [--online]` | Zapora, szyfrowanie dysku (BitLocker/FileVault/LUKS), antywirus i wiek sygnatur, UAC, SMBv1, Pulpit zdalny, Gatekeeper/SIP, automatyczne aktualizacje, oczekujący restart, logowanie SSH, **czy system jest jeszcze wspierany** (np. Windows 10) i **brakujące aktualizacje**. Z `--online` pyta Windows Update / winget / Apple, czego brakuje | `--yes`, osobno `--online` |

Raport HTML/PDF i Command Center pokazują teraz **wskaźnik z oceną A–F**, karty ocen dla każdej strony i komputera, gotowe fragmenty konfiguracji oraz **polecenia aktualizacji z przyciskiem „Kopiuj”**. Agent przygotowuje polecenia, ale ich nie uruchamia — aktualizację wykonujesz Ty, po kopii zapasowej. Część reguł zaadaptowano z [KagiCyber](https://github.com/kvdzidev/kagicyber) (MIT, zob. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).

## 💡 O co chodzi w 30 sekund?

Bezpieczeństwo zaczyna się od konkretnych pytań: kto ma dostęp do danych, jakie uprawnienia ma agent i co potwierdza, że poprawka działa.

**Cyber Defense Agent** łączy trzy elementy:

- **Skill** prowadzi agenta AI przez ustalenie zakresu, analizę dowodów i raport. Przegląd ekspercki jest oznaczony jako ocena modelu.
- **Lokalny CLI** zbiera wybrane dowody: osiem reguł analizy, zależności, import raportów, pasywna kontrola strony i retest. Wymaga Node.js 22+, bez zewnętrznych zależności npm.
- **Strona** pomaga wybrać jeden z siedmiu scenariuszy i skopiować brief do Codexa lub Claude Code. Nie uruchamia audytów ani nie przyjmuje plików.

Po przeglądzie otrzymujesz raport HTML z priorytetami, dowodami, ograniczeniami i planem naprawy. PDF wymaga zgody na uruchomienie lokalnej przeglądarki lub ręcznego zapisu przez Drukuj. Zmiany wymagają Twojej decyzji. Retest lokalnej reguły może potwierdzić naprawę; brak alertu w importowanym raporcie pozostaje niewystarczającym dowodem.

**Nowa ścieżka: agenci AI, skille i MCP.** [Playbook](skills/cyber-defense/references/knowledge/agent-security.md) pomaga ocenić uprawnienia narzędzi, granice zaufania, pamięć i przepływ danych. Korzysta ze źródeł OWASP Agentic 2026, ASVS 5.0.0 i MCP sprawdzonych 13 listopada 2026. To metoda przeglądu, nie automatyczny skaner MCP.

Lokalny CLI nie wywołuje modelu. Wybrany host AI może przekazywać treść rozmowy swojemu dostawcy i mieć własne opłaty. Zapytania do OSV i kontrola strony wymagają osobnych zgód.

---

## 🧠 Nowość w v0.3: skill **albo** samodzielny program

| Tryb | Kto myśli | Jak zacząć |
|---|---|---|
| **Skill w agencie** | Model Twojego agenta (Claude Code, Codex, Cursor, Antigravity, Hermes) czyta `SKILL.md` i steruje CLI | `/cyber-defense demo` lub `$cyber-defense demo` |
| **Samodzielny program** | CLI samo zbiera dowody, a podłączony model **tłumaczy wyniki, odpowiada na pytania i układa plan naprawy** | `node tools/cda.mjs connect` → `explain` / `chat` / `ui` |

### Podłącz swój model — subskrypcję, klucz API albo model lokalny

| Dostawca (`--provider`) | Rodzaj | Logowanie / klucz | Domyślny model |
|---|---|---|---|
| `claude-code` | 💳 subskrypcja Claude Pro/Max | `claude` → `/login` | domyślny CLI |
| `codex` | 💳 subskrypcja ChatGPT Plus/Pro | `codex login` | domyślny CLI |
| `openrouter` | 🔑 API — setki modeli, jeden klucz | `OPENROUTER_API_KEY` | `openrouter/auto` |
| `anthropic` | 🔑 Claude API | `ANTHROPIC_API_KEY` | `claude-opus-5-5` |
| `openai` | 🔑 OpenAI API | `OPENAI_API_KEY` | `gpt-5` |
| `ollama` | 🏠 lokalnie, nic nie wychodzi z komputera | — | `llama3.2` |

```sh
node tools/cda.mjs doctor                                      # co działa na tym komputerze (bez sieci)
node tools/cda.mjs connect --provider claude-code              # albo codex / openrouter / anthropic / openai / ollama
node tools/cda.mjs connect --provider openrouter --key-stdin < klucz.txt   # klucz poza repo, plik 0600
node tools/cda.mjs explain --from demo-before --dry-run        # pokaż DOKŁADNIE, co zostałoby wysłane
node tools/cda.mjs explain --from demo-before --send-summary   # plan naprawy po polsku → .cda/reports/explain-*.md
node tools/cda.mjs chat                                        # rozmowa z ekspertem w terminalu (/explain, /provider, /model)
node tools/cda.mjs ui                                          # Command Center w przeglądarce: widok „Ekspert AI” (klawisz 4)
```

**Granice są w kodzie, nie w obietnicach:** model nie ma narzędzi, plików ani powłoki; dostaje tylko zredagowany skrót ustaleń (priorytet, obszar, tytuł, wskazówka naprawy) — bez treści plików, ścieżek, cookies i sekretów. Każde wysłanie wymaga flagi zgody (`--send-summary`, `--send-question`), stała lista adresów, bez przekierowań, limity rozmiaru i czasu. Odpowiedź jest oczyszczana i zawsze oznaczona jako **ocena modelu** — nie zamyka żadnego ustalenia bez retestu. Szczegóły: [docs/MODEL_PROVIDERS.md](docs/MODEL_PROVIDERS.md).

---

## 🤝 Jeden skill. Każdy agent.

<p align="center">
  <img src="docs/assets/agents-bar-preview.png" alt="Jeden skill. Każdy agent — Codex, Claude Code, Cursor, Antigravity, Lovable, Hermes oraz obszary audytu" width="100%" />
</p>

Nie musisz instalować osobnych wtyczek do każdego edytora. Sklonuj repozytorium i otwórz je w swoim ulubionym narzędziu — punkty wejścia w katalogach `.agents/`, `.claude/` oraz `.hermes/` prowadzą do tej samej kanonicznej instrukcji [`skills/cyber-defense/SKILL.md`](skills/cyber-defense/SKILL.md):

| Twój Agent AI | Punkt wejścia w repozytorium | Jak uruchomić w czacie? | Status integracji |
|---|---|---|---|
| **OpenAI Codex** | `.agents/skills/cyber-defense/SKILL.md` | `$cyber-defense demo` | Wspólny punkt wejścia |
| **Claude Code** | `.claude/skills/cyber-defense/SKILL.md` | `/cyber-defense demo` | Wspólny punkt wejścia |
| **Cursor** | `.agents/skills/cyber-defense/SKILL.md` | Otwórz repo i poproś o audyt | Zgodny format skilla |
| **Google Antigravity** | `.agents/skills/cyber-defense/SKILL.md` | Otwórz repo i poproś o audyt | Zgodny format skilla |
| **Lovable** | `skills/cyber-defense/SKILL.md` | Przekazanie planu / instrukcji | Przekazanie planu |
| **Hermes** | `.hermes/skills/cyber-defense/SKILL.md` | Wczytaj `skills/cyber-defense/SKILL.md` | Eksperymentalny |

---

## 🎯 Co sprawdzi Twój agent? (7 scenariuszy)

Wskaż cel. Skill dobierze lokalne narzędzia lub metodę przeglądu eksperckiego i wyjaśni, jakiego dostępu potrzebuje:

| Co piszesz agentowi | Co robi Cyber Defense Agent | Jaki dowód otrzymujesz |
|---|---|---|
| **„Sprawdź mój komputer — co zaktualizować?”** | Wypisuje zainstalowane programy i otwarte porty (Windows, macOS, Linux), sprawdza luki w OSV.dev i CISA KEV, układa plan aktualizacji | `inventory` → `advisories` → raport z priorytetami `P0–P3` i bezpieczną kolejnością aktualizacji |
| **„Czy moja strona WWW jest bezpieczna?”** | Wykonuje ograniczoną liczbę zwykłych zapytań GET i kontrolę TLS: sprawdza HTTPS, HSTS, CSP, flagi cookies, CORS i certyfikat TLS | Raport `web` z gotowymi do wklejenia nagłówkami bezpieczeństwa |
| **„Przejrzyj mój projekt przed publikacją”** | Bada zależności z 6 formatów lockfile (`npm`, `PyPI`, `Cargo`, `Go`, `Composer`, `RubyGems`), wykrywa wycieki sekretów, błędy TLS, XSS, ukryty Unicode i importuje raporty `SARIF`/`JSON` | Raporty `deps`, `review`, `import`, komentarz PR (`pr-comment`) oraz weryfikacja `retest` |
| **„Sprawdź uprawnienia mojego agenta AI”** | Przegląda zatwierdzone skille, konfigurację MCP i kod kontroli uprawnień bez ich wykonywania | Mapa uprawnień, źródła ustaleń i oznaczona ocena ekspercka z [playbooka](skills/cyber-defense/references/knowledge/agent-security.md) |
| **„Sprawdź moją bazę danych w Supabase / Postgres”** | Weryfikuje ekspozycję w sieci, uprawnienia ról oraz luki w politykach Row-Level Security (RLS) zapytaniami tylko do odczytu (bez pobierania danych z wierszy) | Przegląd według playbooka `databases.md` (100% read-only) |
| **„Czy moja sieć domowa / firmowa jest OK?”** | Pokazuje usługi wystawione przez Twój komputer i prowadzi przez listę kontrolną routera (DNS, WPS, UPnP, przekierowania portów, separacja IoT/gości) | Wynik `inventory` + uporządkowana lista kontrolna `network.md` |
| **„Chyba miałem włamanie / wyciek klucza API”** | Prowadzi krok po kroku przez pierwsze 5 minut reakcji na incydent: jak odciąć dostęp i zabezpieczyć logi bez niszczenia dowodów | Playbook pierwszej pomocy `incident-first-response.md` |

---

## 🔍 Jak to działa w praktyce? (5 kroków i drabina zgód)

<p align="center">
  <img src="docs/assets/protection-preview.png" alt="Pięć kroków audytu: Skan, Wykrycie, Raport PDF, Poprawka i Weryfikacja" width="100%" />
</p>

**Drabina zgód (`L0–L5`)** rozdziela rodzaje dostępu. Nie trzeba przechodzić wszystkich poziomów. Istniejąca zgoda obowiązuje w zatwierdzonym zakresie; nowy zakres lub wysyłanie danych wymagają osobnej decyzji:

- **`L0` Doradza** (`domyślnie`) — wyjaśnia i planuje, niczego nie dotyka.
- **`L1` Czyta zatwierdzone pliki** (`approve --yes`) — tylko dokładna lista plików, ważna przez 24h.
- **`L2` Sprawdza komputer lokalnie** (`inventory --yes`) — lista programów i portów, bez nazwy hosta i użytkownika.
- **`L3` Odpytuje bazy luk CVE** (`--share-package-names`) — wysyła nazwy, wersje i ekosystemy pakietów do OSV.dev; osobno pobiera publiczną listę CISA KEV.
- **`L4` Sprawdza Twoją stronę WWW** (`--authorized`) — kilka zwykłych, pasywnych zapytań `GET`.
- **`L5` Wdrożenie zmian** (`Twoja decyzja`) — agent przygotowuje łatkę i plan cofnięcia; zmiany wdrażasz Ty.

---

## 🚀 Szybki start w 60 sekund

Wymagane: **Node.js 22+** oraz **Git**. Lokalne narzędzie CLI nie wymaga żadnych zewnętrznych pakietów npm ani płatnych kluczy API.

```sh
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/demo.mjs
```

Chcesz przejść przez interaktywne, kolorowe **Terminalowe Centrum Dowodzenia (PL/EN)** lub uruchomić **Lokalny Mini Interfejs Graficzny (GUI + Mostek Claude Code / Codex CLI)**?

```sh
# 1. Kolorowe Terminalowe Centrum Dowodzenia (wybór PL / EN na starcie, 8 komend):
node tools/cda.mjs start

# 2. Lokalny Mini Interfejs Graficzny w przeglądarce (127.0.0.1:3109) + Mostek Agentów:
node tools/cda.mjs ui

# 3. Diagnostyka i połączenie z modelem (subskrypcja Claude/ChatGPT, OpenRouter, Ollama):
node tools/cda.mjs doctor
node tools/cda.mjs chat

# 4. Bezpośredni generator komend i promptów dla Claude Code CLI / Codex CLI:
node tools/cda.mjs agent --host claude --mission code --lang pl
node tools/cda.mjs agent --host codex --mission pc --lang pl
```

<p align="center">
  <img src="docs/assets/mini-interface-preview.png" alt="Cyber Defense Agent — Command Center: wskaźnik ochrony, priorytety P0–P3, obszary i pokrycie" width="100%" />
</p>

### 🖥️ Command Center (`node tools/cda.mjs ui`) — nowość v0.3

Lokalny panel w przeglądarce (tylko `127.0.0.1`, token sesji, ścisłe CSP bez skryptów inline), w pełni po polsku i angielsku:

| Widok (klawisz) | Co daje |
|---|---|
| **Przegląd** (`1`) | Wskaźnik ochrony 0–100, werdykt, liczniki P0–P3, potwierdzone poprawki, obszary i pokrycie dowodów |
| **Audyt** (`2`) | Prowadzony audyt komputera, projektu, strony lub demo z osobną zgodą na każdy krok i osią czasu kroków |
| **Ustalenia** (`3`) | Wyszukiwarka i filtry (priorytet, obszar), szczegóły z poprawką i retestem, eksport do Markdown |
| **Ekspert AI** (`4`) | Czat z Twoim modelem (Claude Code, Codex, OpenRouter, Anthropic, OpenAI, Ollama); „Zapytaj eksperta” przy każdym ustaleniu |
| **Agenci CLI** (`5`) | Przekazanie zadania Claude Code / Codex / Hermes w tle lub skopiowanie komendy |
| **Raporty** (`6`) | Wszystkie pliki HTML/MD/JSON/PDF/SARIF z `.cda/reports` |
| **System** (`7`) | Diagnostyka środowiska bez sieci i granice bezpieczeństwa |

Skróty: `/` szuka w ustaleniach, `R` odświeża, `L` zmienia język.

Dla projektu podaj dokładne ścieżki plików, po jednej w wierszu. Zatwierdź wyświetlony zakres przed odczytem. Inwentaryzacja komputera działa lokalnie, a wyszukiwanie podatności wymaga osobnej zgody na udostępnienie nazw i wersji pakietów.

W panelu można filtrować historię i raporty oraz przejrzeć prompt przed uruchomieniem agenta. Lista zadań obejmuje przegląd zmian, plan retestu i plan użycia OpenCodeReview. [Plan rozwoju i kryteria odbioru](docs/CONTROL_CENTER_ROADMAP.md).

### Najważniejsze polecenia CLI (v0.3)

```sh
# 1. Wyznacz zakres (np. tylko pliki zmienione w Git przed commitem) i zatwierdź:
node tools/cda.mjs scope --root /sciezka/do/projektu --git-staged --name audit
node tools/cda.mjs approve --scope audit --root /sciezka/do/projektu --proposal <digest-z-wyniku-scope> --yes

# 2. Uruchom lokalny przegląd bezpieczeństwa (8 reguł v0.2: sekrety, TLS, eval, XSS, config agentów):
node tools/cda.mjs review --scope audit --name before

# 3. Sprawdź komputer lub stronę WWW (zawsze z jawną flagą zgody):
node tools/cda.mjs inventory --name pc --yes
node tools/cda.mjs advisories --inventory pc --name pc-vulns --share-package-names
node tools/cda.mjs web --url https://twoja-strona.pl --name site --authorized

# 4. Wygeneruj ciemny raport wizualny HTML + PDF (po polsku) oraz panel na żywo:
node tools/cda.mjs report --name raport-audytu --from before --from site --lang pl --pdf
node tools/cda.mjs dashboard --scope audit --lang pl

# 5. Wyjaśnij wyniki prostym językiem z podłączonym modelem (najpierw podgląd, potem zgoda):
node tools/cda.mjs explain --from before --from site --dry-run
node tools/cda.mjs explain --from before --from site --send-summary --question "Co naprawić przed publikacją?"

# 6. Wygeneruj podsumowanie Markdown gotowe do komentarza w GitHub Pull Request:
node tools/cda.mjs pr-comment --scope audit --retest after-check
```

---

<a id="codex"></a>
### Uruchomienie w OpenAI Codex
Otwórz sklonowane repozytorium w aplikacji Codex lub uruchom w terminalu `codex`, a następnie wpisz:
```text
$cyber-defense demo
```

<a id="claude-code"></a>
### Uruchomienie w Claude Code
W katalogu repozytorium uruchom `claude`, a następnie wpisz:
```text
/cyber-defense demo
```

<a id="hermes-experimental"></a>
### Uruchomienie w Hermes (eksperymentalne)
Otwórz repozytorium w środowisku Hermes i poproś agenta o wczytanie [`skills/cyber-defense/SKILL.md`](skills/cyber-defense/SKILL.md) oraz wykonanie kroków demo.

---

<a id="english-documentation"></a>
## 🇬🇧 English Documentation

**Cyber Defense Agent (v0.3)** is a Polish-born, open-source defensive security skill and zero-dependency Node.js CLI created by **[AI Evolution Polska](https://github.com/aievolutionpl)**. It turns your AI coding agent (**Codex**, **Claude Code**, **Cursor**, **Google Antigravity**, **Lovable**, **Hermes**) into a structured security reviewer.

- 🌐 **Live Interactive Presentation**: [Polish (Default)](https://aievolutionpl.github.io/cyber-defense-agent/) · [English Version](https://aievolutionpl.github.io/cyber-defense-agent/en/)
- 📄 **Sample Visual PDF Report**: [English PDF](examples/sample-audit-report.pdf) · [Polish PDF](examples/sample-audit-report-pl.pdf)

The website includes a seven-scenario brief planner for Codex and Claude Code. The new [agent-security playbook](skills/cyber-defense/references/knowledge/agent-security.md) covers skills, MCP permissions, memory and trust boundaries. It is a read-only review method, not an automatic MCP scanner. When the skill runs inside your AI host, the host has its own data-handling settings and costs.

### New in v0.3 — skill *or* standalone program
Use it as a skill inside your agent, or as a program that connects to **your own model**: the logged-in **Claude Code** or **Codex** CLI (your Claude Pro/Max or ChatGPT Plus/Pro subscription), an **OpenRouter**, **Anthropic** or **OpenAI** API key, or a local **Ollama** model.

```sh
node tools/cda.mjs doctor                                   # local readiness check, no network
node tools/cda.mjs connect --provider openrouter --key-stdin < key.txt
node tools/cda.mjs explain --from demo-before --dry-run     # exactly what would be sent
node tools/cda.mjs explain --from demo-before --send-summary --lang en
node tools/cda.mjs chat --lang en                           # interactive security expert
```

The model gets **no tools, files or shell** — only a bounded, redacted brief (priority, area, title, fix hint). Every transmission needs an explicit flag; output is sanitized and labelled model judgment. See [docs/MODEL_PROVIDERS.md](docs/MODEL_PROVIDERS.md).

### Key Capabilities
1. **One Skill, Every Agent**: Drop-in `.agents/skills`, `.claude/skills`, and `.hermes/skills` entry points backed by ten knowledge documents (`skills/cyber-defense/references/knowledge/`).
2. **Seven Review Scenarios**:
   - **Computer & Server (`inventory` → `advisories`)**: Lists installed packages and listening ports on Windows, macOS, and Linux; checks OSV.dev and CISA KEV.
   - **Website & Web App (`web`)**: Passive HTTP/TLS posture check (HTTPS, HSTS, CSP, cookies, CORS, certificate).
   - **Code & Dependencies (`deps`, `review`, `import`)**: Parses 6 lockfile ecosystems, detects hardcoded secrets, `NEXT_PUBLIC_`/`VITE_` client secret exposure (`CDA-PUBLIC-001`), hidden bidirectional/zero-width Unicode in agent instructions (`CDA-AGENT-001`), dangerous flag bypasses (`CDA-AGENT-002`), DOM XSS sinks (`CDA-XSS-001`), and imports Gitleaks/Trivy/OSV/SARIF reports.
   - **AI Agents, Skills & MCP**: Read-only configuration and source review of tool authority, consent, memory isolation and data flow; expert judgment, not a new scanner.
   - **Databases, Networks & Incident First Response**: Read-only guided playbooks.
3. **Visual HTML/PDF Reports & Live Dashboard**: Run `node tools/cda.mjs report --pdf` and `node tools/cda.mjs dashboard` to generate dark executive reports and a self-refreshing local dashboard before applying any fixes.
4. **Strict Consent Ladder**: Every file read, inventory query, OSV lookup, or passive web check requires an explicit CLI consent flag. Tools are 100% read-only.

### Quick Start (English)
```sh
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/demo.mjs
```

---

## 🛠️ Rozwój strony i weryfikacja jakości

```sh
npm ci
npm run dev     # serwer deweloperski: http://localhost:3107
npm run check   # check:skills + testy narzędzi + ESLint + TypeScript + Next.js static build
npm run demo    # lokalne demo na danych syntetycznych
```

Więcej dokumentacji technicznej:
- [Połączenie z modelem: subskrypcje, API, Ollama](docs/MODEL_PROVIDERS.md)
- [Audyt produktu v0.3 i dalsze kroki](docs/AUDIT.md)
- [Architektura i granice zaufania](docs/ARCHITECTURE.md)
- [Model zagrożeń (Threat Model)](docs/THREAT_MODEL.md)
- [Integracja skanerów (Gitleaks, Trivy, OSV, SARIF)](docs/SCANNER_INTEGRATIONS.md)
- [Zgodność z hostami agentów](docs/HOST_COMPATIBILITY.md)
- [Odpowiedzialne użycie](docs/RESPONSIBLE_USE.md) · [Prywatność](PRIVACY.md) · [Polityka bezpieczeństwa](SECURITY.md)

---

## 🏆 Kredyty i Licencja

Projekt stworzony i rozwijany przez **[AI Evolution Polska](https://github.com/aievolutionpl)** (`@aievolutionpl`).
Kod źródłowy udostępniany jest na otwartej licencji **[MIT](LICENSE)**.
# Local dashboard and Codex console

The dashboard now connects six workflows:

1. **Explain this** opens a report-source selector and the exact privacy-limited
   summary to share with Codex. Nothing is sent until you approve it.
2. Type `sprawdz projekt`, `sprawdź stronę`, `check computer` or choose a shortcut
   in **AI terminal**. Review the plan and approve it; progress and reports appear
   below the conversation. The existing approval steps remain in force.
3. Name conversations, select them from history and continue after reopening the
   panel. New conversations resume their exact native Codex thread. Responses support
   bold text and fenced code with copying; status shows real phases and elapsed time.
4. New reports start with a decision page for the owner, followed by technical evidence.
5. **Compare results** shows added, remaining, unverified-disappeared and historically
   confirmed findings, with HTML/PDF export. Confirmation needs a matching saved retest.
6. **Codex connection & model** checks installed CLI and sign-in and accepts an optional
   model ID from your account. Login remains in your own terminal (`codex login`).

Legacy sessions replay bounded context; new sessions use the stored Codex thread ID.
Local chat transcripts and reports remain private files under ignored `.cda/`.

Start `node tools/cda.mjs ui --lang pl --port 3111` and open http://127.0.0.1:3111.
The overview shows actual review history and completed steps, not a security score.
Choose **New review** to run the synthetic demo or select an explicitly approved target.
Open **My reports** for self-contained HTML and **Create PDF**. PDF export runs local
Chrome/Edge with an isolated temporary profile; the generated file is downloaded separately.

**AI terminal** connects to the installed, signed-in Codex CLI. Sending a message
starts a read-only `codex exec` turn with the canonical Cyber Defense skill and a
bounded fallback context (up to 40 recent messages). It is an advisory chat,
not an unrestricted shell. Reviews and PDF generation use their approval controls.
Messages are sent to the configured Codex provider under your account and billing;
do not paste secrets. Stop cancels the current process; New chat resets the selected
context without deleting local session history. Sessions and reports remain in ignored `.cda/`.
