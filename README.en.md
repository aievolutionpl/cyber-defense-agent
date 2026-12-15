<p align="center"><img src="docs/assets/cyber-defense-banner.png" alt="Cyber Defense Agent — Detect, Analyse, Fix, Verify" width="1200" /></p>
<p align="center"><sub>Concept illustration with example data, not a live dashboard. An authorised operator applies fixes; retests verify only the checked scope. Threat Radar is not live attack monitoring.</sub></p>

# Cyber Defense Agent

**Local-first defensive security review and evidence management.**

Cyber Defense Agent is an open-source security program developed by [AI Evolution Polska](https://github.com/aievolutionpl). It helps developers and IT professionals identify security issues in code, computers and authorised websites, prioritise remediation and verify changes. The local program runs independently; AI integration is optional.

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-84CCCF?style=flat-square) ![Local first](https://img.shields.io/badge/Architecture-local--first-84CCCF?style=flat-square) ![License MIT](https://img.shields.io/badge/License-MIT-84CCCF?style=flat-square)

[English](README.en.md) · [Polski](README.md) · [Quick start](#quick-start) · [Sample PDF report](examples/sample-audit-report.pdf)

[Website / Strona WWW](https://aievolutionpl.github.io/cyber-defense-agent/) · [English website](https://aievolutionpl.github.io/cyber-defense-agent/en/) · [GitHub Actions](https://github.com/aievolutionpl/cyber-defense-agent/actions) · [MIT](LICENSE)

## Capabilities

| Module | What it provides |
| --- | --- |
| Command Center Next | Bilingual local dashboard, guided onboarding, saved evidence, historical CVE search and update observations |
| [Asset health](docs/FLEET.md) | Reports → Asset health → Try demo. Open a local fleet JSON export covering Wazuh, ClamAV, Restic and AdGuard Home. |
| Computer Security | Software and port inventory, OS security posture, firewall, encryption and available update information |
| Code & Dependency Review | Bounded review of approved files and dependencies; JSON/SARIF scanner report imports |
| Website Security | Passive checks of authorised websites, TLS, headers, cookies and selected configuration |
| Threat Radar | Optional hourly CISA KEV public catalogue refresh while the local server runs; correlation with saved CVE observations |
| Patch Planning | Update observations and proposed actions; installation remains with the authorised operator |
| AI Security Review | Expert playbooks for agents, skills, MCP, databases, networks and incident response; not automatic scanners for those areas |
| AI Analyst | Optional model-assisted explanation of findings and remediation planning |
| Reports & Retest | Local HTML, Markdown, JSON and optional PDF reports, comparison and verification within comparable checks |

## Quick start

**Portable preview:** download the archive for your OS from a successful [Portable packages](https://github.com/aievolutionpl/cyber-defense-agent/actions) workflow, extract it into your own directory and run `Start-Cyber-Defense.cmd` (Windows) or `Start-Cyber-Defense.command` (macOS/Linux). The bundle includes Node.js; Git and npm are not needed. On macOS/Linux you can also use `sh Start-Cyber-Defense.command`. Signed public installers are not available yet. The dashboard offers a demo and optional AI setup. See the [portable guide](docs/PORTABLE.md).


**Requirements:** Git and Node.js 22 or later. The local CLI and demo require no npm dependency installation or AI API key.

```bash
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/cda.mjs ui --lang en
```

1. Open the address printed in the terminal (default `http://127.0.0.1:3109/command-center?lang=en`).
2. Choose **Open demo → Run demo** to see before and after reports using sample data.
3. Return to Command Center and turn on **Include demo**. To review your own project, choose **Project & code**, enter the directory and file list, then approve the scope.
4. Read **What next?** and apply the reviewed change yourself.
5. Choose **Check again** and approve the same file list. The result separates verified fixes, persistent findings, insufficient data and new findings.

Stop the server with **Ctrl+C**. If the default port is occupied, use e.g. `node tools/cda.mjs ui --lang en --port 3111`.

[Detailed getting-started guide](docs/GETTING_STARTED.md)

## How it works

```text
Choose target → approve scope → collect evidence
    → report and prioritise → remediation plan → retest
```

The program separates tool observations from model judgment. Reports provide findings, evidence, limitations, recommendations and verification steps. An absence of findings is not proof of security. Confirmation of a fix applies only to the relevant, comparable retest.

### Operating the Command Center

![Command Center showing six sample reports and an interactive 3D globe](docs/assets/command-center-pl.jpg)

*Local dashboard in Polish with demo data enabled. The arcs are illustrative. Drag the globe, use the arrow keys or pause the animation.*

- In **Overview**, select a priority from P0 to P3 to see matching reports. Counters add up saved observations. Findings may recur in several snapshots.
- **New audit** opens the scenario picker. The globe shortcuts open individual forms. Selecting an area starts no checks.
- In **Reports**, search by name, filter for incomplete or stale snapshots and open a report to see findings and recorded retests. **Projects** and **Findings** open the related tools.
- Open **Audit history** and pick a period. Select a column, move the slider or start replay. Each column shows P0–P3 findings from a single report. [See an example with eight synthetic snapshots](docs/assets/audit-history-pl.jpg).
- Under **Compare code reviews**, select two local reviews of the same project. The results distinguish new, persistent and missing findings from fixes confirmed by a matching saved retest. **Plan a retest with AI** preselects the later report. Sending requires separate approval.
- Press **Ctrl+K**, **⌘K** or **/** to find a report, priority, CVE or view. Filter details by priority and browse 12 entries per page. The panel covers the first 400 findings. Open the JSON source for the full list.
- Search saved CVEs in **Threat Radar**. **Updates** lists update observations by report. Installation remains manual.
- Choose **Discuss with AI** in a report or open **AI agents**. Pick a provider and task, then select **Prepare preview**. Check the recipient, instructions and up to 30 summarized findings. Copy the text or approve one send. **AI setup** lets you configure and test a connection.

To enable the Threat Radar monitor, approve connections to CISA.gov for this session and select **Start catalogue monitor**. It downloads the public catalogue immediately and hourly while the server is running. Matching against up to 300 displayed historical observations happens locally; no inventory or CVE list is transmitted. Select **Stop** to disable further fetches. A server restart requires fresh consent. A match does not establish that a device is currently affected.

## Terminal usage

```bash
node tools/cda.mjs --help
node tools/demo.mjs --lang en
node tools/cda.mjs doctor --lang en
node tools/cda.mjs start --lang en
```

### Example reviews

Only assess assets you own or are authorised to review. Use consent flags only after approving the specific operation.

```bash
# Local computer review
node tools/cda.mjs inventory --name pc --yes
node tools/cda.mjs posture --name pc-posture --yes

# Optional advisory lookup (shares package names and versions with OSV)
node tools/cda.mjs advisories --inventory pc --name pc-vulns --share-package-names

# Passive authorised website review (replace the address)
node tools/cda.mjs web --url https://example.com --name site --authorized

# Report from saved observations
node tools/cda.mjs report --name security-report --from pc-posture --from pc-vulns --lang en
```

For code reviews, use the guided form or the `scope`, `approve`, `review` and `retest` commands. Approve the exact file list first. Reports are stored in `.cda/reports/`. Create a PDF with `--pdf` after approving local browser execution, or use your browser's print-to-PDF feature.

## Optional AI integration

No AI account is needed for the local demo. Connect Codex, Claude Code, OpenRouter, Anthropic, OpenAI, Google Gemini (API), Ollama or a local OpenAI-compatible server if desired. Availability and costs depend on the provider and configuration.

```bash
node tools/cda.mjs providers
node tools/cda.mjs connect --provider codex
node tools/cda.mjs explain --from demo-before --dry-run
```

Inspect the brief before explicitly allowing transmission with `--send-summary`. The built-in explanation route shares a bounded, redacted brief. External agent hosts have their own permissions and data-handling rules.

### OpenAI Codex

Open the repository in Codex and enter:

```text
$cyber-defense demo
```

### Claude Code

Open the repository in Claude Code and enter:

```text
/cyber-defense demo
```

Other hosts can read the canonical [SKILL.md](skills/cyber-defense/SKILL.md). Compatibility with Cursor, Antigravity, Hermes and other environments depends on the host; this is not a claim of native integration with every product. See [host compatibility](docs/HOST_COMPATIBILITY.md) and [model providers](docs/MODEL_PROVIDERS.md).

## Security and limitations

- The server binds to loopback. Execution requests and the new evidence API require a session token. Do not expose the local interface directly to the internet.
- File reads are scoped to approved files. External advisory and model transmissions require the relevant consent.
- Labelled demo reports are excluded by default from Command Center Next; unlabelled reports are not automatically verified as production evidence.
- This is not antivirus, EDR, a 24/7 SOC service or automatic patch deployment. The monitor tracks a public KEV catalogue, not fleet telemetry.
- Use findings as decision support, not as a certification or comprehensive penetration test.

## Development and documentation

```bash
npm ci
npm run check
npm run build
npm run dev
```

`npm run check` runs skill checks, tests, lint, type checking and the website build. npm dependencies are required for website development, not the local CLI.

| Document | Purpose |
| --- | --- |
| [Getting started](docs/GETTING_STARTED.md) | First-run guide in EN/PL |
| [Architecture](docs/ARCHITECTURE.md) | Program architecture |
| [Threat model](docs/THREAT_MODEL.md) | Trust boundaries and threats |
| [Roadmap](docs/COMMAND_CENTER_NEXT.md) | Implemented capabilities and next stages |
| [Scanner integrations](docs/SCANNER_INTEGRATIONS.md) | Importing scanner reports |
| [Security policy](SECURITY.md) / [Privacy](PRIVACY.md) | Vulnerability disclosure and privacy |

## Licence

Developed by **AI Evolution Polska**. Released under the [MIT licence](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for attribution.

## Security core

A shared built-in module runner, versioned rule pack, local run journals and bounded code finding history. Web reviews are restricted to public addresses and the authorised hostname. The new API projects saved reports into a normalized format without replacing the original evidence. [Architecture decisions and limitations](docs/SECURITY_CORE_MIGRATION.md).

### Local models / BYOM

In **AI setup**, select Ollama (port 11434) or **Local OpenAI-compatible server** (default 1234, e.g. LM Studio). Start a trusted local server, discover models, choose an identifier, save and test the connection. Custom ports are supported. Connections go directly to 127.0.0.1 without redirects or automatic cloud fallback. The selected server must actually perform offline inference; loopback alone cannot guarantee this. [Local model guide (EN/PL)](docs/LOCAL_MODELS.md).
