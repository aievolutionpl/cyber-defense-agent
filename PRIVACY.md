# Privacy and cookies

Effective 14 December 2026. Applies to this repository's static site and first-party local tools. External providers have their own policies.

## Public website

The website serves static assets and synthetic demonstrations. It has no account, upload form, payment system, advertising, analytics SDK, model API connection or embedded third-party video. Fonts, graphics and the silent hero video are served with the site. Demo choices exist in page memory and reset on reload.

The application does not set cookies or use localStorage, sessionStorage, IndexedDB or browser fingerprinting. Its copy buttons write the selected command or prompt to your clipboard when clicked; they do not read your clipboard. Language is selected through the URL. Motion preferences are read from your browser and OS, and the page's pause control is in memory only.

Because this release has no optional tracking or application cookies, it shows a cookie-policy link instead of a misleading consent banner. If tracking is added later, update the policy and implement any legally required opt-in before loading optional trackers.

GitHub Pages receives normal web requests, including IP address and browser/request information. Hosting infrastructure and your browser may retain access logs or cache files under their own policies. We do not control GitHub's retention. See [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Following a GitHub or other external link sends a request to that service; this page does not control it.

## Local tools

The CLI reads only the explicitly approved files for review/import. It writes scope, report and summary state into `.cda/` in the trusted tools repository. That state can include absolute paths, locations and redacted evidence. It is excluded from Git. There is no telemetry. Opening Command Center reads saved reports locally. The interactive globe uses bundled geographic data and does not request your location.

Additional operations require separate approval. `inventory --yes` lists installed software and listening TCP ports of the machine it runs on; it stores names, versions and port numbers, and does not record the hostname, user names, paths or process names. `advisories --share-package-names` sends package names, versions and ecosystem labels to OSV.dev (operated by Google) and downloads the public CISA Known Exploited Vulnerabilities list; those services receive your IP address and the submitted package list under their own policies. `web --authorized` sends ordinary GET requests (the page, its own scripts, a few public files) and two TLS handshakes to the site you name and to hosts it redirects to; response bodies, cookie values, query strings and detected secret values are not stored (only a masked fingerprint). `web --dns` additionally queries the domain's public DNS records through your system resolver. `posture --yes` reads local protection settings and the local package cache; `posture --online` lets your operating system's own update tool (Windows Update, winget, Apple softwareupdate) contact its vendor, as a normal update check does. A software list can itself be sensitive: review reports before sharing them. `report` and `dashboard` write local HTML files; `report` starts a locally installed Chromium-based browser in headless mode only when you pass `--pdf`, to print that one local file to PDF, with no network request by the report itself. `finding` stores text the agent supplies after pattern redaction. The terminal intake does not persist answers. The demo creates a synthetic temporary project which remains available for inspection; its location is printed in the demo output.

You control local retention. Revocation disables a scope; it does not erase existing reports. Remove your local `.cda/` state and identified synthetic scratch directory when no longer needed, after verifying their paths. Do not publish private findings in an issue or pull request.

## Optional model connection

The optional CLI commands `explain --send-summary`, `ask --send-question` and `chat` can send text to the selected provider. Options include Claude Code or Codex CLI, OpenRouter, Anthropic, OpenAI, Google Gemini, Ollama and a local OpenAI-compatible server. CLI login and provider terms apply. OpenRouter can forward requests to model vendors. Local connectors contact 127.0.0.1 directly. Check that your server and selected model actually process data offline. A local server can forward requests elsewhere.

The CLI's `explain --dry-run` shows its bounded brief before sending. Provider settings live in `.cda/config.json`. Keys come from environment variables or, if requested, a user-level file outside the repository. CLI answers can be saved locally as Markdown labelled model judgment. Each provider's own retention and training settings apply.

### Command Center

AI connections checks local key presence and CLI installation. Fetching models sends the selected API key to that provider for a model list, or asks the chosen local server for metadata. Each connection test sends a fixed test message through the chosen adapter. It includes no report. Providers can charge for the test. Results stay in page memory until reload. A pasted key is used for the chosen request and is written to the unencrypted user credentials file only when you explicitly opt in and save. The environment key has priority. Model IDs and local ports are remembered in `.cda/config.json`.

Repair plan stages are manual notes. Changing a stage stores a format identifier and stage list in `.cda/plans/`, under a digest of the local report and ordered tasks. Replacing a report creates a separate plan. Earlier stage files can remain until you remove them. Treat the whole `.cda/` directory as private. The plan’s copy button writes task numbers, areas, priority levels, counts and stages to your clipboard. Review these details before sharing. The plan adds no stages to an AI brief. Choosing an AI task opens the existing report preview workflow.

Quick search uses the visible report metadata and CVE observations already loaded in the page. Search terms stay in the browser. Audit history, replay and comparison use saved reports. Comparison returns aggregate counts and coverage flags to this tab. It creates no new report and sends no model request. Choosing to plan a retest opens a separate preview workflow.

Opening a report or preparing an agent preview makes local requests only. When you choose another agent from the project workspace, the report identifier passes through this tab's session storage and is removed on arrival. The question and approval stay behind. Copying writes the displayed instructions and brief to your clipboard.

Sending requires separate approval each time. The selected provider receives the instructions, a fixed task and structured facts for one report, including up to 30 finding summaries. The request omits raw evidence, file paths, source names and conversation history. Review the destination and text first. This view does not save answers as conversation history. Native agent conversations have separate controls and local history.

With explicit session consent, Threat Radar downloads the public KEV catalogue from CISA immediately and hourly while the server runs. Matching happens locally. CISA receives ordinary network request information, without your CVE list or inventory. Stop the monitor or close the server to end the downloads.

## AI agent hosts

Codex, Claude Code and other hosts may send prompts, tool output and conversation attachments to their model providers, depending on your account and configuration. Running the CLI through a host can expose its output to that host even when a command itself sends nothing. Keep sensitive reports out of chat, review redaction locally, and use the bounded model summary only after deciding what may be shared. This project cannot override a provider's processing, retention or training settings. No provider integration is configured by the website.

## Questions or vulnerabilities

Use the [security reporting guidance](SECURITY.md) for sensitive issues; public issues are suitable only for non-sensitive policy questions. Do not send passwords, private logs or access tokens.
