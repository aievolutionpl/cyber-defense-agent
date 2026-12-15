<p align="center"><img src="docs/assets/cyber-defense-banner.png" alt="Cyber Defense Agent — Detect, Analyse, Fix, Verify" width="1200" /></p>
<p align="center"><sub>Wizualizacja koncepcyjna: przykładowe dane, nie rzeczywisty dashboard. Naprawy wykonuje uprawniony operator, a retest potwierdza wynik wyłącznie w sprawdzonym zakresie. Threat Radar nie jest monitoringiem ataków na żywo.</sub></p>

# Cyber Defense Agent

**Lokalne centrum przeglądu cyberbezpieczeństwa i zarządzania dowodami.**

Cyber Defense Agent to otwartoźródłowy program rozwijany przez [AI Evolution Polska](https://github.com/aievolutionpl). Pomaga developerom i specjalistom IT identyfikować problemy bezpieczeństwa w kodzie, na komputerach oraz w autoryzowanych aplikacjach internetowych, ustalać priorytety napraw i weryfikować efekty zmian. Działa samodzielnie; integracja z AI jest opcjonalna.

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-84CCCF?style=flat-square) ![Local first](https://img.shields.io/badge/Architecture-local--first-84CCCF?style=flat-square) ![License MIT](https://img.shields.io/badge/License-MIT-84CCCF?style=flat-square)

[Polski](README.md) · [English](README.en.md) · [Szybki start](#szybki-start-w-60-sekund) · [Przykładowy raport PDF](examples/sample-audit-report-pl.pdf)

[Website / Strona WWW](https://aievolutionpl.github.io/cyber-defense-agent/) · [English website](https://aievolutionpl.github.io/cyber-defense-agent/en/) · [GitHub Actions](https://github.com/aievolutionpl/cyber-defense-agent/actions) · [MIT](LICENSE)

## Możliwości programu

| Moduł | Co zapewnia |
| --- | --- |
| Command Center Next | Lokalny panel PL/EN, onboarding, historia dowodów, wyszukiwanie zapisanych obserwacji CVE i przegląd aktualizacji |
| [Stan zasobów](docs/FLEET.md) | Raporty → Stan zasobów → Wypróbuj demo. Otwórz lokalny eksport JSON z Wazuh, ClamAV, Restic i AdGuard Home. |
| Computer Security | Inwentaryzacja oprogramowania i portów, kontrola stanu systemu, zapory, szyfrowania oraz dostępnych informacji o aktualizacjach |
| Code & Dependency Review | Ograniczona analiza zatwierdzonych plików, zależności oraz import raportów skanerów JSON/SARIF |
| Website Security | Pasywny przegląd autoryzowanej witryny, TLS, nagłówków, cookies i wybranych konfiguracji |
| Threat Radar | Opcjonalne godzinne odświeżanie publicznego katalogu CISA KEV podczas pracy lokalnego serwera i dopasowanie do zapisanych CVE |
| Patch Planning | Informacje o aktualizacjach i propozycje działań; instalację wykonuje uprawniony operator |
| AI Security Review | Eksperckie playbooki dotyczące agentów, skilli, MCP, baz danych, sieci i reakcji na incydenty; nie są to automatyczne skanery tych obszarów |
| AI Analyst | Opcjonalne wyjaśnianie wyników i planowanie napraw z wybranym dostawcą modelu |
| Reports & Retest | Raporty lokalne HTML, Markdown, JSON, opcjonalnie PDF, porównanie wyników i weryfikacja napraw w zakresie porównywalnych kontroli |

<a id="szybki-start-w-60-sekund"></a>
## Szybki start

**Portable (wersja rozwojowa):** pobierz archiwum dla swojego systemu z udanego workflow [Portable packages](https://github.com/aievolutionpl/cyber-defense-agent/actions), rozpakuj do własnego katalogu i uruchom `Start-Cyber-Defense.cmd` (Windows) albo `Start-Cyber-Defense.command` (macOS/Linux). Pakiet zawiera Node.js; nie wymaga Git ani npm. Na macOS/Linux można też użyć `sh Start-Cyber-Defense.command`. Publiczne, podpisane instalatory nie są jeszcze dostępne. Na ekranie startowym znajdziesz demo i opcjonalną konfigurację AI. Zobacz [instrukcję portable](docs/PORTABLE.md).


**Wymagania:** Git oraz Node.js 22 lub nowszy. Lokalny CLI i demo nie wymagają instalacji zależności npm ani klucza API.

```bash
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/cda.mjs ui --lang pl
```

1. Otwórz adres podany w terminalu (domyślnie `http://127.0.0.1:3109/command-center?lang=pl`).
2. Wybierz **Otwórz demo → Uruchom demo**. Zobaczysz raport przed zmianą i po niej na przykładowych danych.
3. Wróć do Command Center i włącz **Pokaż demo**. Aby sprawdzić własny projekt, wybierz **Projekt i kod**, wpisz katalog i listę plików, a następnie zatwierdź zakres.
4. Przeczytaj sekcję **Co zrobić dalej?** i samodzielnie wprowadź zweryfikowaną poprawkę.
5. Wybierz **Sprawdź ponownie** i zatwierdź tę samą listę. Wynik pokaże potwierdzone naprawy, nadal obecne problemy, brak danych i nowe ustalenia.

Zatrzymanie serwera: **Ctrl+C**. Jeśli port jest zajęty, użyj np. `node tools/cda.mjs ui --lang pl --port 3111`.

[Pełna instrukcja pierwszego uruchomienia](docs/GETTING_STARTED.md)

## Jak działa Cyber Defense Agent

```text
Wybór celu → zatwierdzenie zakresu → zebranie dowodów
     → raport i priorytety → plan naprawy → retest
```

Program rozdziela obserwacje narzędzi od oceny modelu. Raport zawiera ustalenia, ich podstawę, ograniczenia, rekomendacje i sposób weryfikacji. Brak alertów nie jest gwarancją bezpieczeństwa. Naprawę można uznać za potwierdzoną wyłącznie w zakresie odpowiedniego, porównywalnego retestu.

### Obsługa Command Center

![Command Center z sześcioma przykładowymi raportami i globusem 3D](docs/assets/command-center-pl.jpg)

*Zrzut lokalnego panelu z włączonymi danymi demo. Łuki na globusie są ilustracją. Możesz go obracać myszą, dotykiem lub strzałkami i zatrzymać animację.*

- W **Przeglądzie** wybierz priorytet P0–P3, aby znaleźć raporty z takimi ustaleniami. Liczniki sumują obserwacje w zapisanych raportach. Ten sam problem może pojawiać się wielokrotnie.
- **Nowy audyt** otwiera wybór scenariusza. Skróty na globusie prowadzą do formularzy. Sam wybór niczego nie uruchamia.
- W **Raportach** wyszukaj nazwę, odfiltruj niepełne lub starsze wyniki i otwórz szczegóły ustaleń oraz retestów. **Projekty** i **Ustalenia** prowadzą do powiązanych narzędzi.
- Otwórz **Historię audytów** i wybierz okres. Kliknij kolumnę, użyj suwaka lub włącz odtwarzanie. Każda kolumna pokazuje ustalenia P0–P3 z jednego raportu. [Zobacz przykład z ośmioma syntetycznymi raportami](docs/assets/audit-history-pl.jpg).
- W **Porównaj audyty kodu** wybierz dwa lokalne raporty z tego samego projektu. Wynik rozdziela nowe i nadal obecne ustalenia, przypadki do weryfikacji oraz naprawy potwierdzone zapisanym retestem. **Zaplanuj retest z AI** otwiera formularz dla późniejszego raportu. Wysyłka wymaga osobnej zgody.
- Naciśnij **Ctrl+K**, **⌘K** lub **/**, aby znaleźć raport, priorytet, CVE lub widok. W szczegółach raportu możesz filtrować według priorytetu i przeglądać po 12 pozycji. Panel obejmuje pierwszych 400 ustaleń. Pełną listę znajdziesz w źródle JSON.
- **Threat Radar** pozwala wyszukać zapisane CVE. W **Aktualizacjach** znajdziesz zgłoszenia z poszczególnych raportów. Instalację wykonujesz samodzielnie.
- Wybierz **Omów z AI** przy raporcie lub przejdź do **Agenci AI**. Wskaż dostawcę i zadanie, a następnie kliknij **Przygotuj podgląd**. Sprawdź odbiorcę, instrukcje i skrót do 30 ustaleń. Możesz skopiować treść albo osobno zaakceptować jedną wysyłkę. Konfigurację i test połączenia znajdziesz w **Konfiguracji AI**.

Aby włączyć Threat Radar, zaakceptuj połączenia z CISA.gov w danej sesji i kliknij **Włącz monitoring katalogu**. Katalog jest pobierany od razu i później co godzinę, podczas pracy serwera. Dopasowanie do maksymalnie 300 wyświetlanych obserwacji odbywa się lokalnie. Nie wysyła listy CVE ani urządzeń. Przycisk **Zatrzymaj** wyłącza dalsze pobieranie. Po restarcie wymagana jest ponowna zgoda. Wynik dopasowania nie dowodzi, że urządzenie nadal jest podatne.

## Obsługa z terminala

```bash
node tools/cda.mjs --help
node tools/demo.mjs --lang pl
node tools/cda.mjs doctor --lang pl
node tools/cda.mjs start --lang pl
```

### Przykłady audytów

Uruchamiaj wyłącznie na własnych lub autoryzowanych zasobach. Flagi zgody stosuj dopiero po zatwierdzeniu konkretnej operacji.

```bash
# Lokalna kontrola komputera
node tools/cda.mjs inventory --name pc --yes
node tools/cda.mjs posture --name pc-posture --yes

# Opcjonalne sprawdzenie podatności (wysyła nazwy i wersje pakietów do OSV)
node tools/cda.mjs advisories --inventory pc --name pc-vulns --share-package-names

# Pasywny przegląd autoryzowanej witryny (zastąp adres)
node tools/cda.mjs web --url https://example.com --name site --authorized

# Raport na podstawie zapisanych danych
node tools/cda.mjs report --name security-report --from pc-posture --from pc-vulns --lang pl
```

W audycie kodu użyj formularza w panelu albo komend `scope`, `approve`, `review` i `retest`. Najpierw zatwierdź dokładną listę plików. Raporty znajdują się w `.cda/reports/`. PDF możesz przygotować przez opcję `--pdf` po wyrażeniu zgody na uruchomienie lokalnej przeglądarki lub przez jej funkcję drukowania.

## Integracja ze sztuczną inteligencją

Nie potrzebujesz AI do przeprowadzenia lokalnego demo. Opcjonalnie podłącz Codex, Claude Code, OpenRouter, Anthropic, OpenAI, Google Gemini (API), Ollama lub własny lokalny serwer zgodny z OpenAI API. Dostępność i koszty zależą od dostawcy oraz konfiguracji.

```bash
node tools/cda.mjs providers
node tools/cda.mjs connect --provider codex
node tools/cda.mjs explain --from demo-before --dry-run
```

Sprawdź podgląd skrótu, a dopiero po akceptacji użyj `--send-summary`. Wbudowana ścieżka wyjaśniania przekazuje ograniczony, zredagowany skrót. Zewnętrzne hosty agentów mają własne mechanizmy uprawnień oraz zasady przesyłania danych.

<a id="codex"></a>
<a id="uruchomienie-w-openai-codex"></a>
### OpenAI Codex

Otwórz repozytorium w Codexie i wpisz:

```text
$cyber-defense demo
```

<a id="claude-code"></a>
<a id="uruchomienie-w-claude-code"></a>
### Claude Code

Otwórz repozytorium w Claude Code i wpisz:

```text
/cyber-defense demo
```

<a id="hermes-experimental"></a>
### Pozostałe hosty

Skorzystaj z kanonicznego [SKILL.md](skills/cyber-defense/SKILL.md). Zgodność Cursor, Antigravity, Hermes i innych hostów zależy od środowiska; nie jest to obietnica natywnej integracji z każdym produktem. [Dokumentacja hostów](docs/HOST_COMPATIBILITY.md) · [Dostawcy modeli](docs/MODEL_PROVIDERS.md).

## Bezpieczeństwo i ograniczenia

- Panel wiąże się z lokalnym adresem loopback; żądania wykonawcze i nowe API dowodów wymagają tokenu sesji. Nie wystawiaj panelu bezpośrednio do Internetu.
- Odczyt plików wymaga zatwierdzonego zakresu; zapytania do zewnętrznych baz i transmisje do modelu wymagają odpowiednich zgód.
- Oznaczone demo jest domyślnie wykluczone z Command Center Next. Pochodzenie nieoznaczonych raportów nie jest automatycznie potwierdzone.
- Program nie jest antywirusem, EDR, usługą SOC 24/7 ani systemem automatycznego wdrażania poprawek. Monitoring dotyczy publicznego katalogu KEV, nie telemetrii floty.
- Traktuj raporty jako pomoc w podejmowaniu decyzji, nie certyfikat zgodności ani pełny test penetracyjny.

## Rozwój i dokumentacja

```bash
npm ci
npm run check
npm run build
npm run dev
```

`npm run check` uruchamia kontrolę skilli, testy, lint, typecheck i build strony. Zależności npm są potrzebne do developmentu strony, nie lokalnego CLI.

| Dokument | Zakres |
| --- | --- |
| [Getting started](docs/GETTING_STARTED.md) | Pierwsze uruchomienie PL/EN |
| [Architecture](docs/ARCHITECTURE.md) | Architektura programu |
| [Threat model](docs/THREAT_MODEL.md) | Granice zaufania i zagrożenia |
| [Roadmap](docs/COMMAND_CENTER_NEXT.md) | Wdrożone funkcje i kolejne etapy |
| [Scanner integrations](docs/SCANNER_INTEGRATIONS.md) | Import raportów z narzędzi |
| [Security policy](SECURITY.md) / [Privacy](PRIVACY.md) | Zgłaszanie podatności i prywatność |

## Licencja

Projekt rozwijany przez **AI Evolution Polska**. Licencja [MIT](LICENSE). Informacje o wykorzystanych komponentach i źródłach: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<a id="english-documentation"></a>
## English documentation

Read the complete [English README](README.en.md).

## Rdzeń bezpieczeństwa

Wspólny runner wbudowanych modułów, wersjonowana paczka reguł, lokalny dziennik uruchomień i ograniczona historia ustaleń kodu. Audyt web jest ograniczony do publicznych adresów i zatwierdzonego hosta. Nowe API normalizuje zapisane raporty; nie zastępuje jeszcze oryginalnych dowodów. [Decyzje architektoniczne i ograniczenia](docs/SECURITY_CORE_MIGRATION.md).

### Modele lokalne / BYOM

W sekcji **Konfiguracja AI** wybierz Ollama (port 11434) albo **Własny model lokalny** (domyślnie 1234, np. LM Studio). Uruchom zaufany serwer lokalnie, pobierz listę modeli, wybierz identyfikator, zapisz konfigurację i przetestuj połączenie. Możesz ustawić inny port. Połączenia kierowane są bezpośrednio na 127.0.0.1, bez przekierowań i bez automatycznego przełączania na chmurę. Lokalny serwer musi rzeczywiście wykonywać inferencję offline; sam adres loopback nie gwarantuje tego. [Instrukcja PL/EN](docs/LOCAL_MODELS.md).
