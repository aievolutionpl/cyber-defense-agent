"""Build a platform-specific portable archive from tracked files and the CI Node distribution."""
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import zipfile

root = Path(__file__).resolve().parent.parent
os.chdir(root)
node = Path(subprocess.check_output(["node", "-p", "process.execPath"], text=True).strip())
platform = subprocess.check_output(["node", "-p", "process.platform+'-'+process.arch"], text=True).strip()
version = json.loads((root / "package.json").read_text())["version"]
license_path = next((p for p in [node.parent / "LICENSE", node.parent.parent / "LICENSE"] if p.is_file()), None)
if not license_path:
    raise RuntimeError("Node distribution licence missing; refusing to bundle runtime")
out = root / "dist" / "portable"
out.mkdir(parents=True, exist_ok=True)
name = f"Cyber-Defense-Agent-{version}-{platform}"
with tempfile.TemporaryDirectory() as temp:
    folder = Path(temp) / name
    folder.mkdir()
    tracked = ["tools", "skills", "examples", "docs", ".agents", ".claude", ".hermes", ".gitignore", "AGENTS.md", "README.md", "README.en.md", "LICENSE", "THIRD_PARTY_NOTICES.md", "SECURITY.md", "PRIVACY.md", "package.json", "Start-Cyber-Defense.cmd", "Start-Cyber-Defense.command"]
    archive = subprocess.check_output(["git", "archive", "--format=tar", "HEAD", *tracked])
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:") as tf:
        tf.extractall(folder, filter="data")
    runtime = folder / "runtime"
    runtime.mkdir()
    exe = runtime / ("node.exe" if platform.startswith("win32-") else "node")
    shutil.copy2(node, exe)
    shutil.copy2(license_path, runtime / "NODE-LICENSE.txt")
    exe.chmod(0o755)
    (folder / "Start-Cyber-Defense.command").chmod(0o755)
    subprocess.run([str(exe), "tools/cda.mjs", "--help"], cwd=folder, check=True, stdout=subprocess.DEVNULL)
    # Exercise synthetic demo inside a disposable package copy, then remove its reports.
    subprocess.run([str(exe), "tools/demo.mjs"], cwd=folder, check=True, stdout=subprocess.DEVNULL)
    shutil.rmtree(folder / ".cda", ignore_errors=True)
    if platform.startswith("win32-"):
        dest = out / (name + ".zip")
        with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as z:
            for file in sorted(folder.rglob("*")):
                if file.is_file():
                    z.write(file, file.relative_to(folder.parent))
    else:
        dest = out / (name + ".tar.gz")
        with tarfile.open(dest, "w:gz") as tf:
            tf.add(folder, arcname=name)
    digest = hashlib.sha256(dest.read_bytes()).hexdigest()
    dest.with_suffix(dest.suffix + ".sha256").write_text(f"{digest}  {dest.name}\n")
    print(dest)
