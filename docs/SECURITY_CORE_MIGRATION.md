# Security core migration

This incremental change strengthens the existing portable product without replacing the consent and evidence mechanisms.

| Review recommendation | Implemented | Remaining gate |
| --- | --- | --- |
| 1. Module contract | Nine trusted built-in module manifests and one CLI runner, used by panel and guided workflows that invoke CLI; authenticated registry API | Consolidate non-scan commands, guided task routing and CI/demo callers. No dynamic third-party plugin loading. |
| 2. Findings schema | Read-only cda.finding.v2 migration projection for supported saved reports; evidence references, provenance, confidence boundaries, bounded output; authenticated API | Make v2 authoritative only after preserving all coverage, source fingerprints and retest compatibility; migrate exporters later. |
| 3. Scanner runners | Existing parsers remain supported | Do not execute Gitleaks, Trivy, OSV-Scanner or Semgrep until per-platform process isolation, verified official binary pins, offline rules/databases and snapshot confinement are tested. A copied directory and SHA-256 alone do not sandbox a binary. |
| 4. Rules as data | Seven existing line-regex rules moved into a bundled JSON pack with positive/negative fixtures; structural lodash and multiline logic remain code. Held-out benchmark stays separate. | Further packs require validated trusted rule grammar and bounded execution; never load untrusted regex/plugins automatically. |
| 5. History | Bounded local-code history from saved reports and explicit retest results; first/last seen and reopened | SQLite is not the primary store. Node 22's node:sqlite remains active development; introduce an optional version-gated store with migration/recovery tests before adopting it. Stable asset identities needed for host history. |
| 6. Policy/audit | Shared preflight on migrated modules, original adapter-level checks retained; per-run hash-linked journals; public-address validation and pinned HTTP/TLS socket lookup | Journal detects within-file changes only, not deletion or complete rewriting by a local administrator. Not a global or externally anchored audit trail. Vendor OS update service destinations remain vendor-managed. |
| 7. API/panel | Authenticated module, findings and history endpoints in existing local server | Keep both working interfaces until a unified task API provides progress, cancellation and resume with parity. |
| 8. Types/CI/distribution | Existing Linux/Windows/macOS CI and portable build; added Node test coverage command | Adopt checkJs incrementally after typing boundaries; no npm public package or single executable publication in this change. |

## Public web policy

Only public address destinations are allowed. All resolved A/AAAA answers must satisfy the conservative public-address policy; a validated address is pinned to the socket. Literal private, reserved, loopback, link-local, mapped and metadata addresses are denied. Cross-host/port redirects and HTTPS downgrades are refused. An HTTP-to-HTTPS upgrade on the same hostname with default ports is allowed. To review a different destination, obtain fresh authorization and start a new review. This is an application policy, not a replacement for network egress enforcement. TLS probes use the same public-address resolution. Compressed response bodies are not decompressed; coverage may be incomplete.

## Local APIs

With the current local session token, GET /api/modules lists the built-in registry, GET /api/findings/v2 projects saved observations and GET /api/findings/history returns bounded local code history. Legacy reports remain authoritative. These are not live telemetry or a replacement for a verified retest. Journals in .cda/audit contain run identifiers, local-operator label, timestamps, scope digest and state, not file content, raw targets or credentials. They record module entry/exit, not every consent or export action. The completed event describes module execution, not successful report persistence.

## Verification

Run npm run check, npm run test:coverage and the existing portable package workflow. New tests cover policy denial, journal integrity, rule fixtures, v2 projections/history, public address classification, mixed DNS answers, pinned lookup and redirect restrictions. No external scanner execution is added.
