import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startMiniUi } from "../tools/ui.mjs";

test("Command Center requires its local session token for evidence data", async () => {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "cda-center-ui-"));
  let ui;
  try {
    ui = await startMiniUi({ port: 0, lang: "en", rootDir, openBrowser: false });
    const page = await fetch(new URL("command-center?lang=en", ui.url));
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /name="cda-token"/);
    assert.ok(html.includes(ui.token));
    assert.match(html, /command-center\.js/);
    const api = new URL("api/command-center", ui.url);
    const denied = await fetch(api);
    assert.notEqual(denied.status, 200);
    await denied.text();
    const accepted = await fetch(api, { headers: { "x-cda-token": ui.token } });
    assert.equal(accepted.status, 200);
    const data = await accepted.json();
    assert.equal(data.includeDemo, false);
    assert.ok(Array.isArray(data.snapshots));
    const demo = await fetch(new URL("api/command-center?demo=1", ui.url), { headers: { "x-cda-token": ui.token } });
    assert.equal(demo.status, 200);
    assert.equal((await demo.json()).includeDemo, true);
  } finally {
    if (ui?.server) await new Promise(resolve => ui.server.close(resolve));
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});
