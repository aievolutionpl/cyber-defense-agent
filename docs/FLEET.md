# Offline fleet reports | Raporty zasobów

**Command Center → Raporty → Stan zasobów → Wypróbuj demo** uruchamia lokalny przykład bez dostępu do plików. Wybierz **Otwórz JSON**, aby zastąpić go własnym eksportem. **Wyczyść** usuwa podgląd. Dane nie trafiają do historii ani do AI.

**Command Center → Reports → Asset health → Try demo** opens a synthetic example. Choose **Open JSON** for your own export. Clear or reload to remove it. Only one snapshot is displayed at a time. This tab does not upload data or add it to report history or AI context.

Generate a private export using the example manifest below. Use a new filename.

```sh
node tools/fleet.mjs --root ../private --manifest fleet.json --approve backup.json --format json > ../private/summary.json
```

Open summary.json in Reports. Only cda.fleet.v1 exports up to 4 MiB are accepted. Use --asset to narrow a large export. Raw scanner files go through the CLI only. Scores are recalculated when opened, using local time. Evidence is operator-supplied and unauthenticated. Expand an asset for UTC timestamps and digest prefixes. Use the original report for full references.

## Szybki start

Pobierz ZIP tej gałęzi, rozpakuj i otwórz terminal w katalogu z plikiem package.json. Wymagany jest Node.js 22 lub nowszy. Na Windows użyj cmd lub PowerShell 7.4+. Na macOS i Linux użyj terminala. Demo działa bez instalowania pakietów. Wybierz nową nazwę pliku, bo przekierowanie nadpisuje istniejący plik.

```sh
node tools/fleet.mjs --demo > fleet-demo.html
node tools/fleet.mjs --demo --format md --mode weekly
```

Otwórz fleet-demo.html w przeglądarce. Każde uruchomienie generuje od nowa 30 dni fikcyjnej historii 29 zasobów. Aby uzyskać PDF, rozwiń potrzebne sekcje, wybierz Drukuj i sprawdź podgląd przed zapisaniem. Wynik dotyczy wyłącznie dostępnych kontroli. 100% przy pokryciu 25% oznacza jedną zaliczoną kontrolę z czterech możliwych.

![Raport demo dla 29 fikcyjnych zasobów · Standalone report for 29 synthetic assets](assets/fleet-demo.png)

## Import | Windows, macOS and Linux

Use Node 22+ from the extracted project root. No npm install required for this tool. Use a private folder outside Git. Create fleet.json there with the following structure. The operator controls the manifest. Use aliases only and never include credentials, personal names, raw logs or private notes in labels.

Utwórz prywatny folder poza repozytorium. Zapisz w nim plik fleet.json według wzoru i dodaj zatwierdzony eksport Restic jako backup.json. Stosuj pseudonimy. Raport HTML i JSON zawiera lokalne opisy i notatki. Nie udostępniaj go bez sprawdzenia.

```json
{
  "backupDays": 7,
  "disabled": [],
  "assets": [{"id":"srv1","name":"Server 1","category":"server","os":"Linux","project":"Office","notes":""}],
  "imports": [{"asset":"srv1","source":"restic","file":"backup.json"}],
  "reviews": []
}
```

```sh
node tools/fleet.mjs --root ../private --manifest fleet.json --approve backup.json --lang en --format json
node tools/fleet.mjs --root ../private --manifest fleet.json --approve backup.json --asset srv1 --format md --mode backup
```

Replace ../private with your folder. Each file must appear both in imports and as an explicit relative argument. Approve only files you reviewed. No globbing. Omit imports for manual registration. Keep old exports listed to retain history. No background collection or stored state. Import time refers to the current run. A disabled source rejects imports until you remove the source from disabled or exclude its files.

- Categories: desktop, laptop, server, website, project, backup, agent. Use stable unique lowercase IDs. Identity comes from the operator.
- Wazuh (wazuh) accepts alert JSON or JSON lines. Copy the hashed event id from JSON into reviews as `{"asset":"srv1","id":"...","status":"review","notes":"Assigned"}`. States are new, review, acknowledged, resolved, false-positive. Review labels are operator assertions.
- ClamAV (clamav) accepts English clamscan summaries. Supply an explicit observation timestamp. A local End Date alone does not establish UTC or signature age.
- Restic (restic) accepts a single backup invocation in JSON lines. Capture errors too. A snapshot says nothing about integrity checks, retention, encryption, off-site copies or test restores.
- AdGuard Home (adguard) uses aggregate /control/stats JSON. Client and domain lists are discarded. Safe Browsing replacements cover more than phishing. No availability inference.
- For undated exports use `{"at":"2026-01-01T10:00:00Z","report":{...}}` with the actual timestamp and native object or escaped scan text. Per file 1 MiB, 2,048 rows. Total 64 exports, 8 MiB and 3,000 retained records.
- Filter with --search, --asset, --source, --from YYYY-MM-DD and --to YYYY-MM-DD (inclusive UTC, undated rows excluded). Scores reflect that subset and freshness at run time.
- HTML is the default. Use --format json for evidence, csv for scores, md for aggregate briefs. Modes daily, weekly, monthly (30 days), executive, technical, backup, events, comparison (two seven-day windows). Use --lang pl or en. Browser print is manual. Use a new filename for redirects.

## Scoring and limits

Four equal checks. Latest dated completed nonempty scan without detections passes malware. Detections fail. A completed backup passes snapshot recency only, a failed attempt fails. Fresh unresolved Wazuh level 12+ fails events. Silence or closure cannot pass it. Update status is demo-only. Unknown and stale checks never pass. Coverage is conclusive checks divided by four. Score is passes divided by conclusive checks, unknown if none. Freshness counts dated observations within 30 days (backupDays for Restic) divided by all observations. Undated records cannot supersede dated evidence. Read the timeline for older failures. No live monitoring or automated action.

| Existing | Preview | Remaining |
| --- | --- | --- |
| Individual audits and retests | Manifest and history across assets | Editable registry inside Command Center |
| Existing scanner imports | Four independent offline parsers | Verified online connectivity and marketplace |
| Consent-gated analyst | Local deterministic Markdown summaries | Reviewed model handoff and evidence-level recommendations |
| Current dashboard and PDF workflow | Bilingual HTML, JSON, CSV and tab-only dashboard preview | Native fleet PDF, portable launchers and full UI integration |

[Architecture](ARCHITECTURE_V2.md) · [Upstream documentation](OPEN_SOURCE_INTEGRATIONS.md) · [Roadmap](UPGRADE_PLAN.md) · [Responsible use](RESPONSIBLE_USE.md)
