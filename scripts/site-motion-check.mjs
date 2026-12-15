const { chromium } = await import(process.env.CDA_PLAYWRIGHT_MODULE || 'playwright');
import { checkRepairPlan } from './repair-plan-check.mjs';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const base = (process.env.CDA_SITE_URL || 'http://127.0.0.1:3107').replace(/\/$/, '');
const browser = await chromium.launch();
await mkdir('output/site-review', { recursive: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  for (const locale of ['en', 'pl']) {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`${base}/${locale === 'en' ? 'en/' : ''}`);
      assert.equal(await page.locator('html').getAttribute('lang'), locale, 'requested document language');
      await page.waitForFunction(() => document.documentElement.dataset.motion === 'running');
      assert(await page.locator('#hero-title').evaluate(title => getComputedStyle(title).opacity === '1'), 'hero stays visible during motion');
      assert.equal(await page.locator('.motion-dock').count(), 0, 'floating dock removed');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${locale} ${width} no overflow`);
      const missing = await page.locator('a[href^="#"]').evaluateAll(links => links.map(a => a.getAttribute('href')).filter(href => href.length > 1 && !document.getElementById(href.slice(1))));
      assert.deepEqual(missing, [], 'all section links resolve');
      const priorities = page.locator('.sheet-priorities button');
      for (let i = 0; i < 4; i++) {
        await priorities.nth(i).focus();
        await page.keyboard.press('Enter');
        assert.equal(await priorities.nth(i).getAttribute('aria-pressed'), 'true');
        assert.match(await page.locator('.sheet-finding small').innerText(), new RegExp('^P' + i));
        assert.ok(await page.locator('.sheet-finding h3').innerText());
      }
      const stages = page.locator('.sheet-stages button');
      const finding = page.locator('.sheet-finding p');
      const description = await finding.innerText();
      await stages.nth(1).press('Enter');
      const repair = await finding.innerText();
      assert.notEqual(description,repair,'in progress shows a suggested repair');
      await stages.last().press('Enter');
      assert.notEqual(repair,await finding.innerText(),'ready shows a verification step');
      assert.equal(await stages.last().getAttribute('aria-pressed'), 'true');
      assert.match(await page.locator('.sheet-plan [role=status]').innerText(), /1 (of|z) 4/);
      await priorities.first().press('Enter');
      assert.equal(await stages.first().getAttribute('aria-pressed'), 'true', 'stage is per example');
      await priorities.last().press('Enter');
      assert.equal(await stages.last().getAttribute('aria-pressed'), 'true', 'revisit task');
      await page.locator('.sheet-plan-head button').press('Enter');
      assert.match(await page.locator('.sheet-plan [role=status]').innerText(), /0 (of|z) 4/);
      assert.equal(await page.locator('.sheet-ring strong').evaluate(el => el.firstChild.textContent), '10', 'stages preserve the open count');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'plan fits');
      if (width===1440 || width===390) {
        await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
        await page.screenshot({path:`output/site-review/${locale}-report-${width}.png`});
      }
      if (width < 950) {
        const menu = page.locator('.menu-button');
        await menu.click();
        await page.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        assert.ok(await menu.evaluate(el => el === document.activeElement));
        await menu.click();
        await page.locator('#mobile-menu a[href="#faq"]').click();
        assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        await page.waitForFunction(() => document.activeElement === document.querySelector('#faq h2'));
        await page.waitForFunction(() => location.hash === '#faq');
        const otherLanguage = page.locator('.locale-switch a:not([aria-current])');
        assert.equal(await otherLanguage.evaluate(link => link.hash), '#faq');
      }
      if (width === 1440) {
        const sample = page.locator('.hero-ctas a[href$=".pdf"]');
        assert.equal(await sample.count(), 1, 'exactly one sample PDF CTA');
        const pdf = await page.request.get(await sample.evaluate(link => link.href));
        assert.equal(pdf.status(), 200, 'sample PDF available');
        assert.match(pdf.headers()['content-type'], /application\/pdf/);
        assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-');
        const views = page.locator('.preview-switch button');
        await views.last().focus();
        await page.keyboard.press('Enter');
        await page.locator('.sample-viewer .hero-signal').waitFor();
        await views.first().focus();
        await page.keyboard.press('Enter');
        await page.locator('.report-sheet').waitFor();
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin });
        for (const mission of ['agents', 'computer']) {
          await page.locator(`#mission-${mission}`).focus();
          await page.keyboard.press('Enter');
          assert.equal(await page.locator(`#mission-${mission}`).getAttribute('aria-pressed'), 'true', 'mission keyboard selection');
          for (const host of ['codex', 'claude']) {
            await page.locator('#mission-host').selectOption(host);
            await page.waitForFunction(prefix => document.querySelector('.mission-prompt code')?.textContent.startsWith(prefix), host === 'codex' ? '$cyber-defense ' : '/cyber-defense ');
            await page.locator('#mission-detail .copy-button').click();
            await page.waitForFunction(() => ['Copied', 'Skopiowano'].includes(document.querySelector('#mission-detail [role="status"]')?.textContent));
            const brief = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
            assert.equal(brief, await page.locator('.mission-prompt code').innerText(), 'complete selected brief copied');
            assert(brief.startsWith(host === 'codex' ? '$cyber-defense ' : '/cyber-defense '), 'correct host invocation');
            assert(!/--yes|--authorized|--share-package-names/.test(brief), 'brief does not execute consent flags');
          }
        }
      }
      await page.locator('#scan').scrollIntoViewIfNeeded();
      await page.waitForTimeout(1800);
      const first = await page.locator('.theater').getAttribute('data-stage');
      await page.waitForTimeout(1600);
      assert.notEqual(await page.locator('.theater').getAttribute('data-stage'), first, 'automatic stage cycle');
      await page.locator('.theater-playback button').click();
      const held = await page.locator('.theater').getAttribute('data-stage');
      await page.waitForTimeout(1600);
      assert.equal(await page.locator('.theater').getAttribute('data-stage'), held, 'local pause');
      assert(await page.locator('.trow').evaluateAll(rows => rows.every(row => getComputedStyle(row).opacity === '1')), 'pause leaves evidence text readable');
      await page.screenshot({ path: `output/site-review/${locale}-${width}.png` });
      await page.mouse.move(0, 0);
      await page.locator('.host-workflows').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('.host-workflows').dataset.inView === 'true');
      await page.waitForTimeout(200);
      assert.equal(await page.locator('.host-track').evaluate(el => getComputedStyle(el).animationPlayState), 'running', 'host slides active');
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${base}/`);
  await page.waitForFunction(() => document.documentElement.dataset.motion === 'running');
  // Restored agent-build-scroll contract: the [data-agent-target] block inside a section is drafted,
  // assembled by three cursors and left as "assembled" with its real content fully visible.
  const target = '#missions [data-agent-target]';
  await page.locator('#missions').scrollIntoViewIfNeeded();
  await page.waitForFunction(sel => ['drafting', 'assembling'].includes(document.querySelector(sel).dataset.buildStage), target);
  assert.equal(await page.locator('.agent-build-overlay').getAttribute('data-active'), 'true', 'overlay active during construction');
  assert.equal(await page.locator('.build-cursor:not([hidden])').count(), 3, 'three cursors on desktop');
  const cursorStart = await page.locator('.build-cursor').nth(1).evaluate(el => el.style.transform);
  await page.waitForTimeout(250);
  const cursorEnd = await page.locator('.build-cursor').nth(1).evaluate(el => el.style.transform);
  assert.notEqual(cursorStart, cursorEnd, 'cursor moves during section assembly');
  await page.screenshot({ path: 'output/site-review/desktop-construction.png' });
  await page.waitForFunction(sel => document.querySelector(sel).dataset.buildStage === 'assembled', target);
  await page.waitForFunction(sel => [...document.querySelector(sel).children].every(el => el.getAnimations().length === 0 && getComputedStyle(el).opacity === '1'), target);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#scan').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('html').getAttribute('data-motion'), 'paused');
  assert.equal(await page.locator('[data-build-pending]').count(), 0, 'reduced motion reveals all content');
  await page.locator('.theater-steps button').nth(1).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.theater').getAttribute('data-stage'), 'detect', 'keyboard stage selection');
  for (const route of ['/', '/en/']) {
    await page.goto(base+route);
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'paused');
    assert(await page.locator('.sheet-plan-head button').isDisabled(), 'demo resets on navigation');
    const screenshot = page.locator('.dashboard-shot img');
    await screenshot.scrollIntoViewIfNeeded();
    await screenshot.evaluate(img => img.decode());
    assert((await screenshot.getAttribute('src')).includes(route==='/' ? 'repair-plan-pl.' : 'repair-plan-en.'));
    const panel = page.locator('#install-panel-ui');
    await panel.locator('.copy-button').click();
    const commands = await page.evaluate(() => navigator.clipboard.readText());
    assert(commands.includes('tools/cda.mjs ui --lang '+(route==='/' ? 'pl' : 'en')));
    assert((await panel.locator('a').last().getAttribute('href')).endsWith(route==='/' ? 'README.md#szybki-start' : 'README.en.md#quick-start'));
    await page.locator('footer a[href$="policies/"]').click();
    assert.equal(await page.locator('.policy-sections section').count(),8);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:950});
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),'policy fits '+width);
    }
    await page.getByRole('link',{ name:route==='/'?'Wróć do prezentacji':'Back to the presentation',exact:true }).click();
    await page.waitForURL(base+route);
  }
  await checkRepairPlan(browser);
  assert.deepEqual(errors, [], 'no browser runtime errors');
  console.log('PASS: EN/PL, 320/390/768/1440, mission clipboard, anchors, autoplay, pause, host slides, reduced motion, keyboard and console.');
} finally { await browser.close(); }
