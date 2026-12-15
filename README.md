# Cyber Defense Agent

[English](README.en.md) · [Szybki start](#szybki-start) · [Plan napraw](#plan-napraw) · [Strona](https://aievolutionpl.github.io/cyber-defense-agent/) · [Raport demo PDF](examples/sample-audit-report-pl.pdf) · [MIT](LICENSE)

**Lokalny panel do przeglądu kodu, komputera i własnej strony WWW.** Otwórz raport, wybierz najpilniejsze zadanie i sprawdź efekt poprawki w tym samym zakresie. Demo działa bez konta, klucza API i instalowania pakietów npm. AI jest opcjonalna.

<a id="szybki-start-w-60-sekund"></a>
## Szybki start

Zainstaluj **Git i Node.js 22+** lub skorzystaj z [wersji portable](docs/PORTABLE.md). W terminalu wykonaj poniższe polecenia. Demo korzysta z osobnej kopii przykładowego projektu.

```bash
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/demo.mjs --lang pl
node tools/cda.mjs ui --lang pl
```

1. Otwórz adres z terminala, domyślnie `http://127.0.0.1:3109/command-center?lang=pl`. Włącz **Pokaż demo**.
2. Naciśnij **Ctrl+K** lub **⌘K**, wpisz `demo-before` i wybierz raport. Znajdziesz w nim **P1** dla zależności lodash 4.17.20.
3. Otwórz **Plan napraw**. Zmień etap na **W toku**, a następnie **Do retestu**. Zobacz, jak sprawdzić poprawkę.
4. W **Historii audytów** porównaj `demo-before` z `demo-after`. Demo zmienia wersję w kopii pliku na 4.17.21. Zapisany retest potwierdza tę konkretną poprawkę.

Raport HTML znajdziesz w `.cda/reports/demo-report.html`. Jeśli nie masz jeszcze raportów, wybierz w panelu **Otwórz demo → Uruchom demo**. Zatrzymasz serwer przez **Ctrl+C**.

![Plan napraw sklepu z sześcioma zadaniami, opisem wpływu i instrukcją weryfikacji](docs/assets/repair-plan-pl.jpg)

*Panel z osobnym, fikcyjnym przykładem sklepu. W [widoku głównym](docs/assets/command-center-pl.jpg) globus 3D służy do wyboru formularza audytu. Możesz obracać go strzałkami i zatrzymać animację.*

## Plan napraw

Wybierz raport i priorytet P0–P3. Kolejka pokazuje najpilniejsze zadania na początku. Każde ma własny etap, a obok zobaczysz dostępne zalecenia i sposób weryfikacji.

| Etap | Następny krok |
| --- | --- |
| Do zrobienia | Sprawdź dowód, zakres i wpływ na użytkowników. |
| W toku | Przygotuj zmianę i sposób jej cofnięcia. Wprowadź ją w zatwierdzonym zakresie. |
| Do retestu | Powtórz kontrolę. Tylko porównywalny retest może potwierdzić naprawę. |

- Przyciski z licznikami filtrują kolejkę. **Kopiuj listę bez nazw** kopiuje cały plan z numerami, priorytetami, obszarami i etapami. Pomija tytuły, ścieżki i dowody.
- Etapy zapisują się w `.cda/plans/` dla danej wersji raportu. Nowy raport ma własny plan. W razie konfliktu odśwież panel przed kolejną zmianą.
- **Podsumowanie dla klienta / PDF** pokazuje same liczniki i opcjonalną nazwę firmy. Nazwa pozostaje w otwartym oknie. Przed zapisem do PDF sprawdź podgląd i wyłącz nagłówki przeglądarki.
- Przycisk **Wznów z poprzedniego planu** przenosi aktywne zadania z najbliższego wcześniejszego raportu do etapu „W toku”. Wymaga pełnych lokalnych kontroli tego samego zakresu i zgodnych ustaleń. Nie nadpisuje zadań w toku ani gotowych do retestu. Historia pokazuje liczbę ustaleń, a nie potwierdzone naprawy.
- **Omów naprawy z AI** i **Zaplanuj retest z AI** ustawiają raport i zadanie w formularzu. Sprawdź, co zawiera skrót całego raportu. Wysyłka wymaga osobnej zgody.

### Jak odczytać wynik

| Wynik | Znaczenie |
| --- | --- |
| `confirmed_fixed` | Powtórzona kontrola potwierdziła poprawkę w danym zakresie. |
| `still_present` | Kontrola ponownie wykryła problem. |
| `insufficient_data` | Brakuje porównywalnych dowodów. Przykład znajdziesz w `demo-no-data`. |

[Historia audytów na przykładzie](docs/assets/audit-history-pl.jpg) pokazuje osobne zapisy. Ten sam problem może pojawiać się kilka razy. Zniknięcie wpisu z importu wymaga weryfikacji. Etap zadania pozostawia liczbę ustaleń i wynik retestu bez zmian.

## Praca z własnymi danymi

Pracuj wyłącznie na zasobach, do których masz uprawnienia. Wybierz **Nowy audyt** i sprawdź zakres w formularzu. Dla projektu podaj katalog oraz dokładną listę plików. Po ręcznej zmianie wybierz **Sprawdź ponownie** i potwierdź ten sam zakres.

| Widok | Co możesz zrobić |
| --- | --- |
| Projekt i kod | Przejrzeć zatwierdzone pliki i zależności lub [zaimportować JSON albo SARIF](docs/SCANNER_INTEGRATIONS.md). Narzędzie nie uruchamia kodu projektu. |
| Komputer i aktualizacje | Po zgodzie sprawdzić lokalne ustawienia, oprogramowanie, porty i dostępne informacje o aktualizacjach. Instalację wykonuje operator. |
| Strona WWW | Pasywnie sprawdzić wskazany publiczny adres, TLS, nagłówki i ustawienia ciasteczek. |
| Raporty i historia | Filtrować raporty, odtworzyć historię i porównać audyty kodu z tego samego projektu. Panel obejmuje do 200 raportów i pierwszych 400 ustaleń w szczegółach raportu. Pełne dane są w JSON. |
| [Stan zasobów](docs/FLEET.md) | Raporty → Stan zasobów → Wypróbuj demo. Otwórz lokalny eksport JSON z Wazuh, ClamAV, Restic i AdGuard Home. |
| Threat Radar | Wyszukać zapisane CVE. Po zgodzie panel pobiera katalog CISA KEV od razu i co godzinę podczas pracy serwera. Dopasowanie do maks. 300 obserwacji odbywa się lokalnie. |
| Agenci AI | Przygotować podgląd, ustalić priorytety lub zaplanować retest. [Poradniki eksperckie](docs/EXPERT_CAPABILITIES.md) obejmują też agentów, MCP, bazy danych i reakcję na incydenty. |

**Prywatność.** Zachowaj katalog `.cda/` dla siebie. Może zawierać ścieżki i dowody. Panel działa na adresie lokalnym i korzysta z tokenu sesji. Nie wystawiaj go do internetu. Demo jest domyślnie ukryte. Zewnętrzne zapytania i użycie modeli wymagają odrębnych zgód.

## Obsługa z terminala

```bash
node tools/cda.mjs --help
node tools/demo.mjs --lang pl
node tools/cda.mjs doctor --lang pl
node tools/cda.mjs start --lang pl
```

### Raport zasobów offline

Wygeneruj [przykładowy raport](docs/assets/fleet-demo.png) dla 29 fikcyjnych zasobów. Otwórz plik HTML w przeglądarce. Jeśli plik już istnieje, wybierz inną nazwę.

```bash
node tools/fleet.mjs --demo --lang pl > fleet-demo.html
```

[Instrukcja importu](docs/FLEET.md) wyjaśnia, jak wczytać zatwierdzone eksporty i odczytać wynik oraz pokrycie kontroli.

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

Otwórz **Command Center → Połączenia AI**. Wybierz sposób dostępu.

| Dostęp | Jak zacząć |
|---|---|
| Subskrypcja obejmująca CLI | Zaloguj się w terminalu przez `codex login` albo uruchom `claude` i wpisz `/login`. W panelu odśwież stan lokalny. Dla Codex możesz też sprawdzić logowanie. |
| OpenAI, Anthropic, Gemini lub OpenRouter | Ustaw zmienną środowiskową przed uruchomieniem panelu albo wklej klucz do próby. Dostęp API jest rozliczany oddzielnie od subskrypcji czatu. |
| Ollama, LM Studio lub llama.cpp | Uruchom zaufany serwer lokalny i podaj jego port. |

**Pobierz modele** pyta wybrany serwer o listę. Możesz też wpisać identyfikator ręcznie. Wykrycie klucza lub CLI nie potwierdza dostępu do modelu. Zatwierdź jedną wiadomość bez raportu i kliknij **Sprawdź połączenie**. Próba może zużyć limit lub środki. Wynik i czas odpowiedzi zobaczysz w tej karcie przeglądarki.

Wybierz **Zapisz jako domyślny**, aby zapamiętać wybór modelu dla danego dostawcy. Zapis klucza wymaga osobnej zgody. Plik użytkownika poza repozytorium jest niezaszyfrowany. W **Agenci AI → Przygotuj podgląd** sprawdź odbiorcę, instrukcje i skrót do 30 ustaleń. Możesz go skopiować lub zatwierdzić jedną wysyłkę.

```bash
node tools/cda.mjs providers
node tools/cda.mjs connect --provider codex
node tools/cda.mjs explain --from demo-before --dry-run
```

Dopiero po sprawdzeniu skrótu możesz zezwolić na jego wysłanie przez `--send-summary`. Zewnętrzne hosty mają własne zasady przetwarzania rozmów.

<a id="codex"></a>
<a id="uruchomienie-w-openai-codex"></a>
### OpenAI Codex

W repozytorium otwartym w Codexie wpisz `$cyber-defense demo`.

<a id="uruchomienie-w-claude-code"></a>
### Claude Code

W repozytorium otwartym w Claude Code wpisz `/cyber-defense demo`.

<a id="hermes-experimental"></a>
### Pozostałe hosty i modele lokalne

[Instrukcja skilla](skills/cyber-defense/SKILL.md) opisuje przebieg przeglądu. Możliwości Cursor, Antigravity i Hermes zależą od hosta. Zobacz [zgodność hostów](docs/HOST_COMPATIBILITY.md) i [dostawców](docs/MODEL_PROVIDERS.md).

Dla Ollama domyślny port to 11434, dla lokalnego API 1234. Przetestuj model przed zapisaniem konfiguracji. Sprawdź, czy serwer przetwarza dane lokalnie. [Konfiguracja modeli lokalnych](docs/LOCAL_MODELS.md).

## Rozwiązywanie problemów

| Objaw | Rozwiązanie |
| --- | --- |
| Panel jest pusty | Włącz **Pokaż demo** lub wygeneruj raport w tej samej kopii repozytorium. |
| Port jest zajęty | Uruchom `node tools/cda.mjs ui --lang pl --port 3111`. |
| Brak danych do porównania | Wybierz dwa lokalne audyty tego samego projektu z jednego okresu. Sprawdź kompletność i zatwierdzony zakres. |
| Chcę uruchomić program bez Git | Skorzystaj z [pakietów portable](docs/PORTABLE.md) z udanego przebiegu [GitHub Actions](https://github.com/aievolutionpl/cyber-defense-agent/actions). Zawierają Node.js. To wersje rozwojowe bez podpisanego instalatora. |

## Rozwój i dokumentacja

Do pracy nad stroną i pełnej kontroli projektu potrzebujesz zależności npm. `npm run check` obejmuje walidację skilli, testy, lint, sprawdzenie typów i statyczny build.

```bash
npm ci
npm run check
npm run demo -- --lang pl
npm run dev
```

- [Pierwsze uruchomienie](docs/GETTING_STARTED.md) · [Odpowiedzialne użycie](docs/RESPONSIBLE_USE.md) · [Prywatność](PRIVACY.md) · [Zgłoszenia bezpieczeństwa](SECURITY.md)
- [Architektura](docs/ARCHITECTURE.md) · [Rdzeń bezpieczeństwa](docs/SECURITY_CORE_MIGRATION.md) · [Model zagrożeń](docs/THREAT_MODEL.md) · [Plan rozwoju](docs/COMMAND_CENTER_NEXT.md) · [Weryfikacja](docs/VERIFICATION.md)

<a id="english-documentation"></a>
[English documentation](README.en.md) · [AI Evolution Polska](https://github.com/aievolutionpl) · [Licencja MIT](LICENSE) · [Komponenty zewnętrzne](THIRD_PARTY_NOTICES.md)
