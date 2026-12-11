# Offline integration decisions

Primary sources reviewed 2026-12-11. These are upstream capabilities and design recommendations. A release example indicates maintenance activity, without promising compatibility, support or a preferred version. Include prereleases only in exploratory validation.

Upstream | Release seen | Upstream licensing
--- | --- | ---
[wazuh](https://github.com/wazuh/wazuh) | [4.10.6 RC1](https://github.com/wazuh/wazuh/releases) | GPLv2 plus file exceptions
[clamav](https://github.com/Cisco-Talos/clamav) | [1.5.5](https://github.com/Cisco-Talos/clamav/releases) | GPLv2
[restic](https://github.com/restic/restic) | [0.20.0](https://github.com/restic/restic/releases) | BSD-2-Clause
[AdGuardHome](https://github.com/AdguardTeam/AdGuardHome) | [1.1.0-b.2](https://github.com/AdguardTeam/AdGuardHome/releases) | GPLv3
[portmaster](https://github.com/safing/portmaster) | [2.2.9](https://github.com/safing/portmaster/releases) | GPLv3
[keepassxc](https://github.com/keepassxreboot/keepassxc) | [2.8.0](https://github.com/keepassxreboot/keepassxc/releases) | GPLv2 or GPLv3, check COPYING
[cryptomator](https://github.com/cryptomator/cryptomator) | [1.20.0-beta3](https://github.com/cryptomator/cryptomator/releases) | GPLv3 or separate commercial terms
[osquery](https://github.com/osquery/osquery) | [5.25.0](https://github.com/osquery/osquery/releases) | Apache-2.0 / GPLv2
[alertmanager](https://github.com/prometheus/alertmanager) | [0.35.1](https://github.com/prometheus/alertmanager/releases) | Apache-2.0

## First candidates

- **Wazuh**. Prefer an approved subset of [manager JSON alerts](https://documentation.wazuh.com/current/user-manual/manager/alert-management.html) over API access. The manager stores text and JSON. Use event time, rule ID, level and a source-scoped event identifier. Leave raw logs, usernames and addresses behind. A quiet export may reflect filtering. Require manual association for agent IDs reused across managers. Linux central services with Windows, macOS and Linux agents. [Quickstart](https://documentation.wazuh.com/current/quickstart.html) recommends 4 vCPU, 8 GiB RAM and 50 GB for 1–25 agents. Keep this stack external.
- **ClamAV**. [Local scanning](https://docs.clamav.net/manual/Usage/Scanning.html) offers text summaries and a daemon protocol. Prefer completed English clamscan summaries. Reject partial summaries and omit filenames. Record completion and signature dates separately when available. A version string alone gives no update timestamp. Windows, macOS and Linux. Database memory and scan I/O favour importing existing reports. Do not open daemon sockets.
- **Restic**. [Scripting formats](https://restic.readthedocs.io/en/stable/075_scripting.html) include snapshots JSON and backup JSON lines. Require a snapshot identifier for snapshot evidence. A skipped snapshot can omit the ID. Track exit outcome independently, including partial failures. Check output and restoration exercises are separate evidence. Remove paths, hostnames, tags and repository locations. Never accept keys. Windows, macOS and Linux. Verification may require substantial repository reads outside the platform.
- **AdGuard Home**. Use an operator-exported JSON subset of [GET /control/stats](https://github.com/AdguardTeam/AdGuardHome/blob/master/openapi/openapi.yaml). Whitelist numeric counters. Exclude client and domain rankings, query records and configuration secrets. Compare matching windows only. Zero volume cannot establish DNS availability. Windows, macOS and Linux. Service storage varies with retention and query volume. No DNS changes or service credentials.

## Defer direct adapters

- **Portmaster**. [Developer documentation](https://docs.safing.io/portmaster/) describes a local API. No stable portable aggregate report was confirmed. Windows and Linux use OS-specific network components with ongoing monitoring overhead. Consider only a versioned summary of policy counts. Exclude connection histories and application paths.
- **KeePassXC**. [User guide](https://keepassxc.org/docs/KeePassXC_UserGuide) describes vault reports and exports. CLI and browser integration have excessive scope for this purpose. Never ingest KDBX, CSV, XML or entry details. Accept only manual confirmation of a dated review. Windows, macOS and Linux. No extra database decryption or memory cost for the platform.
- **Cryptomator**. [Desktop guide](https://docs.cryptomator.org/en/latest/desktop/getting-started/) covers local encrypted vaults on Windows, macOS and Linux. No suitable machine-readable assurance API was confirmed. A manual review date suffices. Never mount vaults, inspect metadata or copy recovery material. Avoid additional filesystem and encryption overhead.

## Additional self-hosted candidates

- [osquery result logs](https://osquery.readthedocs.io/en/stable/deployment/logging/) for inventory on Windows, macOS and Linux. Evaluate predefined package counts from exported JSON. Differentials require a baseline. Avoid arbitrary queries and personal identifiers.
- [Alertmanager v2](https://github.com/prometheus/alertmanager/blob/main/api/v2/openapi.yaml) for service and backup failure summaries. An approved JSON export could feed monthly reports. Allowlist status and timestamps, omit labels, URLs and annotations. Missing alerts cannot establish recovery.

## Commercial distribution boundary

Keep the independent MIT parser separate from upstream programs. Exchange only operator-authorised data. Do not bundle binaries, link libraries, reuse upstream assets or copy documentation into code. Copyleft permits commercial use subject to licence conditions. Recheck exact tags, exceptions, notices, source obligations, trademarks and third-party components before redistribution. Preserve required notices for permissively licensed code too. Review Cryptomator's commercial terms separately if distributing under different conditions. No bundled redistribution has been cleared.

On each upstream format change, add a synthetic fixture, test missing fields and reject unsupported versions before widening acceptance. No external service should be necessary to run these checks.

