# Cyber Defense Agent — Getting started

> Local-first security review and evidence. Not an endpoint protection or automatic remediation service.

## Polski

### 1. Uruchomienie
Wymagania: Git i Node.js 22+. Demo oraz lokalny panel nie wymagają konta AI ani instalacji pakietów npm.

```sh
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/cda.mjs ui --lang pl
```

Otwórz lokalny adres podany w terminalu. W panelu wybierz **Otwórz demo → Uruchom demo**. Wybór scenariusza otwiera formularz i nie uruchamia audytu automatycznie. Przykładowy raport powstaje na danych syntetycznych. Wróć do Command Center i włącz **Pokaż demo**, aby zobaczyć go na wykresie. Zatrzymaj lokalny serwer przez Ctrl+C.

### 2. Wybierz właściwy audyt
| Scenariusz | Zakres | Zgoda |
|---|---|---|
| Demo | Syntetyczne dane | Uruchomienie demo |
| Komputer | Lokalna inwentaryzacja | Odczyt; osobno zapytania o podatności |
| Kod | Wybrany katalog i pliki | Dokładna lista plików |
| WWW | Autoryzowany adres | Zgoda na pasywną kontrolę |

### 3. Przeczytaj wyniki
Sprawdź dowody, zakres, priorytet oraz ograniczenia. Historyczne obserwacje CVE nie są telemetrią na żywo ani dowodem wykorzystania podatności na konkretnym urządzeniu. Brak wyników nie dowodzi bezpieczeństwa. Panel domyślnie pomija oznaczone raporty demo. Pozostałe dane mogą mieć nieznane pochodzenie.

### Opcjonalny monitoring katalogu KEV

W Threat Radar zaznacz zgodę na pobieranie publicznego katalogu CISA i kliknij Włącz monitoring katalogu. Aktualizacja odbywa się co godzinę podczas działania serwera. Lista urządzeń ani CVE nie jest wysyłana do CISA; dopasowanie odbywa się lokalnie na zapisanych obserwacjach (maks. 300). Zatrzymaj monitoring przyciskiem Stop lub zamknij serwer. Wynik nie potwierdza, że dana podatność nadal dotyczy komputera.

### 4. Naprawa
Zweryfikuj zalecenie, zaplanuj kopię zapasową i kontrolowaną zmianę. Po zmianie otwórz wynik projektu i wybierz **Sprawdź ponownie**. Zatwierdź listę plików. Panel porówna bieżące wyniki z wybranym audytem i zachowa oba raporty. Dla komputera i strony powtórz przegląd za osobną zgodą i ręcznie porównaj raporty. Nie traktuj samej rekomendacji AI jako potwierdzenia naprawy.

### 5. Opcjonalny agent AI
W **Konfiguracji AI** wybierz dostawcę, zapisz ustawienia i opcjonalnie przetestuj połączenie. Test wymaga oddzielnej zgody i może generować koszt.

W **Raportach** wybierz raport i **Omów z AI**. W widoku projektu możesz też wybrać **Wyjaśnij mi to → Wybierz innego agenta**. Panel przeniesie tylko wybór raportu. Wybierz dostawcę i zadanie (priorytety, plan naprawy lub retest). Kliknij **Przygotuj podgląd**. Sprawdź instrukcje i skrót, a następnie skopiuj je albo zatwierdź jednorazową wysyłkę. Zmiana zadania, raportu lub dostawcy wymaga nowego podglądu. Rozmowy z Codexem pozostają osobnym narzędziem.

### Rozwiązywanie problemów
- Jeśli terminal nie rozpoznaje node, zainstaluj Node.js 22+ i otwórz nowy terminal.
- Jeśli adres lokalny nie działa, sprawdź czy proces nadal działa i użyj adresu wydrukowanego przez CLI.
- Jeśli dashboard jest pusty, uruchom demo lub uprawniony audyt. Włącz widoczność demo, jeśli chcesz obejrzeć raporty demonstracyjne.
- Jeśli sesja wygasła po restarcie procesu, otwórz ponownie stronę lokalną.
- Nie wystawiaj lokalnego panelu bezpośrednio do internetu.

## English

Install Git and Node.js 22+, clone the repository using the command above, then run `node tools/cda.mjs ui --lang en`. Open the address printed by the CLI, choose **Open demo → Run demo**. No AI account or npm dependency installation is required for the local demo.

Choose computer, code or an authorised website for subsequent reviews. Each selection opens the existing consent-aware form. Review evidence, scope and limitations before making a change. Apply repairs only through an authorised process. For projects, choose **Check again** and approve the same file list to compare with the selected review. For computers and websites, repeat the review with fresh consent and compare reports manually.

Command Center shows saved reports. Turn on **Include demo** to see the synthetic reports. Unlabelled data can have unknown provenance. Keep this panel private.

Use **AI setup** to configure a provider. A separate connection test requires consent and may incur charges. In **Reports**, open a report and choose **Discuss with AI**. From a project, **Explain this → Choose another agent** carries over only the report selection. Choose an agent and task, then **Prepare preview**. Check the instructions and brief before copying or approving one send. Changes require a fresh preview. Native Codex conversations are separate.

See [security policy](../SECURITY.md), [README](../README.md), and [implementation roadmap](COMMAND_CENTER_NEXT.md).
