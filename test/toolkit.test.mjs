import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as core from '../src/core.js';
import { FORMS, form, texts } from '../src/forms.js';
import { sieve, HOLE, C } from '../src/sieve.js';
import { answer } from '../src/mcp.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const data = json('data/controls.json'); const ui = json('data/ui.json');
const all = core.units(data);
const words = (l) => Object.fromEntries(Object.keys(ui).map((k) => [k, ui[k][l]]));
const cli = (...a) => spawnSync(process.execPath, [join(root, 'bin/cli.mjs'), ...a], { encoding: 'utf8' });
const AR = /[\u0600-\u06FF]/;
const numbers = (s) => (s.replace(/\{\w+\}/g, '').match(/\d+/g) || []).sort();
const none = { cloud: false, ot: false, social: false, dev: false };
const make = (e = {}) => { const a = core.emptyAssessment(); Object.assign(a.entity, e); return a; };

test('the controls follow the numbering of the document', () => {
  assert.deepEqual(data.domains.map((d) => [d.id, d.subs.map((s) => s.units.length)]), [['1', [3, 3, 5, 4, 5]], ['2', [4, 2]], ['3', [5, 7, 5, 2, 3, 3]], ['4', [4, 9]], ['5', [3, 4]], ['6', [6]], ['7', [4]]]);
  assert.equal(all.length, 81); assert.equal(data.domains.flatMap((d) => d.subs).filter((s) => s.ar).length, 17);
  for (const d of data.domains) d.subs.forEach((s, i) => { assert.equal(s.id, s.ar ? `${d.id}.${i + 1}` : d.id); s.units.forEach((u, j) => assert.equal(u.id, `${s.id}.${j + 1}`)); });
  let page = 6; for (const u of all) { assert.ok(u.page >= page && u.page <= 34, u.id); page = u.page; }
  assert.deepEqual(all.filter((u) => u.should).map((u) => u.id), ['1.3.4', '1.3.5', '1.4.4', '2.2.1', '2.2.2', '3.2.6']);
});

test('an entity leaves out what it does not have', () => {
  assert.equal(core.binding(data, {}).length, 81); assert.equal(core.binding(data, none).length, 67);
  const n = (k) => all.filter((u) => u.when === k).map((u) => u.id);
  assert.deepEqual([n('cloud'), n('social'), n('dev'), n('ot').length], [['5.2.1', '5.2.2', '5.2.3', '5.2.4'], ['3.6.1', '3.6.2', '3.6.3'], ['3.1.4'], 6]);
});

test('every text has both languages, the same numbers, and clean Arabic', () => {
  const pairs = [];
  const add = (w, ar, en, sentence) => pairs.push([w, ar, en, sentence]);
  for (const d of data.domains) { add(d.id, d.ar, d.en); add(`${d.id} short`, d.short_ar, d.short_en); add(`${d.id} goal`, d.goal_ar, d.goal_en, true); for (const s of d.subs) { if (s.ar) add(s.id, s.ar, s.en); add(`${s.id} goal`, s.goal_ar, s.goal_en, true); } }
  for (const u of all) { add(u.id, u.ar, u.en, true); add(`${u.id} proof`, u.proof_ar, u.proof_en, true); (u.items || []).forEach((i, k) => add(`${u.id} item ${k + 1}`, i.ar, i.en, true)); }
  for (const [k, v] of Object.entries(ui)) add(k, v.ar, v.en);
  const flat = (x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(flat) : x && typeof x === 'object' ? Object.values(x).flatMap(flat) : []);
  for (const k of FORMS) { const ar = flat(texts[k].ar); const en = flat(texts[k].en); assert.equal(ar.length, en.length, k); ar.forEach((x, i) => { if (x || en[i]) add(`form ${k} ${i}`, x, en[i]); }); }
  for (const [w, x, en, sentence] of pairs) {
    assert.ok(x && en, w);
    assert.ok(!AR.test(en), `${w}: Arabic inside the English`);
    assert.ok(!/[\u064B-\u0652]/.test(x), `${w}: diacritics`);
    assert.ok(!/[;؛]|\s،|،(?!\s)/.test(x), `${w}: punctuation`);
    const dots = (x.replace(/(\d)\.(?=\d)/g, '$1').match(/\./g) || []).length;
    assert.ok(dots <= 1 && (!dots || x.trim().endsWith('.')), `${w}: a period closes the sentence only`);
    if (sentence) assert.ok(x.endsWith('.') && en.endsWith('.'), `${w}: closing period`);
    assert.deepEqual(numbers(x), numbers(en), `${w}: numbers differ`);
  }
});

test('scoring counts unanswered as not met', () => {
  const a = make({ ot: false });
  assert.equal(core.evaluate(data, a).percent, 0);
  a.units = { '1.1.1': { status: 'done' }, '1.1.2': { status: 'partial' }, '1.1.3': { status: 'na' }, '6.1': { status: 'done' } };
  const m = core.evaluate(data, a);
  assert.deepEqual([m.total, m.base, m.percent], [75, 74, 2], 'a control left out adds nothing');
  assert.deepEqual([core.evaluate(data, a, '1').total, core.evaluate(data, a, '1').percent], [20, 7.8]);
  assert.equal(core.evaluate(data, a, '6').percent, null);
});

test('the calendar uses the interval of the document where it gives one', () => {
  assert.deepEqual(all.filter((u) => u.every).map((u) => [u.id, u.every]), [['3.3.1', 3], ['3.3.4', 12], ['7.2', 12], ['7.3', 12]]);
  assert.deepEqual(all.filter((u) => u.every === 0).map((u) => u.id), ['1.1.3', '1.3.4', '1.4.4', '1.5.5', '2.1.3', '2.2.2', '3.1.1', '3.1.4', '3.2.5']);
  assert.equal(core.addMonths('2026-11-30', 3), '2027-02-28'); assert.equal(core.addMonths('2026-12-31', 12), '2027-12-31'); assert.equal(core.addMonths('2028-02-29', 12), '2029-02-28');
  const a = make(); a.cycles = { '3.3.1': { last: '2026-10-20' }, '7.3': { last: '2025-11-01' }, '1.4.4': { last: '2026-12-31', months: 6 } };
  const at = Object.fromEntries(core.calendar(data, a, '2026-12-31').map((x) => [x.id, x]));
  assert.deepEqual([at['3.3.1'].due, at['3.3.1'].days, at['3.3.1'].state], ['2027-01-20', 20, 'soon']);
  assert.deepEqual([at['7.3'].due, at['7.3'].days, at['7.3'].state], ['2026-11-01', -60, 'late']);
  assert.deepEqual([at['1.4.4'].due, at['1.4.4'].state, at['1.1.3'].state, at['1.1.3'].months], ['2027-06-30', 'ok', 'none', 12]);
  assert.equal(core.calendar(data, make({ dev: false })).length, 12);
  assert.equal(core.today(new Date('2026-12-31T21:30:00Z')), '2027-01-01', 'the day is the day in Bahrain');
});

test('the calendar file', () => {
  const a = make(); a.cycles = { '3.3.1': { last: '2026-10-20' }, '7.3': { last: '2026-11-01' } };
  for (const l of ['ar', 'en']) {
    const f = core.ics(data, a, l, new Date('2026-12-31T08:00:00Z'));
    assert.equal(f.match(/BEGIN:VEVENT/g).length, 2); assert.ok(f.includes('DTSTART;VALUE=DATE:20270120')); assert.ok(f.includes('RRULE:FREQ=MONTHLY;INTERVAL=3'));
    assert.ok(f.split('\r\n').every((x) => Buffer.byteLength(x) <= 75)); assert.ok(!f.includes('undefined'));
  }
});

test('a medium or high incident goes to the Center and the regulator', () => {
  assert.deepEqual(['low', 'medium', 'high', undefined].map(core.mustTell), [false, true, true, false]);
});

test('a loaded file is cleaned', () => {
  const a = core.clean(data, { entity: { name: 'x', cloud: false, ot: 'no' }, units: { '9.9': { status: 'done' }, '1.1.1': { status: 'great', owner: 'IT' } }, cycles: { '1.1.1': { last: '2026-01-01' }, '7.3': { last: '2026-02-30', months: 3 }, '1.1.3': { last: '2026-02-28', months: 6 }, '1.3.4': { months: 7 } }, incident: { title: 't', level: 'huge', occurred: '<b>', other: 'x', told: { ncsc: true, boss: true } } });
  assert.deepEqual(a.entity, { name: 'x', cloud: false, ot: true, social: true, dev: true });
  assert.deepEqual(a.units, { '1.1.1': { owner: 'IT' } }); assert.deepEqual(a.cycles, { '1.1.3': { last: '2026-02-28', months: 6 } });
  assert.deepEqual(a.incident, { told: { ncsc: true }, title: 't' });
  assert.deepEqual(core.clean(data, null), core.emptyAssessment());
});

test('the spreadsheet does not run what a user typed', () => {
  const a = make(); a.units['1.1.1'] = { owner: '=HYPERLINK("x")' };
  for (const l of ['ar', 'en']) { const out = core.csv(data, a, l, words(l)); assert.ok(out.includes('"\'=HYPERLINK(""x"")"')); assert.equal(out.trim().split('\r\n').length, 82); assert.ok(!out.includes('undefined')); }
});

test('search finds Arabic without its spelling variants, and numbers', () => {
  assert.ok(core.search(data, 'اتلاف الاصول').includes('3.1.5')); assert.deepEqual(core.search(data, '3.4'), ['3.4.1', '3.4.2']); assert.deepEqual(core.search(data, '7.1'), ['7.1']);
  assert.ok(core.search(data, 'root accounts').includes('5.1.1')); assert.deepEqual(core.search(data, ' '), []);
});

test('the sieve has one hole for each control, apart from each other', () => {
  const groups = data.domains.map((d) => ({ id: d.id, units: d.subs.flatMap((s) => s.units.map((u) => u.id)) }));
  for (const flip of [false, true]) {
    const { holes, rims } = sieve(groups, flip);
    assert.deepEqual(holes.map((h) => h.id), all.map((u) => u.id)); assert.equal(rims.length, 7);
    holes.forEach((a, i) => { assert.ok(Math.hypot(a.x - C, a.y - C) < 226 - HOLE); for (const b of holes.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > HOLE * 2 + 2, `${a.id} touches ${b.id}`); });
  }
});

test('the Word files are readable zips and carry what was entered', () => {
  const dir = mkdtempSync(join(tmpdir(), 'forms-'));
  const a = make({ name: 'A & B <Co>\u0001' }); a.incident = { title: '<x>&', level: 'high', told: { ncsc: true } };
  const text = Buffer.from(form('incident', a, 'en')).toString('utf8');
  assert.ok(text.includes('&lt;x&gt;&amp;') && text.includes('High') && text.includes('>Yes<'));
  for (const l of ['ar', 'en']) for (const k of FORMS) writeFileSync(join(dir, `${k}-${l}.docx`), form(k, a, l, { now: 'x' }));
  const r = spawnSync('python3', ['-I', '-c', 'import sys,zipfile,glob\nfrom xml.dom.minidom import parseString\nn=0\nfor f in glob.glob(sys.argv[1]+"/*.docx"):\n z=zipfile.ZipFile(f); assert z.testzip() is None\n for i in z.namelist(): parseString(z.read(i))\n assert b"undefined" not in z.read("word/document.xml")\n n+=1\nprint(n)', dir], { encoding: 'utf8' });
  if (r.error) return;
  assert.equal(r.stdout.trim(), '10', r.stderr);
});

test('the command line', () => {
  assert.match(cli('scope').stdout, /^81 controls/); assert.match(cli('scope', '--no-cloud', '--no-ot', '--no-social', '--no-dev').stdout, /^67/); assert.match(cli('--ar', 'scope').stdout, /^81 ضابطا/);
  for (const bad of [['constructor'], ['form', 'poem'], ['show', '9'], ['show'], ['report'], ['due', '--out', 'x.ics']]) assert.equal(cli(...bad).status, 1, bad.join(' '));
  assert.match(cli('show', '3.3').stdout, /At least every 3 months/); assert.ok(!cli('show', '3.3').stdout.includes('3.2.1'));
  const dir = mkdtempSync(join(tmpdir(), 'cli-')); const f = join(dir, 'a.json');
  assert.equal(cli('init', f, '--name', 'Demo', '--no-ot').status, 0); assert.equal(cli('init', f).status, 1, 'never writes over an assessment');
  assert.match(cli('report', f).stdout, /^Demo\n0% of the controls met/);
  const j = JSON.parse(readFileSync(f, 'utf8')); j.cycles['7.3'] = { last: '2026-11-01' }; writeFileSync(f, JSON.stringify(j));
  assert.match(cli('due', f).stdout, /2027-11-01/); assert.equal(cli('due', f, '--out', join(dir, 'd.ics')).status, 0); assert.ok(readFileSync(join(dir, 'd.ics'), 'utf8').includes('20271101'));
  assert.equal(cli('form', 'supplier', f, '--out', join(dir, 'q.docx')).status, 0); assert.ok(readFileSync(join(dir, 'q.docx')).includes('Demo'));
});

test('the MCP server', () => {
  const call = (name, args) => answer(data, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
  const read = (r) => JSON.parse(r.result.content[0].text);
  assert.equal(answer(data, { jsonrpc: '2.0', id: 1, method: 'tools/list' }).result.tools.length, 5);
  assert.equal(read(call('bhbc_scope', {})).controls, 81); assert.equal(read(call('bhbc_scope', none)).controls, 67);
  assert.equal(read(call('bhbc_control', { id: '4.2' })).length, 9); assert.equal(read(call('bhbc_control', { id: '3.3.1' }))[0].repeats, 'at least every 3 months');
  assert.ok(read(call('bhbc_search', { query: 'DMARC' })).length); assert.equal(read(call('bhbc_due', { assessment: make() })).length, 13);
  assert.ok(call('bhbc_control', { id: '8' }).result.isError); assert.ok(call('bhbc_report', { assessment: {} }).result.isError); assert.ok(call('toString', {}).error);
  assert.equal(read(call('bhbc_report', { assessment: make() })).open.length, 81);
  assert.equal(answer(data, { jsonrpc: '2.0', method: 'notifications/initialized' }), null);
});

test('the site is built from the current data and keeps its policy', () => {
  assert.equal(spawnSync(process.execPath, [join(root, 'scripts/build.mjs'), '--check']).status, 0);
  for (const p of ['docs/index.html', 'docs/about/index.html', 'docs/about/en/index.html']) {
    const h = readFileSync(join(root, p), 'utf8');
    assert.match(h, /default-src 'none'/); assert.ok(!/\sstyle=|\son\w+=|<script>/.test(h), p);
    for (const [, u] of h.matchAll(/(?:src|href|poster)="([^"#]+)"/g)) if (!/^https?:/.test(u)) { const f = join(root, p, '..', u); assert.ok(existsSync(u.endsWith('/') ? join(f, 'index.html') : f), `${p}: ${u}`); }
  }
});

test('plain text: no long dashes', () => {
  const walk = (d) => readdirSync(d).flatMap((n) => (['.git', 'node_modules'].includes(n) ? [] : statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
  for (const f of walk(root)) if (['.js', '.mjs', '.json', '.md', '.html', '.css', '.svg'].includes(extname(f))) assert.ok(!/[\u2012-\u2015\u2212]/.test(readFileSync(f, 'utf8')), relative(root, f));
});
