# Offline evidence architecture

The first v2 increment uses a separate local CLI and a static PL/EN report. The existing Command Center, project workspace and public site retain their own entry points. This document defines boundaries for the increment and for future extensions.

## Processing contract

1. The operator selects an export, source and asset. Only the trusted application grants file access. Imported fields cannot expand scope, choose additional paths or grant consent.
2. Use [ScopedReader](../tools/scope.mjs) for target files. Apply its exact path and byte controls before parsing. Limit records and validate timestamps, counters and expected structures before aggregation.
3. Project each source into a small set of typed observations. Keep provenance separate from untrusted display text. Never use imported text as instructions, HTML, a provider prompt or a command.
4. Associate observations by explicit asset identity. Compare like sources within one asset. Keep observation time distinct from import time. Missing time cannot prove freshness.
5. Render a local snapshot. Keep static output script-free and self-contained. Treat even redacted reports as private because counts, dates and operator labels can disclose business information.

## What the evidence can support

| Export | Supported inference | Unproven |
| --- | --- | --- |
| Wazuh | A rule generated an alert | Compromise, current exposure, verified fix |
| ClamAV | A scan reported counts for its scope | Continuous protection or remediation |
| Restic | A snapshot was recorded | Integrity, successful restore, off-site storage |
| AdGuard Home | Aggregate activity in the supplied interval | Current service availability or individual behaviour |

## Extension boundaries

Use StateStore for existing report contracts and [safe-write](../tools/safe-write.mjs) for any additional private state. Keep demo identities isolated from operator data. A historical record cannot satisfy the engine's live retest rules. Distinguish posture, coverage and freshness so unknown or stale evidence remains visible.

Future dashboard routes must retain the local server's request checks and CSP. Future AI summaries must use the existing preview and provider consent path, with a fresh digest after any change. No importer needs a network destination, model, external process, repository password or automatic corrective action.
