import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import { collectPosture, renderPosture, osSupport, parseApt, parseDnf, parseBrew, parseWinget, updateCommands, aptSetting } from "../tools/posture.mjs";

const missing = () => null;
const ALLOWED = /^(systemctl|lsblk|apt|dnf|sw_vers|fdesetup|\/usr\/libexec\/ApplicationFirewall\/socketfilterfw|spctl|csrutil|defaults|brew|softwareupdate|powershell\.exe|winget)$/;

test("posture check needs consent, runs fixed commands only and records no identity", () => {
  assert.throws(() => collectPosture({}), /EXPLICIT_APPROVAL_REQUIRED/);
  assert.throws(() => collectPosture({ consent: "yes" }), /EXPLICIT_APPROVAL_REQUIRED/);
  assert.throws(() => collectPosture({ consent: true, platform: "aix" }), /UNSUPPORTED_PLATFORM/);
  const calls = [];
  const run = (command, args) => {
    calls.push([command, ...args]);
    if (command === "systemctl") return { code: 3, stdout: "inactive\n" };
    if (command === "lsblk") return { code: 0, stdout: "disk\npart\npart\n" };
    if (command === "apt") return { code: 0, stdout: "Listing...\nopenssl/noble-security 3.0.13-0ubuntu3.5 amd64 [upgradable from: 3.0.13-0ubuntu3.4]\ncurl/noble-updates 8.5.0-2ubuntu10.7 amd64 [upgradable from: 8.5.0-2ubuntu10.6]\n" };
    return null;
  };
  const files = {
    exists: (file) => file === "/var/run/reboot-required",
    read: (file) => {
      if (file === "/etc/os-release") return 'ID=ubuntu\nVERSION_ID="20.04"\n';
      if (file === "/etc/ssh/sshd_config") return "PermitRootLogin yes\nPasswordAuthentication yes\n";
      throw Object.assign(new Error("missing"), { code: "ENOENT" });
    },
    mtime: () => Date.now() - 30 * 86400_000,
  };
  const report = collectPosture({ consent: true, platform: "linux", run, files, now: Date.parse("2026-12-07T00:00:00Z") });
  assert.equal(report.format, "cda.posture.v1");
  const ids = report.findings.map((f) => f.id);
  for (const id of ["HOST-OS-EOL", "HOST-FIREWALL", "HOST-DISK", "HOST-REBOOT", "HOST-SSH-ROOT", "HOST-SSH-PASSWORD", "HOST-PENDING", "HOST-CACHE"]) assert.ok(ids.includes(id), id);
  assert.equal(report.support.status, "unsupported");
  assert.equal(report.pending.total, 2);
  assert.equal(report.pending.security, 1);
  assert.equal(report.pending.items[0].name, "openssl");
  assert.ok(["D", "F"].includes(report.score.grade));
  assert.equal(report.policy.installation, false);
  assert.equal(report.policy.vendorUpdateServiceContacted, false);
  for (const [command] of calls) assert.match(command, ALLOWED);
  const serialized = JSON.stringify(report) + renderPosture(report);
  assert.ok(!serialized.includes(os.hostname()) || os.hostname().length < 3);
  assert.match(renderPosture(report), /run them yourself, after a backup/);
});

test("vendor update services are contacted only with the online consent", () => {
  const calls = [];
  const posture = JSON.stringify({ defender: { realtime: false, antivirus: true, signatureAgeDays: 12 }, firewall: [{ profile: "Domain", enabled: true }, { profile: "Public", enabled: false }], bitlocker: "Off", uac: 1, smb1: true, rdpDenied: 0, rebootPending: true, lastHotfix: "2026-01-02", os: { build: "19045", ubr: "5011", display: "22H2", edition: "Professional" } });
  const run = (command, args) => {
    calls.push([command, ...args]);
    if (command === "powershell.exe" && args.at(-1).includes("Microsoft.Update.Session")) return { code: 0, stdout: JSON.stringify([{ title: "2026-11 Cumulative Update", kb: "5099999", severity: "Critical", security: true }]) };
    if (command === "powershell.exe") return { code: 0, stdout: posture };
    if (command === "winget") return { code: 0, stdout: "Name            Id                Version  Available Source\n--------------------------------------------------------------\nMozilla Firefox Mozilla.Firefox   120.0    133.0     winget\n7-Zip           7zip.7zip         22.01    24.09     winget\n2 upgrades available.\n" };
    return null;
  };
  const offline = collectPosture({ consent: true, platform: "win32", run, now: Date.parse("2026-12-07T00:00:00Z") });
  assert.equal(calls.length, 1, "offline mode reads local settings only");
  assert.equal(offline.pending.total, 0);
  assert.ok(offline.pending.sources.every((s) => s.status === "skipped_offline"));
  for (const id of ["HOST-OS-EOL", "HOST-AV", "HOST-AV-SIGNATURES", "HOST-FIREWALL", "HOST-DISK", "HOST-SMB1", "HOST-RDP", "HOST-REBOOT", "HOST-PATCH-AGE"]) assert.ok(offline.findings.some((f) => f.id === id), id);
  calls.length = 0;
  const online = collectPosture({ consent: true, online: true, platform: "win32", run, now: Date.parse("2026-12-07T00:00:00Z") });
  assert.equal(online.pending.total, 3);
  assert.equal(online.pending.security, 1);
  assert.ok(online.updateCommands.some((c) => c.code.includes("winget upgrade --id Mozilla.Firefox --exact")));
  assert.equal(online.policy.vendorUpdateServiceContacted, true);
  for (const [command] of calls) assert.match(command, ALLOWED);
});

test("macOS posture reads protections and keeps Homebrew offline", () => {
  const envs = [];
  const run = (command, args, opts = {}) => {
    envs.push([command, opts.env]);
    const answers = { sw_vers: "13.6.1\n", fdesetup: "FileVault is Off.\n", "/usr/libexec/ApplicationFirewall/socketfilterfw": "Firewall is disabled. (State = 0)\n", spctl: "assessments enabled\n", csrutil: "System Integrity Protection status: enabled.\n", defaults: "0\n", brew: JSON.stringify({ formulae: [{ name: "openssl@3", installed_versions: ["3.3.0"], current_version: "3.4.1" }], casks: [] }) };
    return command in answers ? { code: 0, stdout: answers[command] } : null;
  };
  const report = collectPosture({ consent: true, platform: "darwin", run });
  assert.equal(envs.find(([c]) => c === "brew")[1].HOMEBREW_NO_AUTO_UPDATE, "1");
  assert.ok(!envs.some(([c]) => c === "softwareupdate"));
  for (const id of ["HOST-OS-EOL", "HOST-DISK", "HOST-FIREWALL", "HOST-AUTOUPDATE", "HOST-PENDING"]) assert.ok(report.findings.some((f) => f.id === id), id);
  assert.ok(report.checks.some((c) => c.id === "HOST-SIP" && c.state === "pass"));
});

test("lifecycle table and parsers stay conservative", () => {
  const now = Date.parse("2026-12-07T00:00:00Z");
  assert.equal(osSupport({ platform: "linux", os: { id: "ubuntu", version: "24.04" } }, now).status, "supported");
  assert.equal(osSupport({ platform: "linux", os: { id: "ubuntu", version: "25.04" } }, now).status, "unsupported");
  assert.equal(osSupport({ platform: "linux", os: { id: "debian", version: "11" } }, now).status, "unsupported");
  assert.equal(osSupport({ platform: "linux", os: { id: "debian", version: "12" } }, now).status, "supported");
  assert.equal(osSupport({ platform: "win32", windows: { build: "26100", edition: "Professional" } }, now).status, "unsupported");
  assert.equal(osSupport({ platform: "win32", windows: { build: "26100", edition: "Enterprise" } }, now).status, "supported");
  assert.equal(osSupport({ platform: "win32", windows: { build: "26200", edition: "Core" } }, now).status, "supported");
  assert.equal(osSupport({ platform: "linux", os: { id: "arch", version: "rolling" } }, now).status, "unknown");
  assert.deepEqual(parseApt("garbage\n"), []);
  assert.equal(parseDnf("kernel.x86_64   6.11.3-200.fc40   updates\nLast metadata expiration\n")[0].name, "kernel");
  assert.equal(parseBrew('{"casks":[{"name":"firefox","installed_versions":"120","current_version":"133"}]}')[0].available, "133");
  assert.deepEqual(parseWinget("No installed package found matching input criteria."), []);
  assert.match(updateCommands("linux", { id: "fedora" })[0].code, /dnf upgrade/);
});

test("review fixes: failed update queries, Windows Server and commented apt settings", () => {
  const now = Date.parse("2026-12-07T00:00:00Z");
  const base = JSON.stringify({ firewall: [], os: { build: "20348", edition: "ServerStandard", product: "Windows Server 2022 Standard" } });
  const run = (command, args) => {
    if (command === "powershell.exe" && args.at(-1).includes("Microsoft.Update.Session")) return { code: 1, stdout: "" };
    if (command === "powershell.exe") return { code: 0, stdout: base };
    if (command === "winget") return { code: 1, stdout: "" };
    return null;
  };
  const report = collectPosture({ consent: true, online: true, platform: "win32", run, now });
  assert.deepEqual(report.pending.sources.map((s) => s.status), ["error", "error"]);
  assert.ok(!report.checks.some((c) => c.id === "HOST-PENDING" && c.state === "pass"), "a failed query never reads as 'no updates'");
  assert.equal(report.support.status, "supported");
  assert.match(report.support.name, /Server 2022/);
  assert.ok(!report.findings.some((f) => f.id === "HOST-OS-EOL"));
  assert.equal(osSupport({ platform: "win32", windows: { build: "99999", edition: "ServerDatacenter" } }, now).status, "unknown");
  // A fully patched machine: the query succeeds and prints an empty JSON array.
  const patched = collectPosture({ consent: true, online: true, platform: "win32", now, run: (command, args) => command === "powershell.exe" ? (args.at(-1).includes("Microsoft.Update.Session") ? { code: 0, stdout: "[]" } : { code: 0, stdout: base }) : null });
  assert.equal(patched.pending.sources.find((s) => s.id === "windows-update").status, "ok");
  assert.ok(patched.checks.some((c) => c.id === "HOST-PENDING" && c.state === "pass"));

  const files = (content) => ({ exists: () => false, mtime: () => now, read: (file) => {
    if (file === "/etc/os-release") return 'ID=ubuntu\nVERSION_ID="24.04"\n';
    if (file === "/etc/apt/apt.conf.d/20auto-upgrades") return content;
    throw Object.assign(new Error("missing"), { code: "ENOENT" });
  } });
  const linuxRun = () => null;
  const auto = (content) => collectPosture({ consent: true, platform: "linux", run: linuxRun, files: files(content), now }).checks.find((c) => c.id === "HOST-AUTOUPDATE").state;
  assert.equal(auto('// APT::Periodic::Unattended-Upgrade "1";\nAPT::Periodic::Unattended-Upgrade "0";\n'), "fail");
  assert.equal(auto('APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n'), "pass");
  assert.equal(auto('APT::Periodic {\n  Update-Package-Lists "1";\n  Unattended-Upgrade "1"; // daily\n};\n'), "pass");
  assert.equal(auto('/* APT::Periodic::Unattended-Upgrade "1"; */\nAPT::Periodic { Unattended-Upgrade "0"; };\n'), "fail");
  assert.equal(aptSetting('APT { Periodic { Unattended-Upgrade "1"; }; };', "APT::Periodic::Unattended-Upgrade"), "1");
});
