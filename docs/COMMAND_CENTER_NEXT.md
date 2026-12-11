# Cyber Defense 2.0: staged delivery plan

## Foundation preview (this branch)
- Local, read-only Command Center at /command-center, accessible from the two existing panels.
- Four functional views: overview, evidence snapshots, historical Threat Radar, update observations.
- Uses the existing StateStore report boundary; no new target reads, network calls, model calls, writes or installations.
- Excludes explicitly marked demos and standard legacy demo names by default; operator can include them. Other legacy reports are unclassified, not proven production. Labels stale/undated evidence, bounded data and per-report counts. No absolute security score or inferred unique device identity.
- Aqua Splash (#84CCCF), dark graphite, responsive layout, PL/EN, no external fonts or inline scripts, same local server/CSP.
- First-run mission cards open the existing review form without triggering execution. New API requires the local session token. CVE search works on bounded historical data.\n- Existing CLI, consent ladder, reports, agent chat and retests remain authoritative. The existing interfaces remain available; this is not yet a unified replacement.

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
New regression tests cover empty data, CVE deduplication, stronger KEV evidence, unknown values, stale evidence, per-snapshot update counts and truncation. Run:

    node --test tests/command-center.test.mjs tests/command-center-ui.test.mjs
    npm run check
    npm run demo
    node tools/cda.mjs ui --lang pl

Open /command-center?lang=pl and /command-center?lang=en using the reported local port. Verify the four tabs, refresh, no-data and failure states, old-panel links, keyboard access, mobile layouts and strict CSP in a browser. Record only observed results in VERIFICATION.md. This branch does not claim those checks have passed until they have actually run.
