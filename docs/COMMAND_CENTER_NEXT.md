# Cyber Defense 2.0: staged delivery plan

## Local Command Center

The CLI and portable launcher open `/command-center` in Polish or English. The project workspace at `/workspace`, findings explorer at `/` and optional AI settings at `/setup` remain available. The overview, new audit, reports, Threat Radar, updates and AI agents views use the loopback server and its session token. Scripts, the sampled Natural Earth map and Manrope fonts are bundled locally. See [asset licences](../tools/workspace-panel/THIRD_PARTY.md).

- The 3D globe illustrates the audit areas. It receives no geographic or device data. Drag, use arrow keys, press Home to reset or pause the animation. Reduced motion starts it paused. The area shortcuts open consent forms without running checks.
- The dashboard reads up to 200 saved reports through StateStore. Marked and standard legacy demos are hidden by default. Other snapshots have unclassified provenance. Missing or invalid dates, future dates outside a five-minute tolerance and reports over seven days old are flagged.
- The priority chart filters reports by P0–P3. Counts are per snapshot and can overlap. Summaries that cannot be read remain unknown. Detail carries the priority filter into the report and pages the first 400 normalized findings in groups of 12. The JSON link opens the source.
- Select a report, a task and one existing provider. Review the instructions, recipient and bounded facts locally before copying or approving a send. The server recomputes the digest and refuses changes to the underlying report or request. The answer is displayed as plain text for review. See [expert capabilities](EXPERT_CAPABILITIES.md).

## Audit history and quick search

- Open `#timeline` to browse the full history or a rolling 7, 30 or 90 days. Each column represents a single dated snapshot, ordered oldest to newest. Height indicates P0–P3 observations. Horizontal spacing represents sequence only. Undated, invalid and excessively future-dated records remain available in Reports. Empty and unreadable summaries use separate markers.
- The chart shows up to eight columns at once. Replay advances through stored results only after an explicit start. Seeking, leaving the view, opening quick search or hiding the tab stops playback. Reduced motion removes the transitions.
- Only validated local code reviews with strictly increasing timestamps and compatible project, scanner and demo status can be paired. Group numbers are temporary and convey no authority. The session-protected `POST /api/command-center/compare` checks the actual sources again and returns priority counts and coverage flags. This view does not create files or run a new check.
- A historical confirmation requires a matching saved retest for both exact report digests, project, rule, file and provenance with a valid timestamp at or after the later report. Matching checks at most 250 stored report entries. An unobserved finding with no such confirmation needs verification. The optional AI shortcut selects the later report and retest task with consent off.
- **Ctrl+K**, **⌘K** or **/** searches visible report metadata, priority filters, CVE observations and views. Results are limited to 40 matches. Arrow keys change selection, Enter opens and Escape closes.

## Public threat catalogue monitor (implemented, session-only)

- Threat Radar includes an explicit opt-in control for the CISA KEV public catalogue. A fixed HTTPS endpoint is fetched immediately and then hourly, while the local server is running. Redirects are refused; responses are bounded and validated. No inventory, CVE list or device identity is sent.
- The last successful catalogue stays in memory; errors and age are visible. Stop cancels in-flight requests and future fetches. Restarting the server disables monitoring until fresh consent.
- The monitor compares up to 300 saved CVE observations, excluding marked demos. Matches are not evidence of a current device vulnerability or an active attack. Reports of unknown provenance remain unclassified.
- This is not fleet monitoring, persistent background scheduling, EPSS enrichment or automated patching.

## Next releases and acceptance gates

| Stage | Deliverables | Acceptance gate |
| --- | --- | --- |
| 0.5 | Stable asset IDs, operator-approved asset registry, project association, explicit demo isolation, findings lifecycle, coverage indicators, unified UI | No duplicate asset identity assumptions; stale and unknown data distinguishable; keyboard and 320/390/768/1440 layouts checked |
| 0.6 | Persistent scoped scheduler, EPSS enrichment, approved inventory correlation (session KEV monitor implemented) | Fixed destinations, bounded streaming/parsing, timeout/backoff, persisted scope/expiry/revocation, no silent model calls, offline and malformed-feed tests |
| 0.7 | Optional GitHub Security, Wazuh, Intune, Action1 adapters; offline scanner imports remain available | Separate least-privilege credentials and data-sharing consent per adapter, no cross-tenant data, rate limits, source provenance and contract tests |
| 0.8 | Patch queue, policy engine, approval digest, pilot rings, maintenance windows, verification and rollback where supported | No model-to-shell path; independent policy checks; exact target and action; fail closed on expired approvals; post-update evidence and recovery exercises |
| 0.9 | AI agent/MCP checks, incident correlation, evidence-backed AI analyst, safe model output validation | Test hostile tool outputs/prompt injection, missing evidence, false positives, cancellation and cross-context isolation |
| 2.0 | Optional centrally managed fleet, RBAC, tenant isolation, audit logs, backup/restore, executive reporting | Threat model review, independent security tests, operator pilot and explicit production authorization |

## Product invariants
- A public vulnerability advisory does not prove a given asset is affected, reachable or compromised.
- A stored observation is not current telemetry. Missing coverage is unknown, not safe.
- A proposed change is not a verified fix; preserve existing retest criteria.
- Default Guardian mode is read-only. Copilot proposes actions; future limited autopilot requires a separately approved, deterministic policy and executor. Production isolation, IAM changes and disruptive actions remain human-authorized.
- Keep base CLI dependency-free. Prefer adapters to existing patch and monitoring systems; no unbounded model privileges.
- Do not deploy, enable a scheduler, transmit private data, merge or publish a release merely because this document describes the capability.

## Verification

In a disposable checkout with no previous reports, run the following commands.

    node --test tests/command-center.test.mjs tests/command-center-ui.test.mjs tests/agent-review.test.mjs tests/report-history.test.mjs
    npm run check
    npm run demo
    node tools/cda.mjs ui --lang pl

Open the local URL printed by the CLI in a Chromium test context. Run the Playwright page function in `scripts/command-center-acceptance.js` against this origin. It expects the six synthetic CLI reports, intercepts the send endpoint and leaves KEV off. It exercises PL/EN navigation, report search, keyboard, clipboard, consent resets, motion controls and 320/390/768/1440 px layouts. Record observed results and test limits in [VERIFICATION.md](VERIFICATION.md).
