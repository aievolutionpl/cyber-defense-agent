# v0.2 expert capabilities: what was added and where the boundaries are

v0.2 extends the local review of v0.1 into a defensive expert for the operator's **own** assets. It adds a knowledge base, a consent ladder and four evidence commands. Everything remains read-only: nothing is installed, changed or executed in a target, and nothing offensive is implemented.

## Knowledge base

`skills/cyber-defense/references/knowledge/` holds ten original knowledge documents: triage and severity, installed-software vulnerabilities, endpoint hardening (Windows, macOS, Linux), web applications (OWASP Top 10:2025, API and LLM risks), code review (source-to-sink, CWE patterns, supply chain), agent security (skills, MCP, permissions, memory and data boundaries), databases (PostgreSQL, Supabase/Firebase, MySQL, MongoDB, Redis), home and small-office network, incident first response, and the list of standards and open repositories they were distilled from. They are guidance for the agent; they are not executable adapters, and naming a tool in them does not install or run it.

## Consent ladder

| Level | Action | Gate |
|---|---|---|
| L0 | Advice on text the user supplies | none |
| L1 | Read project files | approved exact-file scope in the CLI, or the user's explicit opt-in to host-tool reading (labelled model judgment) |
| L2 | Read-only look at this machine | `--yes` after the user agrees |
| L3 | Outbound lookups | `--share-package-names` after the user agrees to what is sent |
| L4 | Passive contact with an asset the user owns | `--authorized` after the user confirms ownership |
| L5 | Changes | not implemented; the operator applies them |

The flags are consent records enforced in code. They are not authentication and cannot verify ownership: that remains the operator's responsibility.

## New commands

| Command | What it does | Data leaving the machine |
|---|---|---|
| `inventory --name <n> --yes` | Runs fixed, argument-only, read-only OS queries without a shell: `dpkg-query`, `rpm`, `apk`, `flatpak`, `snap`; the Windows uninstall registry via PowerShell; `system_profiler` and `brew` on macOS; and a listening-port listing (`ss`/`netstat`). Records package name, version, source and port numbers. Does not record hostname, user names, paths or process names. | none |
| `deps --scope <s> --input <lockfile> --name <n>` | Parses one approved lockfile as data: `package-lock.json`, `npm-shrinkwrap.json`, pinned `requirements*.txt`, `poetry.lock`, `uv.lock`, `Cargo.lock`, `go.sum`, `composer.lock`, `Gemfile.lock`. | none |
| `advisories --inventory <n> --name <r> --share-package-names` | Queries OSV.dev (`/v1/querybatch`, `/v1/vulns/<id>`) for packages with a supported ecosystem and downloads the CISA Known Exploited Vulnerabilities feed. Merges aliases, computes CVSS v3 base scores, lists fixed versions and assigns P0-P3. Software without a machine-readable feed is listed as **manual lookup - not checked**. | package names, versions and ecosystem labels to `api.osv.dev`; a plain download from `www.cisa.gov` |
| `web --url <u> --name <r> --authorized [--dns]` | GET only, same origin: the page (bounded redirect chain, body ≤ 2 MB analysed in memory), up to 8 first-party scripts (≤ 3 MB each), up to 3 source-map probes referenced by those scripts, one random missing-page probe, `/robots.txt`, `/.well-known/security.txt`, the plain-HTTP redirect, one TLS handshake and one handshake limited to TLS 1.0/1.1. Reports HTTPS, HSTS, mixed content, plain-HTTP forms, CSP quality, framing, nosniff, referrer and permissions policy, CORS reflection, cookie flags (names only), version disclosure, 50+ leaked credential formats (masked: vendor prefix, length, SHA-256 fingerprint), client env-var names suggesting secrets, end-of-life libraries, known-compromised CDNs, missing SRI, exposed source maps, internal/staging URLs, debug pages, soft 404, robots.txt hints, security.txt validity and certificate state. Scores each area A–F and adds stack-specific fix snippets. Third-party CDN files are never fetched. With `--dns` (separate consent) it reads public TXT (SPF, DMARC), MX and CAA records through the system resolver. | ordinary web requests to the named site (and hosts it redirects to); with `--dns`, DNS queries for that domain to the system resolver |
| `posture --name <n> --yes [--online]` | Fixed, shell-less, read-only queries of protection settings: firewall, disk encryption (LUKS/FileVault/BitLocker), antivirus and signature age, UAC, SMBv1, Remote Desktop, Gatekeeper, SIP, automatic updates, pending restart, last installed Windows update, SSH root/password login, operating-system support status (built-in lifecycle table), and pending updates from the local package cache (`apt list --upgradable`, `dnf --cacheonly check-update`, `brew outdated` with auto-update off). Generates update commands for the operator; never installs, enables or changes anything. With `--online` (separate consent) it also asks Windows Update (COM search), `winget upgrade` or `softwareupdate --list` which updates are missing. | none; with `--online`, the OS vendor's update service receives the normal update-check request |

| `finding --name <n> --priority ... --area ... --title ... --fix ...` | Records one expert-review finding or improvement idea from the agent (bounded, redacted, labelled `expert review - model judgment`) so that reasoning-based results reach the report. | none |
| `report --name <n> --from <report> [...]` | Merges evidence reports into one dark, self-contained HTML report (no scripts, no external resources, strict CSP, every string escaped) and, only with the explicit `--pdf` flag, prints it to PDF with a locally installed Chromium-based browser. Without the flag or without a browser it writes HTML only and says so. A confirmed fix closes a finding only for the same root, rule and file and only when the retest is newer; an incomplete advisory lookup is shown as incomplete and never as a clear verdict. | none; the browser opens only the generated local file |
| `dashboard` | Re-renders `.cda/reports/dashboard.html` from every stored report. Also runs automatically after each evidence command; the page refreshes itself every five seconds. | none |

Network access is limited in code to the hosts above for `advisories` (redirects refused) and to the operator-named site for `web`. The session-only Threat Radar monitor also uses the public CISA catalogue with consent. For optional model connections see [MODEL_PROVIDERS.md](MODEL_PROVIDERS.md). The panel listens on loopback. An explicit agent-session launch starts the selected installed CLI, whose provider settings govern its model access and data handling.

| Command | What it does | Data leaving the machine |
|---|---|---|
| `doctor`, `providers` | Local readiness and provider status: Node/Git versions, PDF browser, `.cda` ignore rule, `<cli> --version`, presence of key variables. | none |
| `connect --provider <id> [--model] [--key-stdin]` | Saves the provider/model choice in `.cda/config.json`; with `--key-stdin` stores an API key in a user-level 0600 file outside every repository. | none |
| `explain --from <r> --send-summary` | Sends a bounded brief (up to 60 findings: priority, area, redacted title, redacted fix hint, verdict, coverage counts) with a fixed defensive system prompt. `--dry-run` prints the exact payload and sends nothing. Output is sanitized and labelled model judgment. | the brief, to the chosen provider (`openrouter.ai`, `api.anthropic.com`, `api.openai.com`, the provider behind the operator's logged-in `claude`/`codex` CLI, or `127.0.0.1:11434`) |
| `ask --question <q> --send-question` / `chat` | One question, or an interactive conversation; `/explain` in chat asks again before each brief. | the operator's own text (and confirmed briefs) |

PDF printing starts a child process, so it has its own consent flag (`report --pdf`, `demo.mjs --pdf`): the first existing browser from a fixed path list (or `CDA_BROWSER`), with fixed headless arguments and the `file://` URL of the report this tool just wrote. On Linux as root it adds `--no-sandbox`, which is acceptable only because the page is our own script-free HTML. The verdict line in the report ("Act today", "Needs attention", "Routine", "No findings in the checked scope") is derived from priority counts; it is a reading aid, not a score or a certification.

## What these results do and do not prove

- A version match is evidence that a published affected range contains the installed version string. It does not establish reachability or exploitability. Distributions backport fixes.
- No match is not evidence of safety. Desktop applications on Windows and macOS generally have no feed and are **not checked** automatically; the agent researches the riskiest ones with the lookup protocol and cites sources.
- The website check is passive and covers response headers, cookies flags and TLS of one URL. It cannot see injection, access-control or logic flaws, or anything behind a login.
- Listening ports are questions, not findings of compromise.
- Findings from host-tool reading are model judgment and must be labelled as such.

## Not implemented

Exploitation, credential testing, crawling or authenticated web scans, port or network scanning, automatic remediation, package installation, live Windows Update / winget / Homebrew catalogue queries, SIEM/EDR connectors, and anything directed at assets the operator does not own.

## Verification status

Unit tests cover consent gates, parsers, host allowlisting, alias merging, CVSS scoring, redirect bounds and that secrets (cookie values, query strings, response bodies) never enter reports - all with injected command runners and network doubles. See [VERIFICATION.md](VERIFICATION.md) for what was and was not exercised against live services.

## Scanner and CI evidence update

The CLI now imports native Gitleaks, Trivy and OSV-Scanner JSON within the existing approved file scope. It compares stored snapshots and exports bounded SARIF locally. Project dashboards show current retest state and label returning findings. These commands make no outbound requests and start no scanners.

The separate PR runner uses an explicitly authorized base-branch policy to read two checkouts and writes JSON, Markdown, HTML and SARIF. The shipped GitHub workflow installs Node and checks out repository content using pinned actions. It publishes an Actions summary, uses read-only contents permission and runs no candidate scripts. See [formats, coverage and limits](SCANNER_INTEGRATIONS.md).

## Local operator panel and guided audits

`node tools/cda.mjs ui --lang pl` opens the local panel on `127.0.0.1:3109`. It checks the actual listener port in Host, Origin and Referer headers. POST actions require the session token. Reports, prompts, sessions and run state use guarded local paths. Session and run JSON use the same atomic state store as evidence reports. Linked state files and directories are rejected.

A project audit requires an explicit list of relative files. The panel displays the CLI's canonical root and complete proposed list before approval. The approval passes the proposal digest to the CLI. Replacing a proposal invalidates that approval. Computer audits default to local inventory. The panel offers a separate opt-in before sending package names and versions to OSV.dev and downloading CISA KEV.

Each run has its own report names and step history. Cancellation is retained when child processes close. Resume waits for the previous attempt to settle and continues from the first unfinished step. Each local evidence step has a five-minute timeout and a two-megabyte combined output limit. Existing interrupted computer audits retain the separate data-sharing gate when resumed.

The Windows catalog supplies official vendor download URLs and winget identifiers. Registry entries remain in manual lookup until supported advisory evidence is available. Inventory counts distinguish packages eligible for OSV lookup from completed vulnerability checks. Legacy reports based on fixed catalog thresholds contribute an incomplete-coverage warning.

Agent sessions submit one prompt using Claude Code print mode or `codex exec`. The panel shows redacted process output, authentication diagnostics and cancellation. Secret redaction is applied to the accumulated stream before the display limit. It remains heuristic. Detection and invocation share the resolved executable path. Supported npm Windows shims run through Node with literal argument arrays. Copyable PowerShell commands preserve the skill prefix and embedded quotes. Interactive follow-up uses the operator's host chat or terminal.

## Agent review and website planner

The agent-security playbook adds a read-only review route for AI applications, skills and MCP configuration, informed by OWASP Agentic 2026, ASVS 5.0.0 and the MCP security documentation checked on 13 November 2026. It is expert guidance, not a new scanner or connector. Existing local agent rules remain bounded pattern checks. No network destination, OS collector, dependency or implicit permission was added.

The agent missions `changes`, `retest` and `ocr` prepare prompts for the host. The OpenCodeReview mission prepares an integration plan. See the [implementation roadmap](CONTROL_CENTER_ROADMAP.md).

The website's seven-scenario planner generates a localized brief for Codex or Claude Code, with expected evidence and explicit limits. It runs entirely in the browser without target inputs, persistence or audit requests; copying a brief does not grant consent. The evidence-review method adds coverage, counter-evidence and decision framing to the skill. Host/model behavioral acceptance remains separate from document and browser validation.
## Local dashboard console and PDF export

### Connected workbench (15 November 2026)

- The terminal recognises a small explicit set of review-intent phrases and displays
  a deterministic plan form. Submitting it calls the existing workflow endpoint;
  target consent, exact-file approval and package-sharing approval remain separate.
  Model output never becomes a command or implicit approval.
- Report explanation resolves source JSON from the selected generated HTML. The
  operator previews the bounded summary and approves sharing it with the configured
  Codex provider. Only counts, categories, coverage and bundled guidance for known
  local rules are included. No source evidence, paths, package names or imported
  descriptions are transmitted. A digest binds approval to the previewed facts.
- `POST /api/codex/check` requires `consent: true` before running the fixed local
  `codex login status` command (10-second timeout). Raw authentication output is not
  returned. CLI discovery is refreshed; no login secrets or account files are read.
- New Codex sessions capture the JSON `thread.started` identifier. A continuation
  uses `codex exec --sandbox read-only resume --json` with that stored identifier,
  never `--last`. Optional model IDs are bounded literal arguments. Legacy sessions
  replay bounded context. Completed sessions can be named and selected after reload.
- A chat stops after 3 minutes without process output or 10 minutes overall. These
  are recovery limits, not estimated task duration. Reconnection does not submit a
  new model request automatically. The local history shows up to 100 recent turns.
- Comparisons accept compatible validated snapshots. A historical confirmation is
  shown only when a stored retest matches both snapshot digests and the asset key.
  Older retests without these digests cannot establish a matched confirmation.
  Historical confirmation does not assert the current filesystem is unchanged.
- Owner decision pages precede technical evidence in new HTML/PDF reports. Existing
  reports retain their original contents; rerun a review to generate the new layout.
- Tests: `tests/workbench.test.mjs`, `tests/terminal.test.mjs` and existing adversarial,
  workflow, PDF and report tests. No new provider destination or dependency was added.

- `POST /api/launch-agent` accepts an explicit `consent: true` with a bounded chat
  message for Codex only. It starts the installed CLI with `exec --sandbox read-only
  --json --color never`, shell-less and hidden on Windows. The canonical skill is
  named in every turn. The advisory prompt directs audits to the existing consented
  dashboard workflows. This prompt is guidance, not a replacement for OS sandboxing.
- Conversation content goes to the user's configured Codex provider; the dashboard
  adds no provider API, credentials or destination. The UI explains this before send.
  Only completed parent conversations are accepted; one chat turn runs at a time.
  JSON events are parsed as data and rendered as text. Output remains bounded and redacted.
- `POST /api/reports/pdf` requires `consent: true`, a generated contained HTML report
  and the local session token. An isolated Chrome/Edge process prints a local snapshot.
  No report is uploaded. A validated PDF is cached by source hash and offered as a download.
- Regression coverage: `tests/terminal.test.mjs`, `tests/panel-pdf.test.mjs` and
  `tests/ui-reliability.test.mjs`. This is not a raw interactive PTY and does not bypass
  Codex authentication or approval requirements.

## Command Center report discussion

- The dashboard overview, `POST /api/command-center/detail` and `POST /api/command-center/preview` require a local session token. These views use stored reports and perform no new audit or model request.
- The preview shows a fixed priority, remediation or retest task, the system instructions and up to 30 structured findings. It includes priority, area, evidence type, known rule guidance when available, coverage, totals, demo provenance and any saved retest counts. It omits raw evidence, free-form titles, paths, project identifiers and chat history.
- `POST /api/command-center/ask` requires the token, explicit `consent: true` and a matching SHA-256 digest. The server regenerates the preview from the source and selected configuration. It binds the report and its identifier, task, language, instructions, provider, model and destination. The digest remains local. A changed local port is checked again before connecting.
- Each send uses one existing adapter in `tools/providers.mjs`. Supported destinations are the installed Codex or Claude Code CLI, OpenRouter, Anthropic, OpenAI, Google Gemini, Ollama or a local OpenAI-compatible server. Local requests go directly to 127.0.0.1. Verify the server's offline behaviour yourself. There is no automatic provider fallback.
- The answer is sanitized, rendered as text and labelled model judgment. It cannot execute a repair or confirm a retest. Native Codex sessions remain a separate workflow. Tests in `tests/agent-review.test.mjs` use injected callers and a loopback HTTP fixture.

## Command Center model connection checks

- Local detection reads configuration, checks key presence and checks CLI versions. The optional Codex sign-in check uses the existing `/api/codex/check` route with `consent: true`.
- **Fetch models** requires `listConsent: true` for one authenticated GET to the selected provider. Fixed routes are `https://api.openai.com/v1/models`, `https://api.anthropic.com/v1/models`, `https://generativelanguage.googleapis.com/v1beta/openai/models` and `https://openrouter.ai/api/v1/models`. The request contains no prompt. Redirects are blocked. The response is limited to 4 MiB and the first 1,000 entries. Only validated model IDs reach the selector. Local discovery keeps its separate `consent: true` gate and fixed loopback paths.
- **Test connection** requires `testConsent: true` for one invocation of the selected provider with the fixed instruction `Reply only with OK.` and message `Connection test.`. It uses existing CLI or HTTP transports, with a 45-second timeout. The endpoint returns timing and status or an error code. It omits model text, user prompts and reports. CLI login and provider charges still apply.
- Tests and listings do not update the configuration. Credential storage, agent review and native CLI sessions retain separate controls.
