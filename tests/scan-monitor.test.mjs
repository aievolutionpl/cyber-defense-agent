import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../tools/workspace-panel/panel.js', import.meta.url), 'utf8');
const start = source.indexOf('  function reviewAdvice(');
const end = source.indexOf('  function renderActiveRun()', start);
assert.ok(start > 0 && end > start);

function monitor(status, offline = false, lang = 'en') {
  const context = {
    state: { offline },
    t: (pl, en) => lang === 'pl' ? pl : en,
    node: (tag, text, className) => ({
      tag, text, className, children: [],
      append(...items) { this.children.push(...items); },
      setAttribute(key, value) { this[key] = value; }
    }),
    stepName: step => step.id,
    statusName: value => value
  };
  vm.runInNewContext(source.slice(start, end), context);
  const run = { status, steps: [
    { status: 'completed' },
    { id: 'inventory', status: 'running', startedAt: '2026-01-01T00:00:00Z' },
    { status: 'pending' }
  ] };
  return { context, run, panel: context.scanMonitor(run) };
}

test('only finished steps count and the clock uses the current step start', () => {
  const { context, run, panel } = monitor('running');
  const [title, meter, meta] = panel.children[1].children;
  assert.match(panel.className, /is-live/);
  assert.equal(title.text, 'inventory');
  assert.equal(meter.value, 1);
  assert.equal(meter.max, 3);
  assert.equal(meta.children[1].role, 'timer');
  const time = Date.parse(run.steps[1].startedAt);
  const snapshot = now => context.scanSnapshot(run, false, now);
  assert.equal(context.scanClock(snapshot(time + 65000).seconds), '01:05');
  assert.equal(snapshot(time - 1000).seconds, 0);
  run.steps[1].startedAt = 'unknown';
  assert.equal(snapshot(time).seconds, null);
  assert.equal(context.scanSnapshot({}, false, time).total, 0);
});

for (const status of ['awaiting_approval', 'cancelled', 'completed', 'failed', 'running']) {
  test('no sweep or timer for stale step during ' + (status === 'running' ? 'disconnect' : status), () => {
    const offline = status === 'running';
    const { panel } = monitor(status, offline, 'pl');
    assert.doesNotMatch(panel.className, /is-live/);
    const [title, meter, meta] = panel.children[1].children;
    assert.equal(title.text, offline ? 'Ostatni znany stan' : status);
    assert.equal(meter['aria-label'], 'Ukończone kroki');
    assert.equal(meta.children.length, 1);
  });
}

test('prioritise P0, keep missing evidence distinct from zero', () => {
  const { context } = monitor('completed');
  const counts = { P0: 2, P1: 4, P2: 0, P3: 3 };
  const tips = context.reviewAdvice({ verdict: 'incomplete', counts });
  assert.match(tips[0], /Incomplete coverage/);
  assert.match(tips[1], /P0 \(2\)/);
  assert.match(context.reviewAdvice({ counts: {} })[0], /incomplete/);
  assert.equal(context.reviewAdvice({ counts: { P0: 0, P1: 0, P2: 0, P3: 0 } }).length, 0);
});
