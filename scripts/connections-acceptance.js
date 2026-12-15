// Run on a disposable loopback UI. All model, login and save operations are fixtures.
async page => {
  const base = new URL("/",page.url()).href;
  const errors = [], tests = [], saves = [], lists = [];
  let passed = 0, config;
  const assert = (condition,label) => { if (!condition) throw new Error(label); passed++; };
  const by = id => page.locator("#"+id);
  const pick = id => page.locator('#providers [data-provider="'+id+'"]').click();
  page.on("pageerror",error => errors.push(error.message));
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.context().grantPermissions(["clipboard-write","clipboard-read"], {origin:new URL(base).origin});
  await page.route("**/*", async route => {
    const req = route.request(), url = new URL(req.url());
    if (!req.url().startsWith(base)) { errors.push("external request"); return route.abort(); }
    if (url.pathname === "/api/setup/providers") {
      const json = await (await route.fetch()).json();
      json.config = config;
      for (const p of json.providers) {
        if (p.kind === "cli") p.installed = p.id === "codex";
        if (p.variable) {
          p.ready = p.id === "gemini";
          p.keySource = p.ready ? "env" : null;
        }
      }
      return route.fulfill({json});
    }
    if (req.method() !== "POST") return route.continue();
    const body = req.postDataJSON();
    switch (url.pathname) {
      case "/api/codex/check":
        assert(body.consent === true,"consented CLI check");
        return route.fulfill({json:{authenticated:true}});
      case "/api/setup/models":
        lists.push(body);
        return route.fulfill({json:{models:["demo-1","demo-2"]}});
      case "/api/setup/test":
        tests.push(body);
        return body.model === "bad" ? route.fulfill({status:400,json:{error:"PROVIDER_AUTH_FAILED"}})
          : route.fulfill({json:{ok:true,ms:42}});
      case "/api/setup/save":
        saves.push(body);
        config = {provider:body.provider,models:{...config.models,[body.provider]:body.model}};
        return route.fulfill({json:{config}});
      default:
        errors.push("unexpected POST "+url.pathname);
        return route.abort();
    }
  });
  const fits = async label => {
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:950});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), label+" overflow "+width);
    }
  };
  for (const lang of ["pl","en"]) {
    const n = tests.length, k = saves.length;
    config = {provider:"codex",models:{codex:"demo-cli"}};
    await page.goto(base+"setup?lang="+lang+"#ai");
    await by("copyLogin").waitFor();
    assert(await page.locator("#providers button").count() === 8,"all connections");
    assert(await by("model").inputValue() === "demo-cli","model restored");
    assert(await by("test").isDisabled(),"no automatic test");
    await by("copyLogin").press("Enter");
    await page.waitForFunction(async () => (await navigator.clipboard.readText()) === "codex login");
    await by("loginCheck").click();
    await page.waitForSelector('#loginStatus[data-tone="info"]');
    assert(tests.length === n,"login did not prompt");
    await fits("CLI");
    await pick("claude-code");
    assert(await by("testConsent").isDisabled(),"missing CLI");
    await pick("openai");
    assert(await by("discover").isDisabled(),"missing key");
    const key = "disposable-fixture-key";
    await by("key").fill(key);
    assert(await by("save").isDisabled(),"storage is opt-in");
    await by("discover").click();
    await by("modelList").selectOption("demo-2");
    assert(lists.at(-1).listConsent && tests.length === n,"catalog independent of test");
    await by("testConsent").check();
    await by("model").fill("demo-1");
    assert(await by("test").isDisabled(),"edit invalidates approval");
    await fits("API");
    await by("testConsent").check();
    await by("test").press("Enter");
    await page.waitForSelector('#result[data-tone="ok"]');
    assert(tests.length === n+1 && tests.at(-1).testConsent && tests.at(-1).key === key,"temporary test");
    assert(!(await by("key").inputValue()) && saves.length === k,"temporary key cleared");
    assert(!(await by("testConsent").isChecked()),"approval consumed");
    await pick("gemini");
    await by("key").fill(key);
    assert(await by("storeLine").isHidden() && await by("save").isDisabled(),"environment takes priority");
    await by("key").fill("");
    await by("model").fill("bad");
    await by("testConsent").check();
    await by("test").click();
    await page.waitForSelector('#result[data-tone="warn"]');
    assert((await by("result").innerText()).includes(lang === "pl" ? "klucz" : "API key"),"useful error");
    await by("model").fill("demo-2");
    await by("testConsent").check();
    await by("test").click();
    await page.waitForSelector('#result[data-tone="ok"]');
    await by("save").click();
    await page.waitForSelector('#saveStatus[data-tone="ok"]');
    assert(!saves.at(-1).key && saves.at(-1).model === "demo-2","selected model only");
    await by("toAgent").click();
    await page.waitForSelector('#agentList [data-id="gemini"][aria-pressed="true"]');
    assert((await page.locator('#agentList [data-id="gemini"] .connection-state').innerText()).includes("42 ms"),"test follows saved model");
    await by("configure").click();
    await page.waitForSelector('#providers [data-provider="gemini"][aria-pressed="true"]');
    assert(await by("model").inputValue() === "demo-2","per-agent configuration");
    await pick("local-openai");
    await by("port").fill("80");
    assert(await by("discover").isDisabled(),"invalid port");
    await fits("local");
    await by("dashboard").click();
    await fits("overview");
    await page.locator('#navigation [data-label="projects"]').click();
    await by("view-projects").waitFor();
    await fits("projects");
    await page.setViewportSize({width:320,height:900});
    await by("menu").press("Enter");
    assert(await by("setupLink").isVisible(),"shared mobile menu");
    await by("setupLink").press("Enter");
    await by("config").waitFor();
    assert(await page.locator("#setup").isVisible(),"projects to connections");
  }
  assert(!errors.length, errors.join(", "));
  return {passed,errors};
}
