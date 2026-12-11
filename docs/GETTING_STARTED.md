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

Otwórz lokalny adres podany w terminalu. W panelu wybierz **Command Center Next → Pierwsze kroki → Poznaj system**. Wybór scenariusza otwiera formularz i nie uruchamia audytu automatycznie. Przykładowy raport powstaje na danych syntetycznych. Zatrzymaj lokalny serwer przez Ctrl+C.

### 2. Wybierz właściwy audyt
| Scenariusz | Zakres | Zgoda |
|---|---|---|
| Demo | Syntetyczne dane | Uruchomienie demo |
| Komputer | Lokalna inwentaryzacja | Odczyt; osobno zapytania o podatności |
| Kod | Wybrany katalog i pliki | Dokładna lista plików |
| WWW | Autoryzowany adres | Zgoda na pasywną kontrolę |

### 3. Przeczytaj wyniki
Sprawdź dowody, zakres, priorytet oraz ograniczenia. Historyczne obserwacje CVE nie są telemetrią na żywo ani dowodem wykorzystania podatności na konkretnym urządzeniu. Brak wyników nie dowodzi bezpieczeństwa. Oznaczone raporty demo są domyślnie wykluczone z Command Center Next; pozostałe dane mogą mieć nieznane pochodzenie.

### Opcjonalny monitoring katalogu KEV

W Threat Radar zaznacz zgodę na pobieranie publicznego katalogu CISA i kliknij Włącz monitoring katalogu. Aktualizacja odbywa się co godzinę podczas działania serwera. Lista urządzeń ani CVE nie jest wysyłana do CISA; dopasowanie odbywa się lokalnie na zapisanych obserwacjach (maks. 300). Zatrzymaj monitoring przyciskiem Stop lub zamknij serwer. Wynik nie potwierdza, że dana podatność nadal dotyczy komputera.

### 4. Naprawa
Zweryfikuj zalecenie, zaplanuj kopię zapasową i kontrolowaną zmianę. Po wykonaniu przez uprawnionego operatora sprawdź ponownie wynik. Nie traktuj samej rekomendacji AI jako potwierdzenia naprawy.

### 5. Opcjonalny agent AI
Połącz dostępny model z istniejącego panelu, gdy potrzebujesz wyjaśnienia. Sprawdź, jakie informacje zostaną udostępnione, i potwierdź transmisję. Dane lokalne nie są automatycznie wysyłane przez Command Center Next.

### Rozwiązywanie problemów
- Jeśli terminal nie rozpoznaje node, zainstaluj Node.js 22+ i otwórz nowy terminal.
- Jeśli adres lokalny nie działa, sprawdź czy proces nadal działa i użyj adresu wydrukowanego przez CLI.
- Jeśli dashboard jest pusty, uruchom demo lub uprawniony audyt. Włącz widoczność demo, jeśli chcesz obejrzeć raporty demonstracyjne.
- Jeśli sesja wygasła po restarcie procesu, otwórz ponownie stronę lokalną.
- Nie wystawiaj lokalnego panelu bezpośrednio do internetu.

## English

Install Git and Node.js 22+, clone the repository using the command above, then run `node tools/cda.mjs ui --lang en`. Open the address printed by the CLI, choose **Command Center Next → Get started → Explore the system**, and confirm the demo. No AI account or npm dependency installation is required for the local demo.

Choose computer, code or an authorised website for subsequent reviews. Each selection opens the existing consent-aware form. Review evidence, scope and limitations before making a change. Apply repairs only through an authorised process and retest.

The dashboard displays saved reports, not live security monitoring. Labelled demos are excluded by default; unlabelled reports may have unknown provenance. Optional AI interpretation requires a separate review of transmitted information. Keep the local panel private.

See [security policy](../SECURITY.md), [README](../README.md), and [implementation roadmap](COMMAND_CENTER_NEXT.md).
