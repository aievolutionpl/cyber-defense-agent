# Verification record

## Unified Command Center and model connections

- Linux, Node 24.19.0. The synthetic Polish demo and `npm run check` passed. Skill checks, lint, type checking and static export passed along with 247 tests. One Windows-only test was skipped.
- In headless Chromium, the site passed 164 checks including clipboard and policy links. Command Center passed 279 checks. The connection workflow in `scripts/connections-acceptance.js` passed 83 more with Polish and English, keyboard input, clipboard, reduced motion and widths of 320, 390, 768 and 1440 px.
- A temporary loopback server received the fixed test message on the draft port and returned synthetic success and authentication errors. Fixtures covered separate list and test approvals, temporary keys, remembering a tested model, provider-specific selection and navigation back to agents. Live subscriptions, billing, API accounts and inference engines were outside these tests.

## Repair plans and offline reports · PRs #45 and #46

- Linux with Node 24.19.0. Both revisions passed `npm run check` with 240 tests passed, one Windows-only test skipped, skill checks, lint, type checking and static export. The synthetic demo passed on both. All 32 focused fleet, parser and repair plan tests passed on the combined revision.
- In headless Chromium, the Command Center passed 279 checks and the site passed 164. With synthetic local reports in Polish and English, resuming one matching task moved it to In progress. The history chart, anonymous clipboard and client summary worked. The dialog closed with Escape. Layouts fit at 320, 390, 768 and 1440 px with reduced motion.
- The merged CLI and dashboard retain the shared scoring and demo modules from #42. The standalone HTML demo showed 29 assets in both languages. Keyboard controls, filters and layout passed at 320, 390, 768, 1024, 1440 and 1920 px. The dashboard loaded the generated JSON, rejected malformed input and cleared the preview on reload.
- The checks used synthetic data. They did not exercise live services, model sessions or real devices.

## Asset health in Command Center · PR #42

- On Linux with Node 24.19.0, `npm run check` passed skill validation, 239 tests, lint, type checking and static export. One Windows-only test was skipped. The synthetic CLI demo passed. All 25 fleet and parser tests passed, including native ClamAV dates, Restic progress errors and the source of each failed check.
- Headless Chromium passed 279 dashboard checks and 164 website checks in Polish and English. The site checks covered keyboard navigation, clipboard actions, reduced motion and policy links.
- A separate dashboard run used 29 synthetic assets and 264 records. Both languages fit at 320, 390, 768 and 1440 px with reduced motion. Keyboard expansion, search, issue filtering, JSON import, invalid input rejection, clearing, reloading and navigation to the repair plan worked. The fleet run made no outbound requests or POSTs.
- No live assets, models, backup recovery or external services were tested.

## Offline fleet preview · 15 December 2026

On Linux and Node 24.24, 22 focused tests passed in a partial checkout. This includes the offline suites from #37, recomputation, attribution, and PL/EN controls with a minimal DOM test double. The existing synthetic demo passed with a confirmed local repair, insufficient evidence for imported and incomplete results, and rejected out-of-scope access. No real device or service was queried. The Chromium launcher lacked its executable. Browser layout, full repository CI and other operating systems were not verified locally.

## Offline fleet integration on main · PR #37

- On Linux with Node 24, `npm run check` passed all 97 tests, skill checks, lint, type checking and static export. The synthetic CLI demo passed. The 19 fleet and parser tests include native ClamAV dates, Restic progress errors and the source of each failed check.
- In headless Chromium, the PL and EN standalone reports showed 29 synthetic assets. Keyboard expansion and all three filters worked at 320, 390, 768 and 1440 px with reduced motion. No external requests or horizontal overflow were observed in the reports.
- The legacy website acceptance script expects English at the Polish root and a missing Scope tab. A separate smoke test of the unchanged export passed on `/pl/` and `/en/` for keyboard copy, policy navigation and the same four widths after layout settled.
- All report inputs were synthetic. Live services, model responses and backup recovery were outside this check.

## Offline fleet preview · 2026-12-11

- GitHub [run 48878110370](https://github.com/aievolutionpl/cyber-defense-agent/actions/runs/48878110370) passed on Windows, Ubuntu and macOS at c6e72e8. This predates CLI scope filters and the integration status footer.
- Local Node 26 on Windows passed 16 targeted tests including filters. Original npm run demo passed. The partial source mirror lacked the static workspace and skill tree, blocking local check, lint, typecheck and build. A legacy panel test failed locally with loopback EACCES.
- Chrome, reduced motion, PL and EN at 320, 390, 768, 1024, 1440 and 1920 px before the footer addition. No document overflow. Keyboard toggling and failure/reset filters passed. [Demo screenshot](assets/fleet-demo.png).
- No live service, model, portable package or recovery testing.

## Repair plans and interactive report demo · December 2026

On Linux with Node.js 24.19.0 and headless Chromium 154, `npm run check` passed skill validation, 213 tests, lint, type checking and static export. The Windows-only shim case was skipped. The Polish synthetic demo confirmed the scoped Lodash change, reported insufficient data for imported and incomplete evidence and blocked the out-of-scope path.

- The six new Node tests covered plan isolation, stage persistence, redaction, stale revisions, changed evidence, corrupt or linked state, the 400-task limit, Polish labels and local request validation.
- The dashboard suite passed 279 assertions and the static site passed 164 in PL/EN. A separate disposable dashboard run checked keyboard stage changes, refresh, copying without titles, pagination, filters, a competing update, hiding demo data and selecting an AI retest without consent. Both previews in the READMEs use the real local UI with a fictional six-task store review. That layout fit at 320, 390, 768, 820, 981, 1024, 1280 and 1440 px.
- Chromium reproduced a transient overflow on the Polish policy page when switching from desktop to 320 px. The corrected layout fit in both languages with web fonts loaded and blocked. Browser checks included keyboard operation, motion controls, reduced motion, command copying, sample PDF links and navigation to and from the policy pages.
- The exercises used synthetic reports. External provider sessions, real assets and live advisory lookups were outside the test scope.

## Audit history, comparison and quick search · 14 December 2026

Linux with Node.js 24.19.0 and headless Chromium 154. The full check passed skill validation, 207 tests, lint, type checking and static export. One Windows-only CLI shim case was skipped. The synthetic Polish demo confirmed the scoped Lodash repair, kept the imported and incomplete cases unverified and blocked the out-of-scope path.

- The dashboard passed 279 assertions in Polish and English, covering keyboard search, replay, seeking, priority filters, comparison, demo exclusion and opening the retest form without approval. The suite included clipboard and reduced motion checks and widths of 320, 390, 768 and 1440 px. The static export passed 164 assertions including policy navigation.
- Additional browser checks used eight synthetic code reviews to exercise a second detail page, priority selection and comparison at seven viewport widths. A simulated overview with 21 dated reports and an undated record exercised navigation across chart windows, a seven-day filter, CVE search and stopping replay on navigation.
- Regression tests covered source validation, changed file scope, mismatched report digests, inconsistent retest records, the local session token and a 420-finding fixture. The browser tests used synthetic data and intercepted model sends. No real asset, live advisory lookup or external model session was exercised.

## Command Center and agent previews · 14 December 2026

Linux, Node.js 24.19.0 and headless Chromium 154. The clean install succeeded after restoring the optional SWC entries for Next.js 16.4.5 in the lockfile. The final `npm run check` passed skill validation, 201 tests, lint, type checking and static export. One Windows-only CLI shim test was skipped.

- `npm run demo -- --lang pl` completed on the synthetic copy. The retest confirmed the scoped fix. The import and incomplete cases remained insufficient. The out-of-scope attempt returned `INVALID_PATH`.
- `scripts/command-center-acceptance.js` passed 203 assertions in Polish and English. Checks included 320, 390, 768 and 1440 px layouts, keyboard navigation, demo isolation, clickable priority segments, report search, retest detail, clipboard readback, consent changes, setup, paused motion, rotation and opening a review form. The browser intercepted the send request and supplied a test answer.
- In a separate empty workspace, the Polish demo opened the report dialog. Selecting another agent transferred the exact before-report selection, cleared the tab handoff and left the custom question and consent behind. An injected 503 cleared the preview and approval. Refresh restored the list.
- The eight provider choices were tested with an injected caller. A loopback HTTP fixture also received the exact previewed system and user messages once through the local OpenAI-compatible adapter. The preview alone made no request to it.
- `scripts/ui-acceptance.js` passed 164 assertions on the static export with no reported errors or bad responses. Both locales, all four widths, reduced motion, keyboard activation, clipboard operations and policy navigation were covered.
- This pass used synthetic reports. External models, authenticated CLI sessions, live KEV, real asset reviews and native Windows or macOS launches were outside this run.

## Guided repair workflow · 13 December 2026

Linux, Node.js 24.22.3. The full check passed with 187 passing tests, one Windows-only skip, skill validation, lint, type checking and static export. The synthetic CLI demo showed the blocked out-of-scope read, a verified fix and an insufficient-data case.

- Headless Chromium with reduced motion checked setup, home and project forms in PL and EN at 320, 390, 768 and 1440 px without document-level horizontal overflow. Keyboard activation of the demo and copying the agent task into the test browser clipboard succeeded.
- The Polish workflow ran the bundled demo, prepared an exact one-file synthetic project, requested scope approval and showed the dependency guidance. After the test changed the fixture, a fresh approval and retest showed one verified fix and zero persistent, unknown or new findings.
- Regression tests cover changed targets, file lists and projects, missing consent, unchanged findings, mismatched evidence and the token-protected guide. Live computer or website audits, external models and native Windows/macOS launches were not exercised in this pass.

## Glass workspace integrated with Command Center · 25 November 2026

The v0.3 Command Center remains at `/`. Its bilingual Projects & reports link opens `/workspace` on the same localhost server. Both use the shared glass stylesheet. The project workspace has a separate status projection and shares the existing token and origin checks.

- Windows: the integrated suite reported 147 passing, 5 skipped and 0 failed. Skill checks, lint, type checking, static export and the synthetic CLI demo passed.
- Chrome: opened both dashboards in PL and EN, switched using the keyboard, and checked widths of 320, 390, 768 and 1440 px. All five project navigation views fit. Ran a synthetic review through the workspace, created the PDF from its result, downloaded it and verified its PDF signature. No browser console errors or uncaught exceptions were observed.
- Offline computer inventory remains the default. The workspace can plan an optional advisory lookup, which pauses for separate sharing consent; the workflow regression covers that pause.


## Project workspace and public onboarding · 25 November 2026

Windows, local review branch. The baseline passed 111 tests. The rebuilt workspace passed 113 tests, skill validation, lint, typecheck and static export. The synthetic CLI demo completed.

- In Chrome, created a named project, ran the bundled example and downloaded the before report through the PDF dialog. PyMuPDF opened the three-page file and extracted its owner summary. The project comparison also downloaded as a two-page PDF with the saved-retest section.
- Codex CLI `0.171.0-alpha.13.2` reported an authenticated session and answered a synthetic question in Polish. Shared a previewed synthetic report summary through the separate consent dialog and received an explanation. Searched, renamed, archived and restored a conversation. Reopened the project and conversation after restarting the panel.
- Reviewed one temporary synthetic `package.json` through the project form. The UI displayed the proposed file and directory and waited for approval before continuing to a completed report. The fixture retained just its original file.
- Tested the five dashboard destinations in PL and EN at 320, 390, 768 and 1440 pixels. Checked keyboard selection and the reduced-motion browser preference. Rechecked renaming followed immediately by archiving after correcting a status refresh race.
- Served the static site export on localhost. In PL and EN, followed the installation link by keyboard, copied the local panel commands, read the clipboard back, opened the policy page, and checked all four widths after layout settled.
- Downloaded specimens and screenshots are in ignored `output/workspace-2026-11-25/`. These checks used Windows and synthetic data. Provider availability, print support on other platforms and real asset inventories were outside this pass.


## Connected workbench: all six improvements — 15 November 2026

Continues `codex/friendly-dashboard-pdf`; no publication, push or merge.

- Final `npm run check`: **111/111 tests passed**, skill validation, lint, typecheck
  and static build passed. Synthetic demos passed, including a fresh Polish showcase.
- Real installed Codex 0.169.0-alpha.11.1 returned responses. The connection control
  confirmed sign-in. A conversation was named Orion, reloaded and resumed; after a
  panel restart it again returned Orion. Both turns carried the same captured native
  thread ID. The final resume sends only the new message plus trusted instructions.
- A synthetic report was selected from its actual HTML sources, previewed, explicitly
  shared and explained by Codex. The final preview adds bundled guidance for known
  local rules. Tests reject absent sharing consent and stale preview digests before
  spawning a provider process; raw evidence and private paths stay out of the summary.
- `sprawdz demo` opened the review plan. Approving it ran the synthetic workflow and
  displayed progress, before/after reports and PDF controls inside the terminal.
  Real machine, website and project audits were not triggered for this verification.
- Browser comparison showed a disappeared finding as requiring verification for old
  unmatched evidence. A new digest-bound retest produced one historical confirmation.
  Its PDF was created and downloaded through the browser.
- Final local deliverables: `output/workbench-2026-11-15/Raport-demo.pdf` (3 A4 pages)
  and `Porownanie.pdf` (2 A4 pages). Decision and comparison pages were visually
  inspected; source technical text retains its original language where applicable.
- PL/EN terminal and comparison views fit 320/390/768/1440 without horizontal overflow.
  No browser console warnings/errors were observed in the final check. Enter submission,
  naming, reload, history selection and native continuation were exercised.
- The clipboard controls are implemented with a manual-copy fallback; OS clipboard
  contents were not independently verified. Reduced-motion guards were inspected in
  source; this pass did not emulate the browser media preference. The timeout and
  sign-in-failure paths have bounded handling; no deliberate 10-minute timeout was run.
- Historical confirmation applies only to the matched recorded retest. It does not
  claim today's files are unchanged. New reports get the owner page; old HTML is not
  rewritten. Installed CLI/model access remains dependent on the user's account.

## Glass dashboard, Codex advisory console and PDF — 15 November 2026

Branch `codex/friendly-dashboard-pdf`, Windows, Node 26.12.1. Local changes only.

- `npm run check`: 103 tests passed, skill validation, lint, TypeScript and static build passed.
  `npm run demo` passed, including the blocked out-of-scope read and conservative retest.
- Actual installed Codex CLI answered from the canonical skill supplied through stdin.
  A follow-up recalled the synthetic example name Aurora. The initial file-tool failure
  prompted direct skill injection; this is not a claim that all host tools work.
- A Windows EPERM during atomic session replacement was reproduced during live use.
  Session persistence now retries transient locks without terminating the server;
  a regression test checks the completed state survives the retry. Interrupted advisory
  sessions are recognised when their owning server has stopped.
- Browser review: PL/EN terminal, forms, reports and agent settings at 320/390/768/1440
  showed no horizontal overflow. Earlier overview checks covered the same widths.
  Enter submitted a real chat message. The final browser console reported no errors or warnings.
- Actual PDF creation and browser download succeeded for the synthetic demo. Both pages
  of the earlier A4 export were visually checked; the final export is saved under
  ignored `output/dashboard-2026-11-15/Cyber-Defense-raport-demo.pdf`.
- Desktop and mobile terminal screenshots are in that same ignored directory.
  Reduced-motion guards were inspected in source; browser media emulation was not run.
  The updated `scripts/mini-ui-acceptance.js` is provided for future automation and was
  not executed in this session. Clipboard success feedback was observed earlier, but
  clipboard contents could not be confirmed through the in-app browser API.
- The terminal is advisory Codex exec with bounded replayed context, not an unrestricted
  PTY or a native resumed Codex thread. No real machine/site audit was triggered for QA.
## Skill audit: pinned approvals, CLI contract checks, CI and container playbooks — 23 November 2026

Linux, Node.js 22.23.5. Skill and CLI changes only; no site files changed, so ESLint, TypeScript and the static export were not re-run in this iteration.

- **Fixed:** `scope` did not print the proposal digest the skill told agents to show, and `approve` accepted a call without `--proposal`, so approval was not pinned to the list the user saw. `scope` now prints `proposal` and the exact approve command; `approve` refuses with `PROPOSAL_REQUIRED` or `SCOPE_PROPOSAL_CHANGED`. The Command Center already passed the digest and is unchanged in behaviour. A CLI test covers both refusals.
- `node --test tests/*.test.mjs`: 135 passed, one Windows-only test skipped. The synthetic demo passed. A manual scope → refused unpinned approve → pinned approve → review → revoke run against `examples/demo-repo` behaved as documented.
- `check-skills` now validates, besides links: heading anchors, every documented `cda.mjs` invocation against the CLI's command/flag table (37 spans), and that `references/cli-errors.md` explains every refusal code the tools can raise (82 codes). Deliberately broken flag and anchor edits were rejected.
- New playbooks `supply-chain-and-ci.md` and `containers-and-cloud.md`; GitHub Actions secure-use, `pull_request_target` and Kubernetes Pod Security Standards pages were retrieved on 23 November as sources. This is document research, not an audit of any asset.
- Skill text now covers the optional model connection as an L3 data-sharing step (`explain --dry-run` before `--send-summary`), `--git-staged`, `pr-comment`, `benchmark`, a hand-off gate and handling of instructions embedded in reviewed content. Behavioural cases were reviewed against the text; no live host or model session was run.

## Merge of the audit planner and Command Center updates — 18 November 2026

- On Linux with Node 24, `npm run check` passed with 135 passing tests and one Windows-only test skipped. Skill checks, ESLint, TypeScript and the static export passed. The synthetic demo passed without network calls.
- The static site passed the Chromium motion acceptance suite in both languages at 320, 390, 768 and 1440 px. The local Command Center passed 35 Chromium checks, including history and report filters, prompt preview, exact-file approval, the separate advisory opt-in and the bundled demo.
- The browser tests used synthetic data and intercepted the computer-inventory request. They exercised no live provider session or advisory request.

## Website planner and agent-security skill — 13 November 2026

Branch `codex/fix-panel-workflows`, Windows, Node.js 26.12.1. This extends the panel repair below; it does not add a scanner, network integration or OS collector.

- `npm run check`: **97/97 tests**, skill contracts, ESLint, TypeScript and static export passed. After the final copy changes, ESLint and production build/type checking passed again. The skill validator accepts the canonical skill; all 15 skill documents have resolving relative links, including the new agent-security and evidence-review references. Host entry points remain thin and retain their explicit invocation settings.
- Synthetic demo passed: the local fix is `confirmed_fixed`, imported and incomplete evidence remains `insufficient_data`, and the out-of-scope read is rejected with `INVALID_PATH`. No target or fixture code was executed and no evidence network request was made.
- Static-export Chromium acceptance: **164/164 checks**, zero uncaught browser errors and zero failed local responses. This covers seven scenarios, both host prefixes, complete clipboard content, keyboard selection, changing-copy feedback, visible clipboard-denied fallback, separate consent in setup prompts, PL/EN, policy links, reduced motion and 320/390/768/1440 layouts. Selecting scenarios generated no fetch/XHR audit requests.
- The existing CI browser runner passed locally against the static export. It now verifies the correct PL/EN routes and includes keyboard/clipboard checks for agent and computer review briefs, plus autoplay, pause and reduced motion. `CDA_SITE_URL` allows the same runner to target the static preview. Clipboard assertions wait for the asynchronous copy confirmation. Run clipboard suites sequentially: different browser processes share the OS clipboard.
- Desktop and 390 px planner screenshots were visually inspected. The emerald visual language is preserved; the planner uses a readable list/detail layout, real local output and explicit scope limits. Screenshots remain under ignored `output/playwright/`.
- Public OWASP Agentic 2026, ASVS 5.0.0 and MCP revision 2026-07-28 documentation was retrieved on 13 November. Source URLs and the purpose of each reference are recorded in the knowledge source list. This is research for the playbook, not a live audit of an asset.
- Skill behavioral cases were reviewed against the instructions: exact scope, changed proposals, offline requests, untrusted candidate instructions, empty scanner imports, reuse of valid consent and urgent incident routing. This is document review, not independent model-session acceptance. Live authenticated Codex/Claude sessions, live MCP servers, real machine inventory, OSV/CISA queries, Firefox/Safari and physical-device testing were not performed in this iteration.

Reproduce the full website suite with `scripts/ui-acceptance.js` through Playwright CLI against the built static export. Run `scripts/site-motion-check.mjs` separately with the installed Playwright module and the same preview URL. GitHub CI status is tracked on PR #17; local results do not establish macOS CI success.

## Local panel and workflow repairs — 12 November 2026

Includes upstream scanner-provenance repair `7b4769b`, on branch `codex/fix-panel-workflows`. Windows, Node.js 26.12.1.

- `npm run check` passes with **97/97 tests**, skill contracts, ESLint, TypeScript and static export. A separate production TypeScript configuration validates freshly generated route types while excluding stale development-cache types. Source checking remains strict.
- Sixteen focused regression tests cover linked paths and reports, exact listener origins, final cancellation state, streamed-secret redaction, successful configuration advice, Codex print execution, real Windows npm shim resolution, shell metacharacters, approval tokens, serialized resume, explicit project files, legacy coverage and interrupted-run compatibility.
- The project workflow was exercised through a copied trusted CLI against a separate synthetic project. It paused before approval, displayed the exact scope and generated the expected lodash finding and HTML report after approval. Replacing the saved proposal before approval produced `SCOPE_PROPOSAL_CHANGED` and prevented the review step.
- The synthetic demo passes with the bounded local fix, separate imported-finding uncertainty, incomplete-data result and out-of-scope rejection. The 16-sample benchmark reports eight true positives, zero false positives and zero missed labelled findings for this corpus.
- Chromium static-export acceptance passes **58/58** checks across PL and EN, command and prompt clipboard operations, keyboard tabs and menu, policy links, reduced motion and 320/390/768/1440 px layouts. Mini UI acceptance passes **29/29**, including exact-scope approval, a real completed synthetic workflow, keyboard controls, clipboard, both languages, all four widths and inert rendering of injected HTML. Both suites recorded zero uncaught browser errors. Static-export requests recorded zero failing local responses.
- Desktop and mobile screenshots were visually inspected. The panel now wraps installed CLI paths, keeps diagnostic detail from stretching the agent cards and displays process output as text.
- Agent lifecycle and authentication tests use simulated child processes. Version discovery, installed CLI help and a synthetic Windows npm shim were exercised locally. Live authenticated provider sessions, live OSV/CISA requests and a real machine inventory remain separate acceptance work. Physical devices, Safari and Firefox require their own verification.

Reproduce browser acceptance with the existing Playwright CLI after `npm run build`. Serve the export using `node scripts/preview.mjs --port 3112`, open that URL and run `scripts/ui-acceptance.js` with `run-code --filename`. For the operator panel, open `http://127.0.0.1:3109/` and run `scripts/mini-ui-acceptance.js`. Screenshots are saved under the ignored `output/playwright/` directory.


## Evidence adapters, comparison and PR review — 10 November 2026

- Based on `e4bc7a4`, including the preceding report-correctness fixes from PR #11.
- Local Linux, Node 24.22.1. **71/71 tests**, zero skipped. Skill contracts, ESLint, TypeScript and static build pass. The existing synthetic demo passes. Tests exercise the normal CLI for import, comparison, SARIF and scoped dashboards.
- Regression coverage includes later uncertainty overriding an old fix, returning findings, standalone still-present retests, missing dates, separate roots, changed scopes, legacy fingerprints, importer-controlled identity, empty reports and path/bounds rejection.
- The PR runner was exercised against this repository's 12-file policy. It completed 36 local checks and reported zero new and two existing signals when comparing the checkout to itself. This is a functional check of the four-rule pipeline, not a security verdict for the repository.
- Gitleaks **8.30.1** ran on a synthetic directory with a custom fixture rule and `--redact=100`. One finding imported successfully without the raw test value. Release archive SHA-256 matched the publisher's checksum, `551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb`. The recorded JSON fixture normalizes File to `config.js`; remaining fields are the redacted exporter output. Trivy and OSV adapters were checked against documented source fields and synthetic fixtures. Their binaries were not run in this iteration.
- HTML content and escaping are tested in EN/PL. A fresh Chromium visual run was attempted but the process exited because this executor denies `socket()` with EPERM. Responsive screenshots and PDF rendering were therefore not revalidated here. The report's CSS and page layout were preserved.
- The PR workflow starts with an explicit adoption message while its runner is absent from the base branch. It becomes operational after the reviewed runner and file policy reach that branch. Remote CI evidence is recorded with the pull request. Live OSV/KEV calls, authenticated model-host sessions and end-to-end scanner installation remain unverified in this iteration.

## Report correctness fixes after review — 10 November 2026

An automated review of the visual-report change found six defects; each was reproduced in a test before the fix. **60/60 tests** now pass, with skill contracts, ESLint, TypeScript, build and demo.

- A confirmed fix closed any finding with the same rule and path, across projects and regardless of time. It now requires the same approved root and a retest newer than the report that raised the finding; retests without scope identity close nothing.
- Findings newly discovered by a retest (`added`) were dropped from the report. They are now open findings.
- Findings sharing a title in different files or lines were merged into one. Only exact duplicates collapse now.
- An incomplete advisory lookup could render as a clear verdict. It now renders as `incomplete` with a warning naming the report.
- PDF printing started a browser process without its own consent flag. It now runs only with `report --pdf` or `demo.mjs --pdf`.
- Two follow-ups from the review of these fixes: a retest addition and the same location in its after-report are now one finding (keyed by root, rule, path and line), and control characters are normalised before redaction so they cannot split a secret pattern.
- Expert-finding text was clipped before redaction, so a long private-key block could survive. Input is redacted first, and an unterminated key block is removed from its opening marker.

## Visual report, dashboard and build-from-empty presentation — 10 November 2026

- Linux (Ubuntu 24.04, Node 22) local: **54/54 tests**, skill contracts, ESLint, TypeScript, static build and synthetic demo pass. Five new tests cover expert-finding validation and redaction, merging of every report type, removal of confirmed fixes, HTML escaping and the absence of scripts or external resources in the report, PDF printing with an injected runner, and the state store's deliverable types.
- `report` produced a **real PDF** here through headless Chromium (five A4 pages for the synthetic sample; page 1 and 2 were rasterised and inspected). The committed `examples/sample-audit-report{,-pl}.pdf` are rebuilt by `node scripts/sample-report.mjs`. PDF printing through **Edge on Windows and Chrome/Edge on macOS was not run**; the browser path list for those systems is untested. Without a browser the command writes HTML only and says so.
- The dashboard was regenerated after evidence commands and opened as a file; its five-second refresh is a plain meta refresh.
- Browser acceptance on the static export (Chromium): **114/114** EN/PL, **18/18** hero and **10/10** motion checks pass. The hero reflow check now waits for the settled layout: with reduced motion every style change becomes a near-zero transition, and on this longer page the first frames after a resize still held the previous layout. Settled layouts were also scanned at 15 widths from 320 to 1200 px with no horizontal overflow.
- Build-from-empty effect: sections below the fold start as an empty frame and are assembled by the agent cursors; a probe confirmed that content on screen at load is never hidden, that a section waiting for busy agents reveals itself after about 1.3 s, and that nothing stays hidden after a fast scroll to the bottom. Without JavaScript, with reduced motion or with the pause control, content is shown immediately.
- Agent host marks come from LobeHub Icons (MIT); they are third-party trademarks shown for identification only. Full model-host sessions, physical devices, Safari and Firefox remain **unverified**.

## v0.2 expert skill and sales page — 10 November 2026

- Linux (Ubuntu 24.04, Node 22) local: **49/49 tests**, skill contracts (13 skill documents, all relative links resolve, nine playbooks present), ESLint, TypeScript, static build and synthetic demo pass. Eleven new tests cover the consent gates, fixed-command inventory collectors (Linux, Windows and macOS parsers with injected runners), lockfile parsers, CVSS v3 scoring, OSV/KEV lookup with host allowlisting and alias merging, and the passive website check including redirect bounds and absence of cookie values, query strings and bodies in reports.
- `inventory --yes` was run for real on the Linux build machine: 837 dpkg packages, no hostname or user name in the output. The Windows and macOS collectors are verified against parser fixtures only; **they were not run on real Windows or macOS machines**.
- `advisories` and `web` were **not exercised against live services**: the build sandbox blocks outbound traffic to api.osv.dev, www.cisa.gov and arbitrary sites. Request and response shapes were checked against the published OSV API documentation and one real OSV record. Both commands fail closed with a stable error when the network is unavailable. Treat the live integrations as unverified until run with network access.
- Browser acceptance on the static export (Chromium): **114/114** EN/PL checks, **18/18** hero checks and **10/10** motion checks pass with the new sections. Desktop 1440 px and mobile 390 px full-page captures were inspected. Physical devices, Safari and Firefox remain untested.
- The playbooks are original summaries of public standards. They were not evaluated against a benchmark of held-out vulnerable systems; a knowledge base does not by itself establish expert performance. Full model-host sessions remain **unverified**.
- CI for this branch and the public Pages deployment are recorded in RELEASE.md only after they are observed.

## Emerald illustrated hero — 9 November 2026

- Local `npm run check`: 38 tests, skill contracts, ESLint, TypeScript and production-prefix build pass. No CLI behavior or dependency changed.
- **114/114** EN/PL static-export acceptance checks pass after moving the report into the workflow section; no uncaught browser errors or failed assets. Keyboard, clipboard, full demo, policies, no-JS fallback and 320/390/768/1440 layouts included.
- **18/18** hero checks pass: automatic progression, four keyboard-selectable stages, manual hold, replay, global pause, offscreen timer stop, dynamic reduced motion, manual interaction without motion, reflow and image loading.
- **10/10** existing cursor/marquee checks pass. Desktop/mobile and four hero phases were captured; a browser recording documents the real sequence. Physical-device and sustained performance testing remain unverified.
- Original imagegen artwork: 1200×800 WebP, approximately 57 KB. Visual review confirmed coherent module geometry, green/graphite palette and no generated text/logos. The illustration is explicitly conceptual; network scanning remains on the roadmap, remediation remains human-controlled.
- Previous transitions-agent license/service results are historical. This iteration adds the requested original hero presentation; no additional hosted motion fix or Business license is claimed.

Public verification also passed **114/114 + 18/18 + 10/10**; Windows/Ubuntu/macOS CI and Pages deployment succeeded. Exact runs and commits are recorded in RELEASE.md. Full model-host sessions remain unverified.

## Command-center and update planning — 9 November 2026

- Windows local: **38/38 tests**, canonical skill contracts, ESLint, TypeScript, production-prefix static build and synthetic audit demo pass. Five update-inventory tests cover exact scope, untrusted fields, stale/missing/equal versions, invalid calendar/future dates, duplicate/bounded records and all seven documented OS/manager label pairs.
- The synthetic Windows inventory produced a local Markdown/JSON plan: two reported updates and one unknown available version. No network, target execution, installation or model calls. OS-manager labels are input metadata, not executing integrations.
- Production static export: **114/114 Chromium checks** for EN/PL, 320/390/768/1440 px, keyboard, clipboard, full audit demo, onboarding, policies, protection tabs, host-status disclosure, reduced motion and no-JS content. Zero uncaught errors or failed assets.
- Motion acceptance: **10/10 checks** for three independent changing cursor paths, left-to-right host strip, pause, compact single cursor, keyboard interaction during construction and dynamic reduced motion. Actual desktop/mobile, in-progress cursor and protection screenshots were inspected. This is simulated construction, not connected autonomous agents.
- transitions-agent **0.11.2**, source-only scan: **78 → 78** final score. Polish retained a valid reduced-motion guard; three incorrect decorative-loop speed changes were reverted. The intermediate service score of 81 is not the final result. Remaining menu/global recipe findings are unresolved; Business Revamp was refused by the Free license and is deferred. See [design provenance](COMMAND_CENTER_DESIGN.md).
- Codex, Claude Code, Cursor, Antigravity, Lovable and Hermes full model sessions remain **unverified**. Local tests, documented format support and CI are separate evidence. Physical phones, Safari/Firefox and sustained GPU/frame-rate measurements remain untested.

Public EN/PL acceptance also passed **114/114**. The three-OS Node 22 matrix passed **38/38 tests on each OS, zero skipped**; Pages deployment succeeded. See [RELEASE.md](RELEASE.md) for exact commits and runs. Older records below are historical.

## Unified release hardening — 9 November 2026

- Windows local: **33/33 security and workflow tests**, skill contracts, ESLint, TypeScript, static build and synthetic demo pass. Four new intake tests cover all 36 choice combinations, invalid input, cancellation/EOF and the absence of approval/transmission side effects.
- Node 22 CI: **Windows, Ubuntu and macOS all passed** `npm ci`, `npm run check`, demo, approved-filename onboarding and bounded model summary. [Run 42698960894](https://github.com/aievolutionpl/cyber-defense-agent/actions/runs/42698960894), source `eeb1b57`.
- Real Windows terminal: completed the four-question `start` intake and received the expected retest plan. This is deterministic interaction, not a model session.
- Chromium static export at `/cyber-defense-agent/`: **106/106 acceptance checks pass**, EN/PL, 1440/768/390/320, keyboard, copying, demo, onboarding, policy navigation, reduced motion and no-JS fallback. No uncaught browser errors or failed assets. No application cookies/localStorage/sessionStorage were created in the tested flow.
- Visual inspection found an internal horizontal scroll offset in the hero after viewport resizing and focus changes. Replaced the backdrop's `overflow: hidden` with `overflow: clip` and added eight explicit hero-bound checks. Both mobile language layouts were inspected again after the fix.
- README infographic, large website button, actual product screenshot and new policy layout visually inspected. Production dependency audit: zero reported vulnerabilities at this check; this is not a comprehensive security assessment.
- Full model-host sessions remain **unverified** for Codex, Claude Code and Hermes. Earlier launcher/quota limitations below still apply; no unsupported integration claim was added.
- Physical phones, Safari/Firefox, OS-isolation guarantees, live hostile-filesystem races and professional legal review are not verified. The macOS result is GitHub-hosted CI, not an interactive Mac desktop session.

The deployed canonical EN/PL site also passed all **106/106** checks after publication. The final PR matrix on `9a3e2f4` passed all three OS jobs with no skipped tests. See [release evidence](RELEASE.md).

The older results below are retained as historical evidence. Deployment and final merge references are recorded in [RELEASE.md](RELEASE.md).

# Unified v0.1 verification · 2026-11-09

Source branch: `codex/premium-unified`. Local checkout: `projects/cyber-defense-agent-release`. Both previous source histories are preserved locally; the published tree excludes a historical parent rejected by push protection. Integration decisions are in [INTEGRATION.md](INTEGRATION.md).

## Code and CLI

| Check | Observed result |
|---|---|
| `npm run check:skills` | PASS: Codex, Claude and experimental Hermes share the canonical defense instruction; motion wrappers share one source |
| `npm test` | PASS: 29 tests, zero failures/skips on Windows |
| `npm run lint` | PASS: zero warnings |
| `npm run typecheck` | PASS: current Next route types regenerated, TypeScript clean |
| `npm run build` | PASS: EN `/` and PL `/pl/` static routes |
| Pages-prefix build | PASS with `/cyber-defense-agent/compare/node-v0.1` and configured public URL |
| `npm audit --json` | Zero reported production/development vulnerabilities at check time |
| `npm run demo` | PASS: SARIF import, local evidence, copy-only remediation, confirmed fix, insufficient data and out-of-scope denial |
| `onboarding --scope demo` | PASS: structured questions and filename-only Node hint, no target content read |
| `summary --scope demo --report demo-before --name model-summary` | PASS: bounded local JSON, providerCalled=false |
| Generated JSON schema checks | PASS: actual model summary and Motion Project IR validated with JSON Schema |
| Skill quick validation | PASS: repository skill and installed user skill in `.codex/skills/agent-build-scroll` |
| `git diff --check` | PASS |

The original 25 security tests cover consent, expiry/revocation, mutated scopes, exact paths, traversal/UNC/URL/NTFS, symbolic links/junctions/hardlinks, path replacement, binary/oversized files, state guards, redaction, malicious imports, SARIF validation, missing/stale coverage, deleted files, different roots and non-execution of target scripts. Four new tests cover approved-filename onboarding and bounded model summaries, including hostile report text/rule names, removal of paths, recomputed priorities and invalid consent/report rejection.

Local runtime: Node 26.12.1; minimum supported is Node 22. Linux/Node 22 is checked by `.github/workflows/node-v01-check.yml` on the unified branch; the actual remote run is recorded in [RELEASE.md](RELEASE.md). macOS is untested. No retained Python audit CLI is advertised as part of the verified runtime.

## Browser acceptance

**80/80 PASS** in Chromium on both the development page and the production static export under the exact Pages prefix. `scripts/ui-acceptance.js` exercises EN and PL:

- Server-rendered document language, single main headline, report tabs and keyboard arrows, evidence disclosure and retest.
- Onboarding with local-repo and lab-planning branches; the plan reflects choices and keeps active tests on the roadmap.
- Full guided audit, required scope consent, blocked `../private/.env`, evidence-first progression, confirmed fix, incomplete data and reset.
- Clipboard commands/prompts for Codex, Claude and experimental Hermes; installation keyboard Home key.
- FAQ keyboard interaction, section anchors, actual unified repository URLs.
- Reflow at 1440, 768, 390 and 320 px; mobile menu keyboard, Escape/focus restoration and close-after-navigation.
- Dynamic reduced motion, cursor/video pause and resume, pointer-transparent overlay, EN/PL navigation and readable no-JS content.
- Zero uncaught browser/hydration errors and zero failing same-origin asset requests in the passing run.

Actual desktop/mobile/Polish screenshots, incomplete-retest states, defense overview and a motion recording were captured in local `output/playwright/` (ignored by Git) and visually inspected. Opaque contrast samples: body text 8.538:1, primary-button text 10.624:1 and installation note text 6.705:1. These samples and keyboard tests are not a full WCAG audit.

The hero media was verified with ffprobe: silent H.264, 1600×800, 30 fps, 8 seconds, approximately 451 kB; WebP poster approximately 48 kB. A still was generated and then animated locally; no generative video model was claimed. Cursor frame/label behavior was reviewed from the real browser output. Mobile uses one cursor/no content translation; coarse pointers use the static hero poster. Physical phones, Safari, Firefox, battery use and sustained GPU/frame-rate benchmarks are untested.

An initial local `serve` attempt treated the dotted preview directory as a file/listing instead of serving its index. It did not reveal an application error. The reproducible loopback-only static server below fixes preview routing; the complete 80-check production run then passed.

```powershell
$env:SITE_BASE_PATH='/cyber-defense-agent/compare/node-v0.1'
$env:NEXT_PUBLIC_SITE_URL='https://aievolutionpl.github.io/cyber-defense-agent/compare/node-v0.1/'
npm run build
node scripts/preview.mjs --port 3112 --base-path /cyber-defense-agent/compare/node-v0.1
# In another terminal:
npx --yes --package @playwright/cli playwright-cli --session cda-premium open http://127.0.0.1:3112/cyber-defense-agent/compare/node-v0.1/
npx --yes --package @playwright/cli playwright-cli --session cda-premium --raw run-code --filename scripts/ui-acceptance.js
```

## Host/model integrations

| Environment | Status | Evidence/limit |
|---|---|---|
| Codex defense entry | Static contract PASS; model session **unverified** | Earlier Codex CLI 0.163.0 attempt failed to launch its shell: `registered Core launch requires an installed app`. The full revised skill was not run end-to-end in that host. |
| Claude Code defense entry | Static contract PASS; model session **unverified** | Earlier Claude Code 2.1.314 attempt returned HTTP 429 `usage_limit_reached`. No successful revised-skill model session is claimed. |
| Hermes defense entry | **Experimental / unverified** | Thin canonical pointer only. Automatic discovery/installation behavior and model session not tested. |
| Agent-build-scroll | Implemented and browser-tested | Repo entry points validated; user skill installed locally. Discovery in a future host session may need a reload. |
| CLI, imports, onboarding and summary | Verified deterministically | These passing checks do not establish host/model integration success. |
| Sigma/YARA, LiteLLM/Ollama, MCP, SIEM/EDR, incident memory, IOC enrichment | **Not integrated** | Researched architecture candidates only; no provider/scanner installs or calls. |

Prior local host-attempt evidence remains in `output/integrations/`. Repeating a blocked or quota-limited model call was not necessary to validate these deterministic changes. [Architecture](ARCHITECTURE.md) makes the authority, privacy and implementation boundaries explicit.

## Public release

Current public URLs, unique-link HTTP checks, remote CI and public-browser results are recorded in [RELEASE.md](RELEASE.md) after deployment. Historical Node-only branch checks remain historical; they are not substituted for unified-release results.

Observed unified release: Node 22/Linux CI **success**, Pages build **success**, public EN/PL acceptance **80/80 PASS**, console 0 errors/warnings and 10/10 unique GitHub destination checks HTTP 200. Source: `ddae6c4`; artifact: `a7aa35d`. The public-browser run used the same committed acceptance script as the production export.

## Website storytelling update (10 November 2026)

Adds a bilingual skill explanation, an original CSS/vector architecture illustration, three selectable synthetic task examples, outcome-led hero copy and petrol/ice/mint/amber surfaces. Existing installation, demo, reports, policy links and routes are preserved. No dependencies, telemetry, scanner calls or model integrations were added.

The new illustration is static without JavaScript. Its decorative flow and orbit run only when the global motion controller is running, reduced motion is off, the illustration is in view and the document is visible. Native radios provide keyboard selection and the result is a polite live region.

Observed: current public desktop presentation inspected in Chromium; local ESLint, TypeScript and static export passed. The cloud browser could not reach the local export (connection refused). New desktop/mobile screenshots, 320/390/768/1440 reflow, clipboard, interactive keyboard and reduced-motion acceptance remain pending. Source-level motion guards are not browser-test evidence. This source change is a review candidate, not an observed Pages deployment.

## Streamlined motion review (10 November 2026)

Removes the fixed demo dock and duplicate workflow, operations dashboard, live conversation, comparison, protection map, onboarding and second interactive-demo sections. Keeps missions, skill explanation, scan illustration, deliverable preview, operator control, toolkit, installation, host compatibility, policies and a shorter FAQ. All former navigation anchors redirect to retained sections.

The scan illustration advances every 1.5 seconds, highlights a red risk, presents a human-reviewed fix and ends with a green retest. Motion stays off under reduced-motion preference. A header-wide motion toggle and a local slideshow pause replace the dock. New site-specific desktop cursor choreography shares arrival timing with part opacity; no target code or input is executed. Two original six-second GIFs plus compact MP4/poster variants are reproducible with scripts/render-motion-gifs.py (Pillow) and ffmpeg. Media pauses offscreen, in background tabs and on global pause.

Local lint, TypeScript and static export passed before final section tagging. Local Chromium was blocked by socket() EPERM. The new Website motion acceptance CI job verifies EN/PL at 320/390/768/1440 widths, internal anchors, slideshow autoplay/pause, host marquee, reduced motion, keyboard and runtime errors, and uploads screenshots. Remote results are recorded after observation; adding the workflow alone is not a passing browser test.

### Observed final browser and CI outcome

Source `d1e5f28faa9a355fa94f91477dd5b163b240b6f5` passed [Website motion acceptance 42887300281](https://github.com/aievolutionpl/cyber-defense-agent/actions/runs/42887300281). Both languages passed 320/390/768/1440 Chromium viewport checks, anchor integrity, automatic stage changes, local pause with readable evidence, left-to-right host motion outside hover, keyboard stage selection, reduced-motion cleanup, cursor movement during construction and completed content restoration. Nine screenshots are attached to that run. Desktop and phone screenshots were visually reviewed; these are Chromium viewport checks, not physical iPhone/Safari tests.

[Cross-platform CI 42887300297](https://github.com/aievolutionpl/cyber-defense-agent/actions/runs/42887300297) passed Windows, macOS and Ubuntu. [Defensive PR review 42887300671](https://github.com/aievolutionpl/cyber-defense-agent/actions/runs/42887300671) passed. Final refinements keep individual grid cards on the cursor timeline and reveal all text when playback stops. Both downloadable GIFs decode and have a six-second loop. The PR has not deployed a Pages artifact.

## v0.3 model connection and restored motion (18 November 2026)

Observed in a Linux container (Node 22.23.5):

- `npm run check`: 118 unit tests pass, ESLint, TypeScript and the static Next.js export succeed.
- `node tools/demo.mjs` → `explain --from demo-before --dry-run` printed the brief without sending. `explain --send-summary --provider claude-code` through a logged-in Claude Code CLI wrote a Polish plan labelled model judgment (≈28 s). `ask --send-question` returned the expected echo. OpenRouter, Anthropic, OpenAI, Codex and Ollama paths were exercised with network/process doubles only; they were not called live.
- Mini UI (Playwright, 1440 px): provider card renders six providers, no console errors.
- Static site (Playwright): at 1440 px the overlay becomes active on load with three cursors on distinct paths and the construction frame tracking the section; the header button sets `data-motion=paused`. At 390 px touch, one cursor, no horizontal overflow. Not verified: Windows/macOS browsers, physical devices, frame rate.

## v0.3 Command Center panel (18 November 2026)

- New panel (`tools/panel/`) served by `ui.mjs` under `default-src 'none'; script-src 'self'; style-src 'self'` with no inline scripts or handlers. Playwright at 1440 px and 390 px (touch): all seven views render, no console errors or CSP violations, no horizontal overflow, bottom tab bar on mobile, PL/EN switch.
- Live: "Ask the expert" on a demo finding through the logged-in Claude Code CLI returned a formatted Polish answer in about 27 s; without consent the panel refused and showed a notice.

## Control center refresh (2026-11-16)

- `npm run check`: passed, including 85 Node tests, skill consistency, ESLint, TypeScript and static site build.
- `npm run demo`: passed on bundled synthetic data. Confirmed local fix, insufficient-data paths and out-of-scope rejection observed; no target code or external network used.
- Added regressions for separately consented advisory lookup, missing exact file scope at the HTTP boundary, generated client syntax, script-termination escaping and planning-only bridge missions.
- Browser acceptance was attempted with Playwright and system Chromium. Chromium could not start: the environment denied its process-singleton socket (`Operation not permitted`). Therefore viewport, keyboard, clipboard, reduced-motion and visual behavior are **not browser-verified**. These are pending checks, not passes.
- Existing static marketing site is unchanged. No model-backed Claude/Codex/Hermes session was launched, no OpenCodeReview review executed, and no real asset audited during this change.

## Sample report redesign (2026-11-25)

- Local static export and workspace in Chrome, Polish and English at 320, 390, 768 and 1440 CSS pixels. No horizontal overflow. Verified keyboard switching between report and walkthrough, policy routes, both localized PDF responses and the workspace shortcut to the PDF consent dialog.
- Read both bundled five-page PDFs. The overview matches 10 open findings, zero confirmed fixes and priority counts of 1, 2, 5 and 2. The sample uses synthetic data.
- Repository checks, synthetic CLI demo and browser acceptance passed, including mission clipboard, section navigation, playback, keyboard controls and reduced motion.
- Downloaded the PDF from a completed local demo using the new shortcut and opened its three pages. With an empty status fixture the shortcut was hidden and the existing demo setup was reachable.

## Bilingual landing page and sample report (2026-12-07)

The reference was the static export served by GitHub Pages from `codex/node-v01-preview` at `6aebe64`. Tested the new export in Chromium under the production prefix `/cyber-defense-agent/`.

- Checked the Polish and English pages at 320, 390, 768 and 1440 CSS pixels. All four priority buttons expose their selected state and show a finding from the bundled sample report. Checked the PDF responses, walkthrough, clipboard, motion controls and horizontal fit.
- Verified Escape returns focus to the mobile menu button. Selecting a section moves focus to its heading. Switching languages from the FAQ retains the fragment. Both localized privacy pages and their return links work.
- `npm run check` passed on Linux, including lint, types and the static build. The Node suite passed 159 tests and skipped the Windows-only shim test. The bundled offline demo completed.

## Guided audit monitor and follow-up (2026-12-07)

- Checked a completed synthetic review in the local Command Center. The report action opens its source preview in the Codex workspace. Editing the question or changing sources requires a fresh sharing decision.
- Browser checks in Polish and English at 320, 390, 768 and 1440 pixels covered the completed view and a simulated running website review. The stage count follows the server state, the estimate uses completed runs with matching stages and options, and reduced motion stops the scan animation.
- Tested keyboard navigation, selected-report dispatch and the provider error state with an intercepted chat request. Local Codex CLI reported a signed-in account. The browser test did not transmit a report to a model or contact a website scan target.
- Tested source isolation and priority ordering on synthetic website findings. Ran the repository checks, offline CLI demo and the static site's existing browser acceptance suite.

## Compact result overview (2026-12-07)

- Checked the local Polish and English overview in Chromium at 320, 390, 768 and 1440 pixels. The displayed total matched the four priority counts. All four counts remain available when the shortlist omits repeated recommendations.
- Checked priority filtering, keyboard navigation to a finding, the coverage disclosure and the reduced-motion version. On a completed review the first recommendation opened by default; another recommendation opened with Enter and stayed open through refresh.
- Tested absent reports, a clear scope and incomplete coverage with synthetic status data. Each produced distinct text in both languages. The repository checks, offline demo and static-site browser acceptance passed.

## Local review monitor (2026-12-11)

- Node 26.12.1 on Windows. The panel script passed node --check. All seven tests in tests/scan-monitor.test.mjs passed using synthetic states and a minimal DOM stub.
- Covered elapsed time, step counts, paused and terminal states, disconnected presentation, priority order and missing counts. No live inventory, website or model requests.
- Headless Chrome exited before rendering. Visual PL/EN checks at 320/390/768/1440, keyboard, reduced motion, clipboard and policy links remain unverified for this change. Full repository checks and the offline demo were not run locally.

## 2026-12-15 · Local plan continuity

Node 24.24.0, Linux. All seven tests in tests/repair-plan.test.mjs passed, including changed evidence, stale revisions, demo separation, scope and incomplete snapshots. The synthetic demo returned confirmed_fixed and insufficient_data as expected. Client JS passed node --check. Full workspace CI, static export, browser widths and keyboard checks remain unverified.

Follow-up on the local dashboard with synthetic demo data and fallback fonts. Headless Chromium at 320/768 px (EN) and 390/1440 px (PL), reduced motion enabled. No horizontal overflow observed. Clipboard included the demo marker. Escape closed the client summary. A4 print included the typed agency name, priorities and stage counts without the underlying dashboard. No static site browser test.
