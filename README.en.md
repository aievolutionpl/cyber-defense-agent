# Cyber Defense Agent

[Polski](README.md) · [Quick start](#quick-start) · [Repair plan](#repair-plan) · [Website](https://aievolutionpl.github.io/cyber-defense-agent/en/) · [Sample PDF](examples/sample-audit-report.pdf) · [MIT](LICENSE)

**A local dashboard for reviewing code, a computer and your own website.** Open a report, pick the most urgent task and check the result against the same scope. The demo needs no account, API key or npm packages. AI is optional.

## Quick start

Use **Git and Node.js 22+** or download a [portable build](docs/PORTABLE.md). Run these commands in a terminal. The demo works on a separate copy of the bundled sample project.

```bash
git clone --branch codex/node-v0.1 https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/demo.mjs --lang en
node tools/cda.mjs ui --lang en
```

1. Open the address printed in the terminal, usually `http://127.0.0.1:3109/command-center?lang=en`. Turn on **Include demo**.
2. Press **Ctrl+K** or **⌘K**, type `demo-before` and select the report. Look for the **P1** finding about lodash 4.17.20.
3. Open **Repair plan** and move the task through **In progress** to **Ready for retest**. Read the verification step.
4. In **Audit history**, compare `demo-before` with `demo-after`. The demo changes the version to 4.17.21 in the copied file. The saved retest confirms that specific fix.

The HTML report is in `.cda/reports/demo-report.html`. If you start with an empty dashboard, choose **Open demo → Run demo**. Press **Ctrl+C** to stop the server.

![Repair plan with six storefront tasks, an impact summary and verification instructions](docs/assets/repair-plan-en.jpg)

*Dashboard with a separate fictional storefront example. The [overview](docs/assets/command-center-pl.jpg) has an interactive 3D globe. Rotate it with the arrow keys, pause the animation or choose an area to open a review form.*

## Repair plan

Choose a report and a priority from P0 to P3. The queue puts the most urgent tasks first. Each task has its own stage and shows the available recommendations and verification steps.

| Stage | What to do next |
| --- | --- |
| To do | Check the evidence, scope and impact on users. |
| In progress | Plan the change and a rollback. Apply it within the approved scope. |
| Ready for retest | Repeat the check. Only a comparable retest can confirm a fix. |

- The counters filter the queue. **Copy anonymous list** copies the entire plan as task numbers, priorities, areas and stages. It omits titles, paths and evidence.
- Stages are saved in `.cda/plans/` for that report version. A different report has its own plan. If another tab changes the plan, refresh before editing again.
- **Client summary / PDF** shows counts with an optional company name entered for this preview only. Review print preview and disable browser headers before saving as PDF.
- **Resume previous work** brings matching active tasks from the nearest earlier report into In progress. Both local reviews must cover the same scope completely. Existing in-progress and ready tasks are preserved. History shows observation counts, not confirmed fixes.
- **Discuss repairs with AI** and **Plan retest with AI** select the report and task in the form. Review the brief for the whole report. Sending requires separate approval.

### Reading a retest

| Result | Meaning |
| --- | --- |
| `confirmed_fixed` | Repeating the check confirmed the fix within the tested scope. |
| `still_present` | The check detected the issue again. |
| `insufficient_data` | Comparable evidence is missing. See `demo-no-data` for an example. |

[Audit history](docs/assets/audit-history-pl.jpg) shows individual snapshots. The same issue can appear more than once. A missing entry in an import still needs verification. Changing a task stage leaves the finding count and retest result unchanged.

## Reviewing your own assets

Work only on assets you are authorised to review. Choose **New audit** and check the scope in the form. For a project, supply the directory and exact file list. After applying a change yourself, choose **Check again** and approve the same scope.

| View | What you can do |
| --- | --- |
| Project & code | Review approved files and dependencies or [import JSON or SARIF](docs/SCANNER_INTEGRATIONS.md). The tool never runs project code. |
| Computer and updates | With approval, inspect local settings, software, ports and available update information. The operator installs updates. |
| Website | Passively check a public URL, TLS, headers and cookie settings. |
| Reports and history | Filter reports, replay history and compare code reviews of the same project. The panel covers up to 200 reports and the first 400 findings in report details. Open the JSON source for the full list. |
| [Asset health](docs/FLEET.md) | Reports → Asset health → Try demo. Open a local fleet JSON export covering Wazuh, ClamAV, Restic and AdGuard Home. |
| Threat Radar | Search saved CVEs. With approval, the dashboard downloads CISA KEV immediately and hourly while running. Matching covers up to 300 observations locally. |
| AI agents | Preview a brief, prioritise findings or plan a retest. [Expert guides](docs/EXPERT_CAPABILITIES.md) also cover agents, MCP, databases and incident response. |

**Privacy.** Keep `.cda/` private. It can contain paths and evidence. The dashboard binds to loopback and uses a session token. Do not expose it to the internet. Demo reports are hidden by default. External queries and model calls require separate approvals.

## Terminal usage

```bash
node tools/cda.mjs --help
node tools/demo.mjs --lang en
node tools/cda.mjs doctor --lang en
node tools/cda.mjs start --lang en
```

### Offline fleet report

Generate a [sample report](docs/assets/fleet-demo.png) for 29 synthetic assets. Open the HTML file in your browser. Choose a new filename if the file already exists.

```bash
node tools/fleet.mjs --demo --lang en > fleet-demo.html
```

The [import guide](docs/FLEET.md) explains how to load approved exports and read the score alongside coverage.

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

Open **Command Center → AI connections** and choose how to connect.

| Access | First step |
|---|---|
| Subscription with CLI access | Run `codex login` or start `claude` and enter `/login` in your terminal. Refresh local status in the panel. Codex also offers a sign-in check. |
| OpenAI, Anthropic, Gemini or OpenRouter | Set the environment variable before starting the panel or paste a one-off key. API billing is separate from chat subscriptions. |
| Ollama, LM Studio or llama.cpp | Start a trusted local server and enter its port. |

**Fetch models** requests a list from the selected server. You can also type a model ID. Detecting a key or CLI does not confirm model access. Approve one message without a report and choose **Test connection**. Charges or usage limits may apply. The result and response time stay in the current tab.

Choose **Save as default** to remember the model for that provider. Saving a key requires separate approval and uses an unencrypted user file outside the repository. In **AI agents → Prepare preview**, check the recipient, instructions and up to 30 summarised findings. Copy the brief or approve a single send.

```bash
node tools/cda.mjs providers
node tools/cda.mjs connect --provider codex
node tools/cda.mjs explain --from demo-before --dry-run
```

Use `--send-summary` only after reviewing the brief. External hosts have their own permissions and policies for conversation data.

### OpenAI Codex

Open this repository in Codex and enter `$cyber-defense demo`.

### Claude Code

Open this repository in Claude Code and enter `/cyber-defense demo`.

### Other hosts and local models

The [canonical skill](skills/cyber-defense/SKILL.md) describes the review process. Cursor, Antigravity and Hermes capabilities depend on the host. See [host compatibility](docs/HOST_COMPATIBILITY.md) and [model providers](docs/MODEL_PROVIDERS.md).

Ollama defaults to port 11434 and the local API to 1234. Test a model before saving the configuration. Confirm the server actually processes data locally. See the [local model guide](docs/LOCAL_MODELS.md).

## Troubleshooting

| Symptom | Solution |
| --- | --- |
| The dashboard is empty | Enable **Include demo** or create a report in this checkout. |
| The port is busy | Run `node tools/cda.mjs ui --lang en --port 3111`. |
| No reports are available for comparison | Choose two local code reviews of the same project in one period. Check completeness and approved scope. |
| I want to run the program without Git | Follow the [portable guide](docs/PORTABLE.md) for a successful [GitHub Actions](https://github.com/aievolutionpl/cyber-defense-agent/actions) run. Development packages include Node.js. Signed installers are not yet available. |

## Development and documentation

Website development and the full project check require npm dependencies. `npm run check` validates skills, runs tests, lints the website, checks types and builds the static site.

```bash
npm ci
npm run check
npm run demo -- --lang en
npm run dev
```

- [Getting started](docs/GETTING_STARTED.md) · [Responsible use](docs/RESPONSIBLE_USE.md) · [Privacy](PRIVACY.md) · [Security policy](SECURITY.md)
- [Architecture](docs/ARCHITECTURE.md) · [Security core](docs/SECURITY_CORE_MIGRATION.md) · [Threat model](docs/THREAT_MODEL.md) · [Roadmap](docs/COMMAND_CENTER_NEXT.md) · [Verification](docs/VERIFICATION.md)

[AI Evolution Polska](https://github.com/aievolutionpl) · [MIT licence](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
