import test from 'node:test';
import assert from 'node:assert/strict';
import {demo} from '../tools/fleet-demo.mjs';

// Minimal DOM contract for interaction tests. Layout is covered separately.
class Element {
  constructor(tag) { this.tag=tag; this.children=[]; this.value=''; }
  append(child) { this.children.push(child); }
  setAttribute(name,value) { this[name]=value; }
  replaceChildren() { this.children=[]; }
  get childElementCount() { return this.children.length; }
  focus() { this.focused=true; }
  all(tag) { return [...(this.tag===tag?[this]:[]),...this.children.flatMap(c=>c.all(tag))]; }
}
for(const lang of ['pl','en']) test('offline controls, filters, reset and pending reads '+lang,async t=>{
  const root=new Element('article');
  globalThis.document={documentElement:{lang},getElementById:id=>id==='fleet'?root:null,createElement:tag=>new Element(tag)};
  t.after(()=>{delete globalThis.document});
  await import('../tools/workspace-panel/fleet.js?'+lang);
  const [open,example,clear]=root.all('button');
  assert.equal(open.textContent,lang==='pl'?'Otwórz JSON':'Open JSON');
  example.onclick();
  assert.equal(root.all('details').length,29);
  const [file,search]=root.all('input');
  search.value='demo-backup-2'; search.oninput();
  assert.equal(root.all('details').length,1);
  search.value='';
  const [filter]=root.all('select');
  filter.value='fail'; filter.onchange();
  assert.ok(root.all('details').length>0 && root.all('details').length<29);
  const json=JSON.stringify({...demo(),format:'cda.fleet.v1',filtered:false});
  file.files=[{size:json.length,text:async()=>json}];
  await file.onchange();
  assert.equal(root.all('details').length,29);
  const pending=file.onchange();
  clear.onclick();
  await pending;
  assert.equal(root.all('details').length,0);
  assert.ok(open.focused);
  file.files=[{size:5*1024*1024,text:async()=>json}];
  await file.onchange();
  assert.equal(root.all('details').length,0);
  assert.match(root.all('p').find(p=>p.role==='status').textContent,/4 MiB/);
});
