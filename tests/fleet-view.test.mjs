import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { render } from '../tools/fleet-view.mjs';

test('fleet HTML limits styles to its own digest and escapes local evidence', () => {
  const input = '</summary><script>alert(1)</script>';
  const html = render({
    demo:true, assets:[{id:'d',name:input,category:'server',notes:input}],
    scores:[{asset:'d',score:0,coverage:50,freshness:null,checks:[{name:'events',status:'fail'}]}],
    records:[{asset:'d',source:'wazuh',notes:input,ref:input,secret:'not-for-display'}]
  });
  assert.doesNotMatch(html, /<script|not-for-display|https?:/i);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /Dane syntetyczne/);
  assert.match(html, /href="#risk"/);
  assert.match(html, /<b>0%<\/b>/);
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.ok(html.includes("default-src 'none'; style-src 'sha256-"+createHash('sha256').update(css).digest('base64')+"'"));
});

test('fleet report keeps evidence grouped, newest first, and labels absence', () => {
  const records = ['2026-01-01','2026-01-02'].map(at=>({asset:'a',source:'restic',at,status:'completed'}));
  const html = render({assets:[{id:'a',category:'backup',name:'Archive'}],records,scores:[]},'en');
  assert.ok(html.includes('2026-01-02') && html.indexOf('2026-01-02') < html.indexOf('2026-01-01'));
  assert.equal(records[0].at, '2026-01-01');
  assert.match(html, /Unknown/);
  assert.doesNotMatch(html, /DEMO|<meter/);
  assert.match(render({assets:[],records:[],scores:[]},'en'), /Add an asset/);
});
