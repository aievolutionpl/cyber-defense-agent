import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { deny } from "./scope.mjs";
import { markdown } from "./redact.mjs";
import { osRelease } from "./inventory.mjs";

/**
 * Security posture of THIS machine: protections that are on or off, missing updates and operating-system
 * support status. Fixed, shell-less, read-only queries only; nothing is installed, enabled or changed.
 * Queries that contact a vendor update service (Windows Update, winget sources, Apple softwareupdate)
 * run only with the separate `online` consent. Hostname, user names and paths are never recorded.
 */

const clean = (value, max = 160) => (typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const PRIORITY = { critical: "P0", high: "P1", medium: "P2", low: "P3", info: "P3" };
export const POSTURE_PENALTY = { critical: 35, high: 15, medium: 6, low: 2, info: 0 };
export const MAX_PENDING = 500;

/** Run a fixed command without a shell. Returns { code, stdout } or null when the program is missing. */
const defaultRun = (command, args, { env } = {}) => {
  const result = spawnSync(command, args, {
    encoding: "utf8", shell: false, timeout: 120_000, maxBuffer: 16 * 1024 * 1024, windowsHide: true,
    stdio: ["ignore", "pipe", "ignore"], env: env ? { ...process.env, ...env } : process.env,
  });
  if (result.error) return null;
  return { code: result.status ?? 1, stdout: String(result.stdout ?? "") };
};
const defaultFs = {
  exists: (file) => fs.existsSync(file),
  read: (file) => fs.readFileSync(file, "utf8"),
  mtime: (file) => fs.statSync(file).mtimeMs,
};

const WINDOWS_POSTURE =
  "$ErrorActionPreference='SilentlyContinue';$o=[ordered]@{};" +
  "try{$d=Get-MpComputerStatus;$o.defender=[ordered]@{realtime=[bool]$d.RealTimeProtectionEnabled;antivirus=[bool]$d.AntivirusEnabled;signatureAgeDays=[int]$d.AntivirusSignatureAge}}catch{};" +
  "try{$o.firewall=@(Get-NetFirewallProfile|ForEach-Object{[ordered]@{profile=[string]$_.Name;enabled=[bool]$_.Enabled}})}catch{};" +
  "try{$b=Get-BitLockerVolume -MountPoint $env:SystemDrive;$o.bitlocker=[string]$b.ProtectionStatus}catch{};" +
  "$o.uac=(Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System').EnableLUA;" +
  "$o.rebootPending=(Test-Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\WindowsUpdate\\Auto Update\\RebootRequired') -or (Test-Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Component Based Servicing\\RebootPending');" +
  "try{$h=Get-HotFix|Where-Object{$_.InstalledOn}|Sort-Object InstalledOn -Descending|Select-Object -First 1;$o.lastHotfix=$h.InstalledOn.ToString('yyyy-MM-dd')}catch{};" +
  "try{$o.smb1=[bool](Get-SmbServerConfiguration).EnableSMB1Protocol}catch{};" +
  "$o.rdpDenied=(Get-ItemProperty 'HKLM:\\System\\CurrentControlSet\\Control\\Terminal Server').fDenyTSConnections;" +
  "$au=Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU';$o.autoUpdateDisabled=($au.NoAutoUpdate -eq 1);" +
  "$cv=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';$o.os=[ordered]@{product=[string]$cv.ProductName;edition=[string]$cv.EditionID;build=[string]$cv.CurrentBuildNumber;display=[string]$cv.DisplayVersion;ubr=[string]$cv.UBR};" +
  "$o|ConvertTo-Json -Compress -Depth 4";

const WINDOWS_UPDATE_QUERY =
  "$ErrorActionPreference='Stop';$s=(New-Object -ComObject Microsoft.Update.Session).CreateUpdateSearcher();" +
  "$r=$s.Search('IsInstalled=0 and IsHidden=0 and Type=''Software''');" +
  "ConvertTo-Json -Compress -Depth 3 -InputObject @($r.Updates|Select-Object -First 200|ForEach-Object{[ordered]@{title=[string]$_.Title;kb=[string]($_.KBArticleIDs -join ',');severity=[string]$_.MsrcSeverity;security=[bool]($_.Categories|Where-Object{$_.Name -match 'Security'})}})";

/**
 * Last effective value of an apt.conf key. Understands comments (//, #, /* *\/) and
 * scoped blocks such as APT::Periodic { Unattended-Upgrade "1"; }; as apt.conf(5) allows.
 */
export function aptSetting(text, key) {
  const source = String(text ?? "").slice(0, 64_000).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(?:\/\/|#)[^\n]*/g, " ");
  const scope = [];
  let value = null;
  for (const m of source.matchAll(/([A-Za-z0-9:_.-]+)\s*\{|\}|([A-Za-z0-9:_.-]+)\s+"([^"\n]*)"\s*;/g)) {
    if (m[1]) scope.push(m[1]);
    else if (m[0] === "}") scope.pop();
    else if ([...scope, m[2]].join("::").toLowerCase() === key.toLowerCase()) value = m[3];
  }
  return value;
}

/** Operating-system support dates from vendor lifecycle pages (checked 2026-12-07). Unknown versions are reported as unknown. */
export function osSupport({ platform, os: release, windows }, now = Date.now()) {
  const day = (iso) => Date.parse(`${iso}T00:00:00Z`);
  if (platform === "win32" && windows?.build) {
    const build = Number(windows.build);
    const edition = clean(windows.edition, 40);
    const consumer = !/Enterprise|Education|IoT|Server/i.test(edition);
    if (/Server/i.test(edition) || /Server/i.test(windows.product ?? "")) {
      // Server releases follow their own lifecycle; only list the ones we are sure of and leave the rest unknown.
      const server = { 14393: ["Windows Server 2016", "2027-01-12"], 17763: ["Windows Server 2019", "2029-01-09"], 20348: ["Windows Server 2022", "2031-10-14"], 26100: ["Windows Server 2025", "2034-10-10"] }[build];
      if (!server) return { name: `Windows Server build ${build}`, status: "unknown", endedOn: null, note: "Server release not in the built-in lifecycle table; check Microsoft's Windows Server release information." };
      return { name: server[0], status: day(server[1]) < now ? "unsupported" : "supported", endedOn: server[1], note: `Extended support ${day(server[1]) < now ? "ended" : "ends"} on ${server[1]}.` };
    }
    if (build && build < 22000) return { name: "Windows 10", status: "unsupported", endedOn: "2025-10-14", note: "Windows 10 left mainstream support on 14 October 2025; the consumer Extended Security Updates year ended on 13 October 2026. Without a paid ESU plan it receives no security updates." };
    const table = { 22621: ["22H2", "2024-10-08", "2025-10-14"], 22631: ["23H2", "2025-11-11", "2026-11-10"], 26100: ["24H2", "2026-10-13", "2027-10-12"], 26200: ["25H2", "2027-10-12", "2028-10-10"] };
    const row = table[build];
    if (!row) return { name: `Windows 11 build ${build}`, status: build > 26200 ? "supported" : "unknown", endedOn: null, note: "Version not in the built-in lifecycle table; check Microsoft's release information page." };
    const end = consumer ? row[1] : row[2];
    return { name: `Windows 11 ${row[0]}`, status: day(end) < now ? "unsupported" : "supported", endedOn: end, note: `${consumer ? "Home/Pro" : "Enterprise/Education"} servicing ${day(end) < now ? "ended" : "ends"} on ${end}. Feature updates to a newer version are free.` };
  }
  if (platform === "linux" && release?.id === "ubuntu" && /^\d\d\.\d\d$/.test(release.version)) {
    const [yy, mm] = release.version.split(".").map(Number);
    const lts = yy % 2 === 0 && mm === 4;
    const released = Date.UTC(2000 + yy, mm - 1, 1);
    const end = new Date(released);
    if (lts) end.setUTCFullYear(end.getUTCFullYear() + 5); else end.setUTCMonth(end.getUTCMonth() + 9);
    const endIso = end.toISOString().slice(0, 7);
    return { name: `Ubuntu ${release.version}${lts ? " LTS" : ""}`, status: end.getTime() < now ? "unsupported" : "supported", endedOn: endIso, note: lts ? `Standard security support runs about five years (until ${endIso}); Ubuntu Pro extends it.` : `Interim releases get about nine months of updates (until ${endIso}).` };
  }
  if (platform === "linux" && release?.id === "debian" && /^\d+/.test(release.version)) {
    const major = Number(/^\d+/.exec(release.version)[0]);
    const ends = { 10: "2024-06-30", 11: "2026-08-31", 12: "2028-06-30", 13: "2030-06-30" };
    const end = ends[major];
    if (!end) return { name: `Debian ${major}`, status: major < 10 ? "unsupported" : "unknown", endedOn: null, note: "Check the Debian LTS page." };
    return { name: `Debian ${major}`, status: day(end) < now ? "unsupported" : "supported", endedOn: end, note: `Security support including LTS ${day(end) < now ? "ended" : "runs until"} ${end}.` };
  }
  if (platform === "darwin" && /^\d+/.test(release?.version ?? "")) {
    const major = Number(/^\d+/.exec(release.version)[0]);
    if (major < 14) return { name: `macOS ${release.version}`, status: "unsupported", endedOn: null, note: "Apple ships security fixes for roughly the current and two previous macOS versions; this one is older. Verify on Apple's security releases page." };
    return { name: `macOS ${release.version}`, status: "unknown", endedOn: null, note: "Apple does not publish end-of-support dates. Install every available update and check Apple's security releases page." };
  }
  return { name: clean(`${release?.id ?? platform} ${release?.version ?? ""}`, 60), status: "unknown", endedOn: null, note: "Not in the built-in lifecycle table." };
}

/** `apt list --upgradable` output (offline; uses the local package cache). */
export function parseApt(text) {
  return String(text).split("\n").flatMap((line) => {
    const match = /^([a-z0-9][a-z0-9+.-]*)\/(\S+)\s+(\S+)\s+\S+\s+\[upgradable from:\s*([^\]]+)\]/i.exec(line.trim());
    return match ? [{ name: match[1], available: clean(match[3], 80), installed: clean(match[4], 80), security: /-security/.test(match[2]), source: "apt" }] : [];
  });
}
/** `dnf check-update --cacheonly` output. */
export function parseDnf(text) {
  return String(text).split("\n").flatMap((line) => {
    const match = /^([A-Za-z0-9_.+-]+)\.(?:x86_64|aarch64|noarch|i686|armv7hl|ppc64le|s390x)\s+(\S+)\s+(\S+)\s*$/.exec(line.trim());
    return match ? [{ name: match[1], available: clean(match[2], 80), installed: null, security: false, source: "dnf" }] : [];
  });
}
/** `brew outdated --json=v2` output. */
export function parseBrew(text) {
  const data = JSON.parse(text || "{}");
  return [...(data.formulae ?? []), ...(data.casks ?? [])].map((item) => ({
    name: clean(item.name, 120), installed: clean(Array.isArray(item.installed_versions) ? item.installed_versions.at(-1) : item.installed_versions, 80),
    available: clean(item.current_version, 80), security: false, source: "brew",
  })).filter((item) => item.name);
}
/** `winget upgrade` table output, parsed by header column positions. */
export function parseWinget(text) {
  const lines = String(text).replace(/\r/g, "").split("\n");
  const headerIndex = lines.findIndex((line) => /\bId\b/.test(line) && /\bVersion\b/.test(line) && /\bAvailable\b/.test(line));
  if (headerIndex < 0) return [];
  const header = lines[headerIndex].replace(/^[^A-Za-z]*/, (m) => " ".repeat(m.length));
  const col = (name) => header.search(new RegExp(`\\b${name}\\b`));
  const [idCol, versionCol, availableCol, sourceCol] = [col("Id"), col("Version"), col("Available"), col("Source")];
  const out = [];
  for (const line of lines.slice(headerIndex + 2)) {
    if (!line.trim() || /^\d+ upgrades? available/i.test(line.trim()) || /^-+$/.test(line.trim())) continue;
    if (line.length < availableCol) continue;
    const id = line.slice(idCol, versionCol).trim();
    const name = line.slice(0, idCol).trim();
    const installed = line.slice(versionCol, availableCol).trim();
    const available = line.slice(availableCol, sourceCol > 0 ? sourceCol : undefined).trim();
    if (!/^[A-Za-z0-9][\w.+-]{1,120}$/.test(id) || !available) continue;
    out.push({ name: clean(name || id, 120), id, installed: clean(installed, 80), available: clean(available, 80), security: false, source: "winget" });
  }
  return out;
}

const check = (id, title, state, severity, evidence, fix) => ({ id, title, state, severity, priority: state === "fail" ? PRIORITY[severity] : null, evidence: clean(evidence, 220), fix });

function linuxPosture(run, files, now) {
  let release = { id: "linux", version: clean(os.release(), 60), codename: null };
  try { release = osRelease(files.read("/etc/os-release")); } catch { /* keep kernel */ }
  const checks = [];
  const active = (unit) => run("systemctl", ["is-active", unit])?.stdout.trim() === "active";
  const firewall = ["ufw", "firewalld", "nftables"].filter((unit) => active(unit));
  checks.push(firewall.length
    ? check("HOST-FIREWALL", "Firewall service is running", "pass", "medium", `Active: ${firewall.join(", ")}`, "")
    : check("HOST-FIREWALL", "No firewall service is running", "fail", "medium", "ufw, firewalld and nftables are not active.", "Enable a firewall: sudo ufw enable (Ubuntu/Debian) or sudo systemctl enable --now firewalld (Fedora/RHEL). Allow only the services you need."));
  const blocks = run("lsblk", ["-n", "-l", "-o", "TYPE"]);
  if (blocks) checks.push(/\bcrypt\b/.test(blocks.stdout)
    ? check("HOST-DISK", "Disk encryption (LUKS) is in use", "pass", "medium", "A dm-crypt volume is present.", "")
    : check("HOST-DISK", "No encrypted disk volume found", "fail", "medium", "lsblk lists no crypt volume.", "On laptops and portable machines, use full-disk encryption (LUKS) so a lost device does not expose data. It is normally chosen at installation."));
  else checks.push(check("HOST-DISK", "Disk encryption could not be checked", "unknown", "medium", "lsblk is unavailable.", ""));
  const reboot = files.exists("/var/run/reboot-required");
  checks.push(reboot
    ? check("HOST-REBOOT", "A restart is needed to finish installing updates", "fail", "medium", "/var/run/reboot-required exists.", "Restart the machine so patched kernels and libraries are actually in use.")
    : check("HOST-REBOOT", "No pending restart reported", "pass", "medium", "", ""));
  let autoUpdates = "unknown";
  try {
    // Last uncommented assignment wins, as in apt; comments (// or #) are ignored.
    const value = aptSetting(files.read("/etc/apt/apt.conf.d/20auto-upgrades"), "APT::Periodic::Unattended-Upgrade");
    autoUpdates = value !== null && value !== "0" ? "on" : "off";
  } catch {
    if (run("systemctl", ["is-enabled", "dnf-automatic.timer"])?.stdout.trim() === "enabled" || run("systemctl", ["is-enabled", "dnf5-automatic.timer"])?.stdout.trim() === "enabled") autoUpdates = "on";
  }
  checks.push(autoUpdates === "on"
    ? check("HOST-AUTOUPDATE", "Automatic security updates are on", "pass", "medium", "", "")
    : check("HOST-AUTOUPDATE", autoUpdates === "off" ? "Automatic security updates are off" : "Automatic security updates are not configured", autoUpdates === "off" ? "fail" : "unknown", "medium", autoUpdates === "off" ? "Unattended-Upgrade is not set to 1." : "No unattended-upgrades or dnf-automatic configuration found.", "Debian/Ubuntu: sudo apt install unattended-upgrades && sudo dpkg-reconfigure -plow unattended-upgrades. Fedora: sudo dnf install dnf-automatic && sudo systemctl enable --now dnf-automatic.timer."));
  try {
    const sshd = files.read("/etc/ssh/sshd_config");
    const setting = (key) => new RegExp(`^\\s*${key}\\s+(\\S+)`, "im").exec(sshd)?.[1]?.toLowerCase();
    if (setting("PermitRootLogin") === "yes") checks.push(check("HOST-SSH-ROOT", "SSH allows direct root login", "fail", "high", "PermitRootLogin yes in /etc/ssh/sshd_config.", "Set PermitRootLogin no (or prohibit-password), log in as a normal user and use sudo. Then reload sshd."));
    if (setting("PasswordAuthentication") === "yes") checks.push(check("HOST-SSH-PASSWORD", "SSH accepts passwords", "fail", "medium", "PasswordAuthentication yes in /etc/ssh/sshd_config.", "Use SSH keys and set PasswordAuthentication no, after confirming key login works in a second session."));
  } catch { /* no SSH server configuration */ }

  const pending = [];
  const sources = [];
  let cacheAgeDays = null;
  const apt = run("apt", ["list", "--upgradable"], { env: { LC_ALL: "C" } });
  if (apt) {
    pending.push(...parseApt(apt.stdout));
    sources.push({ id: "apt", status: "ok", online: false });
    for (const stamp of ["/var/lib/apt/periodic/update-success-stamp", "/var/cache/apt/pkgcache.bin"]) {
      try { cacheAgeDays = Math.floor((now - files.mtime(stamp)) / 86400_000); break; } catch { /* next */ }
    }
  } else {
    const dnf = run("dnf", ["-q", "--cacheonly", "check-update"]);
    if (dnf) { pending.push(...parseDnf(dnf.stdout)); sources.push({ id: "dnf", status: dnf.code === 0 || dnf.code === 100 ? "ok" : "error", online: false }); }
  }
  return { release, checks, pending, sources, cacheAgeDays };
}

function macPosture(run, _files, online) {
  const version = clean(run("sw_vers", ["-productVersion"])?.stdout ?? "", 30) || "unknown";
  const release = { id: "macos", version, codename: null };
  const checks = [];
  const out = (cmd, args) => run(cmd, args)?.stdout ?? null;
  const vault = out("fdesetup", ["status"]);
  checks.push(vault === null ? check("HOST-DISK", "FileVault could not be checked", "unknown", "medium", "", "")
    : /FileVault is On/i.test(vault) ? check("HOST-DISK", "FileVault disk encryption is on", "pass", "high", "", "")
      : check("HOST-DISK", "FileVault disk encryption is off", "fail", "high", clean(vault, 80), "Turn on FileVault in System Settings → Privacy & Security → FileVault and store the recovery key safely."));
  const fw = out("/usr/libexec/ApplicationFirewall/socketfilterfw", ["--getglobalstate"]);
  checks.push(fw === null ? check("HOST-FIREWALL", "Firewall could not be checked", "unknown", "medium", "", "")
    : /enabled/i.test(fw) ? check("HOST-FIREWALL", "macOS firewall is on", "pass", "medium", "", "")
      : check("HOST-FIREWALL", "macOS firewall is off", "fail", "medium", clean(fw, 80), "Turn it on in System Settings → Network → Firewall."));
  const gk = out("spctl", ["--status"]);
  if (gk !== null) checks.push(/enabled/i.test(gk) ? check("HOST-GATEKEEPER", "Gatekeeper is on", "pass", "high", "", "")
    : check("HOST-GATEKEEPER", "Gatekeeper is off: unsigned apps run without a warning", "fail", "high", clean(gk, 80), "Run sudo spctl --global-enable (or --master-enable on older macOS) and allow apps from the App Store and identified developers."));
  const sip = out("csrutil", ["status"]);
  if (sip !== null) checks.push(/enabled/i.test(sip) ? check("HOST-SIP", "System Integrity Protection is on", "pass", "high", "", "")
    : check("HOST-SIP", "System Integrity Protection is off", "fail", "high", clean(sip, 80), "Re-enable SIP from Recovery: csrutil enable, then restart."));
  const auto = out("defaults", ["read", "/Library/Preferences/com.apple.SoftwareUpdate", "AutomaticallyInstallMacOSUpdates"]);
  checks.push(auto !== null && auto.trim() === "1" ? check("HOST-AUTOUPDATE", "Automatic macOS updates are on", "pass", "medium", "", "")
    : check("HOST-AUTOUPDATE", "Automatic macOS updates are not confirmed on", auto === null ? "unknown" : "fail", "medium", auto === null ? "Setting not present." : "AutomaticallyInstallMacOSUpdates is 0.", "Turn on System Settings → General → Software Update → Automatic updates, including security responses."));
  const pending = [];
  const sources = [];
  const brew = run("brew", ["outdated", "--json=v2"], { env: { HOMEBREW_NO_AUTO_UPDATE: "1", HOMEBREW_NO_ANALYTICS: "1" } });
  if (brew) { try { pending.push(...parseBrew(brew.stdout)); sources.push({ id: "brew", status: "ok", online: false }); } catch { sources.push({ id: "brew", status: "error", online: false }); } }
  if (online) {
    const su = run("softwareupdate", ["--list"]);
    if (su) {
      for (const match of su.stdout.matchAll(/^\s*\*\s*Label:\s*(.+)$/gm)) pending.push({ name: clean(match[1], 120), installed: null, available: null, security: /security|Background Security/i.test(match[1]), source: "softwareupdate" });
      sources.push({ id: "softwareupdate", status: "ok", online: true });
    }
  } else sources.push({ id: "softwareupdate", status: "skipped_offline", online: true });
  return { release, checks, pending, sources, cacheAgeDays: null };
}

function windowsPosture(run, _files, online, now = Date.now()) {
  const result = run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", WINDOWS_POSTURE]);
  let data = {};
  try { data = JSON.parse(result?.stdout || "{}") ?? {}; } catch { data = {}; }
  const release = { id: "windows", version: clean(`${data.os?.display ?? ""} (build ${data.os?.build ?? "?"}.${data.os?.ubr ?? "?"})`, 60), codename: null };
  const checks = [];
  if (data.defender) {
    checks.push(data.defender.realtime ? check("HOST-AV", "Microsoft Defender real-time protection is on", "pass", "high", "", "")
      : check("HOST-AV", "Real-time antivirus protection is off", "fail", "high", "Defender reports real-time protection disabled.", "Turn it on in Windows Security → Virus & threat protection, unless another maintained antivirus is active."));
    if (Number(data.defender.signatureAgeDays) > 7) checks.push(check("HOST-AV-SIGNATURES", "Antivirus signatures are out of date", "fail", "medium", `Signatures are ${Number(data.defender.signatureAgeDays)} day(s) old.`, "Open Windows Security → Virus & threat protection → Protection updates → Check for updates."));
  } else checks.push(check("HOST-AV", "Antivirus status could not be read", "unknown", "high", "Get-MpComputerStatus returned nothing (third-party antivirus or restricted session).", ""));
  if (Array.isArray(data.firewall) && data.firewall.length) {
    const off = data.firewall.filter((p) => !p.enabled).map((p) => clean(p.profile, 20));
    checks.push(off.length ? check("HOST-FIREWALL", `Windows Firewall is off for: ${off.join(", ")}`, "fail", "high", `${off.length} profile(s) disabled.`, "Turn the firewall on for every profile in Windows Security → Firewall & network protection.")
      : check("HOST-FIREWALL", "Windows Firewall is on for every profile", "pass", "high", "", ""));
  } else checks.push(check("HOST-FIREWALL", "Firewall status could not be read", "unknown", "high", "", ""));
  if (data.bitlocker === undefined || data.bitlocker === null || data.bitlocker === "") checks.push(check("HOST-DISK", "Disk encryption could not be read (needs administrator)", "unknown", "medium", "", "Run the check from an administrator PowerShell, or check Settings → Privacy & security → Device encryption."));
  else checks.push(/On|1/.test(String(data.bitlocker)) ? check("HOST-DISK", "BitLocker protects the system drive", "pass", "medium", "", "")
    : check("HOST-DISK", "The system drive is not encrypted", "fail", "medium", `BitLocker protection status: ${clean(String(data.bitlocker), 20)}.`, "Turn on BitLocker or Device encryption and back up the recovery key to your account or a safe place."));
  if (data.uac === 0) checks.push(check("HOST-UAC", "User Account Control is disabled", "fail", "high", "EnableLUA = 0.", "Re-enable UAC (Control Panel → User Accounts → Change User Account Control settings) and restart."));
  else if (data.uac === 1) checks.push(check("HOST-UAC", "User Account Control is on", "pass", "high", "", ""));
  if (data.smb1 === true) checks.push(check("HOST-SMB1", "The obsolete SMBv1 file-sharing protocol is enabled", "fail", "high", "EnableSMB1Protocol = True.", "Disable it: Set-SmbServerConfiguration -EnableSMB1Protocol $false (administrator PowerShell). WannaCry spread through SMBv1."));
  if (data.rdpDenied === 0) checks.push(check("HOST-RDP", "Remote Desktop is enabled", "fail", "medium", "fDenyTSConnections = 0.", "Turn it off if you do not use it. If you do, allow it only through a VPN, with Network Level Authentication and strong passwords."));
  checks.push(data.rebootPending ? check("HOST-REBOOT", "A restart is needed to finish installing updates", "fail", "medium", "Windows reports a pending reboot.", "Restart the computer so the installed updates take effect.")
    : check("HOST-REBOOT", "No pending restart reported", "pass", "medium", "", ""));
  if (data.autoUpdateDisabled) checks.push(check("HOST-AUTOUPDATE", "Automatic Windows Update is disabled by policy", "fail", "high", "NoAutoUpdate = 1.", "Remove the policy (gpedit: Configure Automatic Updates → Not configured) unless updates are managed centrally."));
  if (data.lastHotfix) {
    const age = Math.floor((now - Date.parse(`${data.lastHotfix}T00:00:00Z`)) / 86400_000);
    checks.push(age > 45 ? check("HOST-PATCH-AGE", "No Windows update installed for over 45 days", "fail", "high", `Last update installed ${clean(data.lastHotfix, 10)} (${age} days ago).`, "Open Settings → Windows Update → Check for updates and install everything offered.")
      : check("HOST-PATCH-AGE", "Windows updates were installed recently", "pass", "high", `Last update installed ${clean(data.lastHotfix, 10)}.`, ""));
  }
  const pending = [];
  const sources = [];
  if (online) {
    const wu = run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", WINDOWS_UPDATE_QUERY]);
    // A failed or silent query is not evidence that nothing is pending: it stays unavailable or an error.
    if (!wu) sources.push({ id: "windows-update", status: "unavailable", online: true });
    else if (wu.code !== 0 || !wu.stdout.trim()) sources.push({ id: "windows-update", status: "error", online: true });
    else try {
      const list = JSON.parse(wu.stdout);
      for (const item of (Array.isArray(list) ? list : [list]).filter(Boolean)) pending.push({ name: clean(item.title, 160), installed: null, available: item.kb ? `KB${clean(item.kb, 40)}` : null, security: Boolean(item.security) || /Critical|Important/i.test(item.severity ?? ""), severity: clean(item.severity, 20) || null, source: "windows-update" });
      sources.push({ id: "windows-update", status: "ok", online: true });
    } catch { sources.push({ id: "windows-update", status: "error", online: true }); }
    const winget = run("winget", ["upgrade", "--include-unknown", "--disable-interactivity"]);
    // winget exits non-zero when nothing is installed via it or on errors; trust only its table or its explicit "no updates" line.
    const wingetOk = winget && (winget.code === 0 || /-{10,}/.test(winget.stdout) || /No installed package found|No applicable upgrade/i.test(winget.stdout));
    if (wingetOk) { pending.push(...parseWinget(winget.stdout)); sources.push({ id: "winget", status: "ok", online: true }); }
    else if (winget) sources.push({ id: "winget", status: "error", online: true });
    else sources.push({ id: "winget", status: "not_installed", online: true });
  } else sources.push({ id: "windows-update", status: "skipped_offline", online: true }, { id: "winget", status: "skipped_offline", online: true });
  return { release, checks, pending, sources, cacheAgeDays: null, windows: data.os };
}

/** Update commands for the operator to run after a backup. The agent never runs them. */
export function updateCommands(platform, release, pending = []) {
  if (platform === "win32") {
    const ids = pending.filter((p) => p.source === "winget" && p.id).slice(0, 40).map((p) => `winget upgrade --id ${p.id} --exact`);
    return [
      { title: "Windows Update (system and security patches)", code: "start ms-settings:windowsupdate", note: "Click “Check for updates”, install everything, then restart." },
      { title: "All applications installed through winget", code: "winget upgrade --all --include-unknown" },
      ...(ids.length ? [{ title: "Only the applications listed in this report", code: ids.join("\n") }] : []),
      { title: "Microsoft Store apps", code: "start ms-windows-store://downloadsandupdates" },
    ];
  }
  if (platform === "darwin") return [
    { title: "macOS system updates", code: "softwareupdate --list\nsudo softwareupdate --install --all --restart", note: "Or System Settings → General → Software Update." },
    { title: "Homebrew packages", code: "brew update && brew upgrade && brew cleanup" },
    { title: "App Store apps", code: "open macappstore://showUpdatesPage" },
  ];
  const id = release?.id ?? "linux";
  if (["ubuntu", "debian", "linuxmint", "pop"].includes(id)) return [
    { title: "All packages", code: "sudo apt update && sudo apt full-upgrade", note: "Read the list before confirming; restart if a kernel or libc update is installed." },
    { title: "Automatic security updates", code: "sudo apt install unattended-upgrades\nsudo dpkg-reconfigure -plow unattended-upgrades" },
    { title: "Snap and Flatpak apps", code: "sudo snap refresh\nflatpak update" },
  ];
  if (["fedora", "rhel", "rocky", "almalinux", "centos"].includes(id)) return [
    { title: "All packages", code: "sudo dnf upgrade --refresh" },
    { title: "Security updates only", code: "sudo dnf upgrade --security" },
    { title: "Automatic updates", code: "sudo dnf install dnf-automatic\nsudo systemctl enable --now dnf-automatic.timer" },
  ];
  return [{ title: "Use your distribution's package manager", code: "# for example: sudo zypper update  |  sudo pacman -Syu" }];
}

export function scorePosture(findings) {
  const score = Math.max(0, 100 - findings.reduce((n, f) => n + (POSTURE_PENALTY[f.severity] ?? 0), 0));
  let grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 50 ? "D" : "F";
  if (findings.some((f) => f.severity === "critical") && "ABC".includes(grade)) grade = "D";
  return { score, grade };
}

export function collectPosture({ consent, online = false, platform = process.platform, run = defaultRun, files = defaultFs, now = Date.now() } = {}) {
  if (consent !== true) deny("EXPLICIT_APPROVAL_REQUIRED");
  const collectors = { linux: linuxPosture, darwin: macPosture, win32: windowsPosture };
  if (!Object.hasOwn(collectors, platform)) deny("UNSUPPORTED_PLATFORM");
  const result = platform === "linux" ? linuxPosture(run, files, now) : collectors[platform](run, files, online === true, now);
  const support = osSupport({ platform, os: result.release, windows: result.windows }, now);
  const checks = [...result.checks];
  if (support.status === "unsupported") checks.unshift(check("HOST-OS-EOL", `${support.name} no longer receives security updates`, "fail", "high", support.note, platform === "win32" ? "Upgrade to a supported Windows 11 version (Settings → Windows Update) or enrol in Extended Security Updates." : "Upgrade to a supported release of the operating system."));
  else if (support.status === "supported") checks.unshift(check("HOST-OS-EOL", `${support.name} is supported`, "pass", "high", support.note, ""));
  const pending = result.pending.slice(0, MAX_PENDING).sort((a, b) => Number(b.security) - Number(a.security) || a.name.localeCompare(b.name));
  const security = pending.filter((p) => p.security).length;
  if (pending.length) checks.push(check("HOST-PENDING", `${pending.length} update(s) waiting to be installed${security ? `, ${security} marked as security` : ""}`, "fail", security ? "high" : "medium", `Sources: ${result.sources.filter((s) => s.status === "ok").map((s) => s.id).join(", ")}.`, "Back up, then install them with the commands in this report or your system's update tool. Restart if asked."));
  else if (result.sources.some((s) => s.status === "ok")) checks.push(check("HOST-PENDING", "No pending updates reported by the checked sources", "pass", "medium", `Sources: ${result.sources.filter((s) => s.status === "ok").map((s) => s.id).join(", ")}.`, ""));
  if (result.cacheAgeDays !== null && result.cacheAgeDays > 7) checks.push(check("HOST-CACHE", "The package list is old, so pending updates may be missing", "fail", "low", `Last package-list refresh ${result.cacheAgeDays} day(s) ago.`, "Run sudo apt update, then check again."));
  const findings = checks.filter((c) => c.state === "fail");
  const order = { P0: 0, P1: 1, P2: 2, P3: 3 };
  findings.sort((a, b) => order[a.priority] - order[b.priority] || a.id.localeCompare(b.id));
  return {
    format: "cda.posture.v1",
    observedAt: new Date(now).toISOString(),
    host: { platform, os: result.release, arch: process.arch },
    support,
    score: scorePosture(findings),
    checks,
    findings,
    counts: Object.fromEntries(["P0", "P1", "P2", "P3"].map((p) => [p, findings.filter((f) => f.priority === p).length])),
    pending: { total: pending.length, security: security, items: pending, sources: result.sources, cacheAgeDays: result.cacheAgeDays },
    updateCommands: updateCommands(platform, result.release, pending),
    policy: { localMachineOnly: true, readOnlyQueries: true, installation: false, changes: false, hostnameRecorded: false, vendorUpdateServiceContacted: online === true && platform !== "linux" },
    limitations: [
      "A snapshot of settings the operating system reports. Group policy, MDM or third-party security software can change what is enforced.",
      "Pending updates come from the local package cache unless the online check was allowed; an empty list is not proof that the machine is fully patched.",
      "The agent prepares update commands; you run them after a backup. Nothing was installed or changed.",
    ],
  };
}

export function renderPosture(report) {
  const icon = { pass: "✅", fail: "❌", unknown: "❔" };
  return `# Cyber Defense Agent — computer security posture

Observed ${report.observedAt}. System ${markdown(report.host.os.id)} ${markdown(report.host.os.version)} (${report.host.platform}/${report.host.arch}). Hostname and user names are not recorded.

**Posture score: ${report.score.score}/100 (grade ${report.score.grade})**

Operating system support: ${markdown(report.support.name)} — ${report.support.status}. ${markdown(report.support.note)}

## Checks

| | Check | Evidence |
|---|---|---|
${report.checks.map((c) => `| ${icon[c.state]} | ${markdown(c.title)} | ${markdown(c.evidence || "—")} |`).join("\n")}

## What to fix

${report.findings.length ? report.findings.map((f) => `### ${f.priority} · ${f.id} — ${markdown(f.title)}\n\n- Evidence: ${markdown(f.evidence || "—")}\n- Fix: ${markdown(f.fix)}`).join("\n\n") : "Nothing failed in the checked settings."}

## Pending updates (${report.pending.total}${report.pending.security ? `, ${report.pending.security} security` : ""})

${report.pending.total ? `| Package | Installed | Available | Security | Source |\n|---|---|---|---|---|\n${report.pending.items.slice(0, 300).map((p) => `| ${markdown(p.name)} | ${markdown(p.installed ?? "—")} | ${markdown(p.available ?? "—")} | ${p.security ? "yes" : "—"} | ${p.source} |`).join("\n")}` : "No pending updates were reported by the checked sources."}

Sources: ${report.pending.sources.map((s) => `${s.id} (${s.status})`).join(", ") || "none"}.

## Update commands (run them yourself, after a backup)

${report.updateCommands.map((c) => `### ${c.title}\n\n\`\`\`\n${c.code}\n\`\`\`${c.note ? `\n\n${c.note}` : ""}`).join("\n\n")}

## Limits

${report.limitations.map((s) => `- ${s}`).join("\n")}
`;
}
