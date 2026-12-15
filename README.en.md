# Cyber Defense Agent

[Polski](README.md) · [English website](https://aievolutionpl.github.io/cyber-defense-agent/en/) · [Sample PDF report](examples/sample-audit-report.pdf)

This branch contains the v0.2 defensive CLI and the offline fleet preview. For the newer Command Center, see the [default branch](https://github.com/aievolutionpl/cyber-defense-agent/tree/codex/node-v0.1).

## Quick start

Use Node.js 22 or newer. The local demo runs on synthetic data without installing packages.

```sh
git clone --branch main https://github.com/aievolutionpl/cyber-defense-agent.git
cd cyber-defense-agent
node tools/demo.mjs
```

Open `.cda/reports/demo-report.html` to see the sample review and retest. Run `node tools/cda.mjs start` for the terminal menu or `node tools/cda.mjs ui` for the local web interface.

## Preview · Offline fleet reports

Run from the repository root with Node.js 22 or newer. Open the resulting HTML locally.

```sh
node tools/fleet.mjs --demo --lang en > fleet-demo.html
```

[Import guide and limitations](docs/FLEET.md) · [Demo screenshot](docs/assets/fleet-demo.png)

The demo covers 29 synthetic assets over 30 days. Switch between all assets, failed checks and gaps in the evidence. Expand an asset to see the source behind a score.

For your own data, follow the [import guide](docs/FLEET.md). The CLI reads explicitly approved local exports from Wazuh, ClamAV, Restic and AdGuard Home. Keep reports private because they may include asset labels and notes. A passing backup check only confirms that the export describes a completed snapshot. Test recovery separately.

## Documentation

[Agent compatibility](docs/HOST_COMPATIBILITY.md) · [Scanner reports](docs/SCANNER_INTEGRATIONS.md) · [Responsible use](docs/RESPONSIBLE_USE.md) · [Privacy](PRIVACY.md) · [Verification](docs/VERIFICATION.md) · [MIT licence](LICENSE)
