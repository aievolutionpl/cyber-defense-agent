// Use with a disposable local UI seeded only by npm run demo. No provider or KEV calls.
async (page) => {
  const base = new URL("/",page.url()).href;
  const errors = [], sent = [];
  let passed = 0;
  const assert = (condition,name) => { if (!condition) throw new Error(name); passed++; };
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", r => {
    if (!r.url().startsWith(base)) errors.push("external resource requested");
    if (r.method() === "POST" && !/command-center\/(preview|ask|detail)$/.test(r.url())) errors.push("unexpected POST");
  });
  await page.route("**/api/command-center/ask", route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({json:{model:"test",text:"<b>Example</b>"}});
  });
  await page.context().grantPermissions(["clipboard-write","clipboard-read"], { origin:new URL(base).origin });
  const byId = id => page.locator("#"+id);
  const fits = async label => {
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:950});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),label+" overflow "+width);
      assert(await byId("includeDemo").evaluate(e => e.getBoundingClientRect().right <= e.nextElementSibling.getBoundingClientRect().left),label+" toggle "+width);
    }
  };
  for (const lang of ["pl","en"]) {
    const pl = lang === "pl";
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.goto(base+"command-center?lang="+lang);
    await page.locator(".metric.files").waitFor();
    assert(await page.locator("html").getAttribute("lang")===lang,"language");
    assert(await page.locator(".metric.files strong").innerText()==="0","demo excluded");
    assert(await byId("pause").getAttribute("title")===(pl?"Wznów animację":"Play animation"),"motion preference");
    await fits("empty");
    await page.setViewportSize({width:320,height:900});
    await byId("menu").press("Enter");
    assert(await byId("navigation").isVisible(),"mobile menu");
    await page.keyboard.press("Escape");
    assert(!await byId("navigation").isVisible(),"mobile menu closes");
    await byId("includeDemo").press("Space");
    await page.locator("#recentList .report-row").first().waitFor();
    assert(await page.locator(".metric.files strong").innerText()==="6","demo included");
    await fits("dashboard");
    const ring = page.locator(".ring svg");
    await ring.scrollIntoViewIfNeeded();
    const rect = await ring.boundingBox();
    await page.mouse.click(rect.x+rect.width*110/120, rect.y+rect.height/2);
    assert(await byId("assetFilter").inputValue()==="P1","chart segment filter");
    await page.locator("nav [data-view=overview]").click();
    await page.locator(".legend .P1").press("Enter");
    assert(await byId("assetFilter").inputValue()==="P1","priority filter");
    await byId("assetSearch").fill("demo-before");
    assert(await page.locator("#snapshotList .report-row").count()===1,"source search");
    await fits("reports");
    await page.locator("#snapshotList .report-name").press("Enter");
    await byId("discuss").waitFor();
    assert(await byId("detailBody").getByText(/Lodash/i).count() > 0,"finding title");
    await page.keyboard.press("Escape");
    assert(!await byId("detail").isVisible(),"escape report");
    await byId("assetFilter").selectOption("all");
    await byId("assetSearch").fill("demo-retest");
    await page.locator("#snapshotList .report-name").click();
    await byId("discuss").waitFor();
    assert(await page.locator("#detail .entry .flag").first().innerText()==="1","recorded retest");
    await byId("discuss").press("Enter");
    assert(await byId("agentSource").inputValue()==="demo-retest","selected source carried over");
    assert(await page.locator("#agentList .agent").count()===8,"provider choices");
    await byId("agentSource").selectOption("demo-before");
    await byId("preview").click();
    await byId("packet").waitFor();
    assert(await byId("send").isDisabled(),"consent starts off");
    await byId("copy").press("Enter");
    await page.waitForFunction(() => /Skopiowano|copied/.test(document.getElementById("agentStatus").textContent));
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert(clip.includes("CDA-DEP-001") && !/demo-before|Lodash|package.json/i.test(clip),"bounded clipboard");
    await byId("share").check();
    await byId("agentTask").selectOption("repair");
    assert(!await byId("packet").isVisible() && !await byId("share").isChecked(),"task change invalidates preview");
    await byId("preview").click();
    await byId("share").check();
    await page.locator('#agentList [data-id="ollama"]').click();
    assert(!await byId("packet").isVisible() && !await byId("share").isChecked(),"provider change invalidates preview");
    await byId("preview").click();
    await byId("packet").waitFor();
    await fits("agent preview");
    await byId("share").check();
    assert(sent.length===(pl?0:1),"no implicit send");
    await byId("send").click();
    await byId("response").waitFor();
    assert(await byId("answer").innerText()==="<b>Example</b>" && !await byId("answer").locator("b").count(),"model text inert");
    assert(await byId("send").isDisabled() && !await byId("share").isChecked(),"consent reset");
    assert(sent.at(-1).name==="demo-before" && sent.at(-1).provider==="ollama" && sent.at(-1).digest.length===64,"bound send");
    for (const view of ["radar","patches","overview"]) {
      await page.locator("nav [data-view="+view+"]").press("Enter");
      await fits(view);
    }
    await page.locator("header .primary").click();
    await fits("review chooser");
    assert(await byId("monitorStart").isDisabled(),"monitor off");
    await page.locator("nav [data-view=overview]").click();
    await page.locator("#shortlist [data-id=ollama]").click();
    await byId("configure").click();
    await page.locator('#providers [data-provider=ollama][aria-pressed=true]').waitFor();
    assert(await byId("localBox").isVisible(),"setup opens selected provider");
    await page.locator('#providers [data-provider=local-openai]').click();
    assert(await byId("save").isDisabled() && await byId("model").evaluate(el => el.required),"model required");
    await byId("model").fill("offline-test");
    assert(await byId("save").isEnabled(),"custom local ID entered");
    await fitsSetup(page,assert);
    await byId("dashboard").click();
    await byId("world").waitFor();
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.waitForFunction(() => /Wstrzymaj|Pause/.test(document.getElementById("pause").title));
    const globe = () => byId("world").evaluate(c => c.toDataURL());
    const first = await globe();
    await page.waitForTimeout(270);
    assert(first!==await globe(),"animated scene");
    await byId("pause").click();
    await page.waitForTimeout(180);
    const still = await globe();
    await page.waitForTimeout(160);
    assert(still===await globe(),"pause");
    await byId("world").press("ArrowLeft");
    await page.waitForTimeout(160);
    assert(still!==await globe(),"keyboard rotation");
    await byId("reset").click();
    await page.locator(".pin.code").press("Enter");
    await byId("wf-files").waitFor();
    assert(await byId("wf-project").getAttribute("aria-pressed")==="true","mission opens without starting");
    await page.evaluate(() => sessionStorage.setItem("cda-advice-source","demo-before"));
    await page.goto(base+"command-center?lang="+lang+"#agents");
    await page.waitForFunction(() => document.getElementById("agentSource").value==="demo-before");
    assert(!await page.evaluate(() => sessionStorage.getItem("cda-advice-source")),"handoff consumed");
    assert(await byId("includeDemo").isChecked() && !await byId("share").isChecked(),"handoff isolated");
    await page.locator('#agentList [data-id="local-openai"]').click();
    await byId("preview").click();
    await byId("packet").waitFor();
    assert(!await byId("send").isVisible() && !await byId("share").isVisible(),"no model configured");
  }
  async function fitsSetup(page,assert) {
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900});
      assert(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth+1),"setup "+width);
    }
  }
  assert(errors.length===0, errors.join("\n"));
  return {passed, errors};
}
