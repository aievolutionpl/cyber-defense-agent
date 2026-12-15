import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startMiniUi } from "../tools/ui.mjs";
import { StateStore } from "../tools/scope.mjs";
import { repairPlan } from "../tools/repair-plan.mjs";

// Always use a new workspace. Screenshots may be collected as CI artifacts.
export async function checkRepairPlan(browser) {
  const rootDir = mkdtempSync(join(tmpdir(),"cda-ui-plan-"));
  const page = await browser.newPage({ reducedMotion:"reduce", viewport:{width:1440,height:950} });
  const errors = [];
  let ui;
  try {
    for (const dir of ["tools","examples/demo-repo"]) cpSync(dir,join(rootDir,dir),{ recursive:true });
    const output = execFileSync(process.execPath,["tools/demo.mjs","--lang","pl"],{cwd:rootDir,encoding:"utf8"});
    assert.match(output,/Confirmed fix: confirmed_fixed/);
    assert.match(output,/Incomplete report: insufficient_data/);
    assert.match(output,/Out of scope: INVALID_PATH/);
    const store = new StateStore(rootDir);
    assert.equal(store.read("reports","demo-before").findings[0].priority,"P1");
    store.write("reports","demo-queue",{
      format:"cda.expert.v1", demo:true, createdAt:new Date().toISOString(),
      findings:Array.from({length:8},(_,i) => ({
        title:"Sample "+i+" <b>text</b>", priority:i < 6 ? "P1" : "P2", area:"code",
      })),
    });
    ui = await startMiniUi({ rootDir, port:0, openBrowser:false });
    await page.context().grantPermissions(["clipboard-read","clipboard-write"],{ origin:new URL(ui.url).origin });
    page.on("pageerror",error => errors.push(error.message));
    await page.route("**/*",route => {
      const r = route.request();
      if (r.url().startsWith(ui.url) && (r.method()==="GET" || /command-center\/(plan|detail)$/.test(r.url()))) return route.continue();
      errors.push("unexpected request");
      return route.abort();
    });
    for (const lang of ["pl","en"]) {
      await page.goto(ui.url+"command-center?lang="+lang+"#plan");
      await page.locator("#planEmpty button").waitFor();
      assert.equal(await page.locator("#planBoard").isVisible(),false);
      await page.locator("#includeDemo").press("Space");
      await page.locator("#planSource").selectOption("demo-before");
      await page.locator("#planTitle").filter({hasText:/Lodash/i}).waitFor();
      assert.match(await page.locator("#planSteps").innerText(),lang==="pl" ? /Zaktualizuj lodash/ : /Update lodash/);
      await page.locator("#planDetails").press("Enter");
      await page.locator("#openPlan").press("Enter");
      await page.locator("#planBoard").waitFor();
      assert.equal(await page.locator("#planSource").inputValue(),"demo-before");
      for (const stage of ["working","ready"]) {
        await page.locator("#planActions [data-stage="+stage+"]").press("Enter");
        await page.locator("#planItems [data-stage="+stage+"]").waitFor();
      }
      await page.locator("#refresh").click();
      await page.waitForFunction(() => !document.querySelector("#refresh").disabled);
      await page.locator("#planItems [data-stage=ready]").waitFor();
      await page.locator("#planCopy").press("Enter");
      await page.waitForFunction(() => /Skopiowano|copied/.test(document.querySelector("#planStatus").textContent));
      const list = await page.evaluate(() => navigator.clipboard.readText());
      assert.match(list,/DEMO/);
      assert.match(list,/#01 · P1/);
      assert.doesNotMatch(list,/Lodash|demo-before|package.json|GHSA/i);
      await page.locator("#planStages [data-stage=todo]").click();
      assert.equal(await page.locator("#planFocus").isVisible(),false);
      await page.locator("#planStages [data-stage=ready]").click();
      for (const width of [320,390,768,1440]) {
        await page.setViewportSize({width,height:950});
        await page.evaluate(() => document.fonts.ready);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),lang+" plan overflow "+width);
        if (width===1440 || width===390) {
          await page.evaluate(() => scrollTo(0,0));
          await page.screenshot({path:"output/site-review/"+lang+"-repair-plan-"+width+".png",fullPage:true});
        }
      }
      await page.locator("#planDiscuss").press("Enter");
      assert.equal(await page.locator("#agentSource").inputValue(),"demo-before");
      assert.equal(await page.locator("#agentTask").inputValue(),"retest");
      assert.equal(await page.locator("#share").isChecked(),false);
      assert.equal(await page.locator("#packet").isVisible(),false);
      await page.locator("nav [data-view=plan]").click();
      await page.locator("#planSource").selectOption("demo-queue");
      await page.locator("#planPages button").last().click();
      assert.equal(await page.locator("#planItems button").count(),2);
      assert.equal(await page.locator("#planTitle").innerText(),"Sample 6 <b>text</b>");
      assert.equal(await page.locator("#planTitle b").count(),0);
      await page.locator("#planPriority").selectOption("P1");
      assert.equal(await page.locator("#planItems button").count(),6);
      const read = {action:"read",name:"demo-queue",includeDemo:true};
      const { revision, tasks } = repairPlan(rootDir,read);
      const stage = tasks[0].stage==="todo" ? "working" : "todo";
      repairPlan(rootDir,{...read,action:"update",index:0,stage,revision});
      await page.locator("#planActions [data-stage=ready]").click();
      await page.locator("#planStatus").filter({hasText:/zmienił|changed/}).waitFor();
      assert.equal(repairPlan(rootDir,read).tasks[0].stage,stage);
      assert.equal(await page.locator("#planBoard").isVisible(),false);
      await page.locator("#includeDemo").click();
      await page.locator("#planEmpty button").waitFor();
      assert.equal(await page.locator("#planTitle").textContent(),"");
    }
    assert.deepEqual(errors,[]);
    console.log("PASS: synthetic Polish demo, local PL/EN plan, filters, persistence, keyboard, clipboard, AI handoff and demo isolation.");
  } finally {
    await page.close();
    if (ui) await new Promise(resolve => ui.server.close(resolve));
    rmSync(rootDir,{ recursive:true, force:true });
  }
}
