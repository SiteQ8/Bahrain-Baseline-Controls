#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as core from '../src/core.js';
import { FORMS, form, formName } from '../src/forms.js';
import { serveMcp } from '../src/mcp.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(readFileSync(join(root, 'data/controls.json'), 'utf8'));
const ui = JSON.parse(readFileSync(join(root, 'data/ui.json'), 'utf8'));
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(`--${n}`); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, v && !v.startsWith('--') ? 2 : 1); return v && !v.startsWith('--') ? v : true; };
const bare = (n) => { const i = args.indexOf(`--${n}`); if (i < 0) return false; args.splice(i, 1); return true; };
const lang = bare('ar') ? 'ar' : 'en';
// The page starts with everything ticked, so here each case is taken away.
const cases = Object.fromEntries(core.CASES.map((k) => [k, !bare(`no-${k}`)]));
const o = { out: flag('out'), name: flag('name') };
const [cmd = 'help', file] = args;
const t = (k, v = {}) => ui[k][lang].replace(/\{(\w+)\}/g, (_, x) => v[x]);
const die = (m) => { console.error(m); process.exit(1); };
const entity = { name: typeof o.name === 'string' ? o.name : '', ...cases };
const words = () => Object.fromEntries(Object.keys(ui).map((k) => [k, ui[k][lang]]));
const moment = (s) => (core.isTime(s) ? new Date(`${s}:00+03:00`).toLocaleString(lang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Bahrain' }) : '');
function load(f = file) {
  if (!f) die(`Give the assessment file: ${cmd} assessment.json`);
  let j; try { j = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { die(`${f}: ${e.message}`); }
  if (j.schema !== core.SCHEMA) die(t('badfile'));
  return core.clean(data, j);
}
function write(f, content) {
  if (existsSync(f)) die(`${f} is already there. Choose another name with --out.`);
  writeFileSync(f, content); console.log(`wrote ${f}`);
}
const scope = () => { console.log(`${core.binding(data, entity).length} ${t('count_l')}\n${t('fits_1')}`); for (const d of data.domains) { const n = core.binding(data, entity).filter((u) => u.dom.id === d.id).length; console.log(`  ${d.id}  ${d[lang]}: ${n || t('none_here')}`); } };
const print = (u) => { console.log(`${u.id.padEnd(7)}${u[lang]}`); for (const i of u.items || []) console.log(`         ${i[lang]}`); };

const commands = {
  help() {
    console.log(`Bahrain Baseline Cybersecurity Controls, NCSC-CP-D22-0001

  scope                                   how many controls to assess
  list                                    the controls
  show   3.3                              a domain, subdomain or control, with evidence
  init   assessment.json --name "..."
  report assessment.json                  the result and what falls short
  due    [assessment.json] [--out dates.ics]
                                          what repeats, and when it is next due
  form   assets [assessment.json]         a Word file: ${FORMS.join(', ')}
  serve                                   the tool on this computer
  mcp                                     the MCP server, over standard input and output

Take away what you do not have: --no-cloud, --no-ot (OT and IoT), --no-social (social media accounts),
--no-dev (software development). Add --ar for Arabic.
The page and the command line read the same assessment file.`);
  },
  scope,
  list() { core.binding(data, entity).forEach(print); },
  show() {
    const us = core.units(data).filter((u) => file && (u.id === file || u.id.startsWith(`${file}.`)));
    if (!us.length) die(`No control ${file || ''}. Give a domain such as 3, a subdomain such as 3.3 or a control such as 3.3.1.`);
    let head = '';
    for (const u of us) {
      const h = u.sub.ar ? `${u.sub.id} ${u.sub[lang]}` : `${u.dom.id} ${u.dom[lang]}`;
      if (h !== head) { console.log(`${h}\n${u.sub[`goal_${lang}`]}\n`); head = h; }
      print(u); console.log(`         ${t('page', { n: u.page })}${u.every === undefined ? '' : ` | ${t(`e_${u.every}`)}`} | ${t('proof', { x: u[`proof_${lang}`] })}\n`);
    }
  },
  init() { write(file || 'assessment.json', `${JSON.stringify(core.clean(data, { entity }), null, 1)}\n`); scope(); },
  report() {
    const a = load(); const m = core.evaluate(data, a);
    if (a.entity.name) console.log(a.entity.name);
    console.log(`${m.percent ?? 0}% ${t('met')}`);
    for (const k of ['done', 'partial', 'missing', 'na', 'open']) console.log(`  ${t(`st_${k}`)}: ${m.counts[k]}`);
    for (const u of core.binding(data, a.entity)) { const s = (a.units[u.id] || {}).status; if (s === 'missing' || s === 'partial') console.log(`  ${u.id}  ${t(`st_${s}`)}  ${u[lang]}`); }
  },
  due() {
    const a = file ? load() : core.clean(data, { entity });
    const list = core.calendar(data, a);
    if (typeof o.out === 'string') { if (!list.some((x) => x.due)) die('The file has no dates yet. Enter when each task was last done on the page first.'); return write(o.out, core.ics(data, a, lang)); }
    for (const x of list) console.log(`${x.id.padEnd(7)}${t(`m_${x.months}`)}${x.fixed ? '' : ` (${t('cal_free')})`} | ${!x.due ? t('due_none') : `${x.due}, ${x.days < 0 ? t('due_late', { n: -x.days }) : x.days ? t('due_in', { n: x.days }) : t('due_now')}`} | ${x.u[lang]}`);
  },
  form() {
    if (!FORMS.includes(file)) die(`Name the form: ${FORMS.join(', ')}`);
    const a = args[2] ? load(args[2]) : core.clean(data, { entity });
    write(typeof o.out === 'string' ? o.out : formName(file, lang), form(file, a, lang, { occurred: moment(a.incident.occurred), detected: moment(a.incident.detected) }));
  },
  serve() {
    const docs = join(root, 'docs'); const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.gif': 'image/gif' };
    const s = createServer((q, r) => {
      let p; try { p = normalize(join(docs, decodeURIComponent(q.url.split('?')[0]))); } catch { r.writeHead(400); return r.end(); }
      if (p !== docs && !p.startsWith(docs.endsWith(sep) ? docs : docs + sep)) { r.writeHead(404); return r.end(); }
      if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
      if (!existsSync(p)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': types[extname(p)] || 'text/plain' }); createReadStream(p).pipe(r);
    });
    s.on('error', (e) => die(e.message));
    s.listen(Number(process.env.PORT) || 8080, '127.0.0.1', () => console.log(`http://127.0.0.1:${s.address().port}/  (Ctrl+C stops it)`));
  },
  mcp: () => serveMcp(data),
};
if (!Object.hasOwn(commands, cmd)) die(`Unknown command: ${cmd}. Run it without a command to see the list.`);
await commands[cmd]();
