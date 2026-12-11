# Cyber Defense Agent | pre-upgrade review

This is a source review of the 0.4.0 package. The v2 name identifies a development track. The package version remains the release reference.

## Baseline and scope

The GitHub connector returned individual source files. Direct checkout failed at DNS resolution and code search returned no file inventory. This review samples the paths below and cannot certify a complete enumeration of modules, tests or workflows. See [verification](VERIFICATION.md) for run-specific results. Earlier successful runs there apply only to their original revisions.

Reviewed the repository instructions, canonical skill, both READMEs, package scripts, roadmap, architecture, release notes and responsible-use guidance. Followed the CLI, scope, engine, scanner adapters, PR review, dashboard, panel API, workbench, providers, safe writes, visual and PDF paths. Inspected the scope regression suite and the Node matrix workflow.

## Decisions from the review

| Area | Finding | Decision |
| --- | --- | --- |
| Access | `scope.mjs` limits approval to 160 exact files, 4 MiB each. It rejects links and checks paths at read time. | Keep that boundary. Bound parsed record counts separately because small documents can expand into many rows. |
| Evidence | `scanner-adapters.mjs` maps scanner output into findings. A DNS counter or a snapshot is a different observation. | Keep imported operational history separate from confirmed remediation and advisory findings. |
| Operator experience | The public site, local Command Center and project workspace look related but have different capabilities. The local server routes the workspace through `/workspace`. | Label static reports with source and assessment time. Show missing evidence explicitly. Avoid a fourth server. |
| Sharing | Model calls already have provider controls. Workbench previews bind consent to a digest. | Keep the first offline report outside model context. Any later sharing must re-use these controls. |
| Rendering | `visual.mjs` and the local dashboard both present report data. Dashboard controls require a server, exported reports must remain inert. | Share normalized facts, keep separate presentation layers, escape operator labels in every renderer. |
| Maintenance | The skill heading says v0.3, contributor guidance mentions v0.2, and the older architecture text describes planned model routing despite existing providers. | Reconcile version labels and date historical design notes before publication. |
| Performance | Large imports could block local dashboard requests if parsed synchronously inside a route. | Parse outside the server. Limit retained fields, use indexed identities and paginate before enabling dashboard history. |

## Regression and distribution risks

`tests/security.test.mjs` exercises consent, expiry, scope mutation, path traversal, junctions and hard links. Preserve those tests alongside parser fixtures. The Node 22 workflow in `.github/workflows/node-v01-check.yml` runs npm ci, check, demo, onboarding and summary on Windows, macOS and Ubuntu. A feature branch push alone misses its two-branch push filter. Review the pull request checks on the exact revision.

The local CLI uses Node 22+ and the website has separate development dependencies. A CI source run does not validate a portable binary. Before describing a platform as portable, test a clean unpack in a path with spaces, read-only installation files, writable private state, offline use and a missing PDF browser. Verify signing and quarantine behaviour on macOS, Windows launcher policy and Linux executable permissions. No installer certification is implied here.
