import test from 'node:test';
import assert from 'node:assert/strict';
import { demo } from '../tools/fleet-demo.mjs';

const now = Date.parse('2026-03-15T10:15:34Z');

test('synthetic fleet has 29 distinct assets and 30 UTC days of attributable evidence', () => {
  const { demo: synthetic, assets, records } = demo(now);
  assert.equal(synthetic, true);
  const ids = new Set(assets.map(asset => asset.id));
  assert.equal(ids.size, 29);
  assert.deepEqual(['desktop','laptop','server','website','project','backup','agent']
    .map(category => assets.filter(a => a.category === category).length), [9,6,3,2,4,2,3]);
  assert.equal(new Set(records.map(r => r.at.slice(0, 10))).size, 30);
  assert.equal(new Set(records.map(r => r.ref)).size, records.length);
  assert.ok(records.every(r => ids.has(r.asset) && r.ref.startsWith('demo/') && Date.parse(r.at) <= now));
});

test('relaunch always resets edits, without reading operator data', () => {
  const first = demo(now);
  first.assets[0].name = 'Operator private name';
  first.records[0].notes = 'Private notes';
  assert.doesNotMatch(JSON.stringify(demo(now)), /Operator private name|Private notes/);
  assert.throws(() => demo({ assets: first.assets }), TypeError);
});

test('fixture shows patch progress, a reviewed incident and a gap in backup history', () => {
  const { records } = demo(now);
  const overdue = age => records.filter(r => r.source === 'updates' && r.status === 'fail'
    && Date.parse(r.at) === now - age * 86400000).length;
  assert.ok(overdue(29) > overdue(0) && overdue(0) > 0);
  assert.ok(records.some(r => r.source === 'wazuh' && r.status === 'resolved'));
  const last = records.find(r => r.asset === 'demo-backup-2');
  assert.equal(last.status, 'failed');
  assert.equal(last.snapshot, null);
  assert.equal(now - Date.parse(last.at), 11 * 86400000);
});
