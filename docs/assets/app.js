import bundle from '../data/bundle.js';
import * as core from './core.js';
import { form, formName } from './forms.js';
import { BOX, C, HOLE, half, sieve } from './sieve.js';

const { data, ui } = bundle;
const KEY = 'bhb:v1';
const root = document.documentElement;
const $ = (s, from = document) => from.querySelector(s);
const $$ = (s, from = document) => [...from.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window: the page works, it just forgets */ } } };

const TABS = ['list', 'calendar', 'incident', 'forms', 'report', 'sources'];
const LINKS = { src_doc: 'https://www.ncsc.gov.bh/assets/images/baseline_cybersecurity_controls_v1_80828fdb7d.pdf', src_d36: 'https://www.ncsc.gov.bh/static_assets/documents/decision-36-2026.pdf', src_site: 'https://www.ncsc.gov.bh/' };

let a = core.emptyAssessment();
try { a = core.clean(data, JSON.parse(store.get(KEY))); } catch { /* a damaged save starts empty */ }
const want = new URLSearchParams(location.search).get('lang');
let lang = want === 'en' || want === 'ar' ? want : store.get('bhb:lang') === 'en' ? 'en' : 'ar';
let tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'list';
let show = 'must';
let query = '';
let at = '';          // the domain whose holes are lit
const opened = new Set();

const all = core.units(data);
const t = (k, v = {}) => ui[k][lang].replace(/\{(\w+)\}/g, (_, x) => v[x]);
// Control numbers read left to right, also inside an Arabic sentence.
const ids = (s) => esc(s).replace(/\d+(?:\.\d+)+/g, '<span class="num">$&</span>');
const num = (s) => `<span class="num">${esc(s)}</span>`;
const box = (id) => `c-${id.replace(/\./g, '-')}`;
const st = (id) => (a.units[id] || {}).status;
const on = (u) => core.applies(u, a.entity);
const closed = (u) => ['done', 'na'].includes(st(u.id));
const words = () => Object.fromEntries(Object.keys(ui).map((k) => [k, ui[k][lang]]));
const save = () => store.set(KEY, JSON.stringify(a));
const local = () => (lang === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB');
const day = (d) => d.toLocaleDateString(local(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bahrain' });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function flash(text) {
  const f = $('#flash'); f.textContent = text; f.classList.add('on');
  clearTimeout(flash.t); flash.t = setTimeout(() => f.classList.remove('on'), 2400);
}
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const l = Object.assign(document.createElement('a'), { href: url, download: name });
  l.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function chrome() {
  root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('title');
  for (const [id, k] of [['t-title', 'title'], ['t-edition', 'edition'], ['ask', 'ask_h'], ['lead', 'lead'], ['l-cases', 'cases'], ['skip', 'skip'], ['f-1', 'indep'], ['f-2', 'private'], ['f-code', 'code']]) $(`#${id}`).textContent = t(k);
  $('#lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  $('#lang').lang = lang === 'ar' ? 'en' : 'ar';
  $('#theme').setAttribute('aria-label', t('theme'));
  $('#cases').innerHTML = core.CASES.map((k) => `<label class="tick"><input type="checkbox" data-case="${k}" ${a.entity[k] ? 'checked' : ''}><span>${t(`q_${k}`)}</span></label>`).join('');
  $('#tabs').setAttribute('aria-label', t('tabs'));
  $('#tabs').innerHTML = TABS.map((k) => `<button type="button" role="tab" id="tab-${k}" data-tab="${k}" aria-controls="main" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}">${t(`t_${k}`)}</button>`).join('');
}

function answer() {
  $('#answer').innerHTML = `<p class="count"><b>${core.binding(data, a.entity).length}</b><span>${t('count_l')}</span></p><details class="fits"><summary>${t('fits')}</summary><p>${t('fits_1')}</p><p>${t('fits_2')}</p></details>`;
}

/* the sieve: every hole is a control */
let shape;
const state = (u) => (on(u) ? st(u.id) || 'must' : 'off');
function drawSieve() {
  shape = sieve(data.domains.map((d) => ({ id: d.id, units: d.subs.flatMap((s) => s.units.map((u) => u.id)) })), lang === 'ar');
  const p = $('#sieve'); p.setAttribute('viewBox', BOX);
  p.innerHTML = `<defs><radialGradient id="pearl" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="var(--pearl)"/><stop offset=".55" stop-color="var(--pearl)"/><stop offset="1" stop-color="var(--shade)"/></radialGradient></defs><circle class="plate" cx="${C}" cy="${C}" r="226"/>`
    + shape.rims.map((r) => `<path class="rim" d="${r.d}"/><text x="${r.x}" y="${r.y}">${r.id}</text>`).join('')
    + shape.holes.map((h) => `<g data-go="${h.id}"><circle class="h" cx="${h.x}" cy="${h.y}" r="${HOLE}"/><circle class="p p1" cx="${h.x}" cy="${h.y}" r="${HOLE - 0.5}" fill="url(#pearl)"/><path class="p p2" d="${half(h, HOLE - 0.5)}" fill="url(#pearl)"/></g>`).join('');
  paint();
}
function paint() {
  $$('#sieve g[data-go]').forEach((g, i) => { g.setAttribute('class', `${state(all[i])}${at === all[i].dom.id ? ' lit' : ''}`); });
  data.domains.forEach((d, i) => {
    const us = all.filter((u) => u.dom.id === d.id && on(u)); const lit = at === d.id ? ' lit' : '';
    $$('#sieve .rim')[i].setAttribute('class', `rim${us.length && us.every(closed) ? ' full' : ''}${lit}`); $$('#sieve text')[i].setAttribute('class', lit);
  });
  $('#sieve').classList.toggle('dim', Boolean(at));
}
function zones() {
  $('#zones').innerHTML = data.domains.map((d) => {
    const us = all.filter((u) => u.dom.id === d.id && on(u)); const left = us.filter((u) => !closed(u)).length;
    return `<li><button type="button" data-dom="${d.id}"><i data-w="${us.length ? ((us.length - left) / us.length) * 100 : 0}"></i><small>${d.id}</small><b>${d[`short_${lang}`]}</b><span>${!us.length ? t('none_here') : left ? t('left', { n: left, m: us.length }) : t('all_done')}</span></button></li>`;
  }).join('');
  widths($('#zones'));
}
const hint = (id) => {
  const u = all.find((x) => x.id === id);
  $('#hint').innerHTML = u ? `${num(u.id)} ${ids(u[lang].length > 150 ? `${u[lang].slice(0, 146).replace(/\s\S*$/, '')}...` : u[lang])}` : t('sieve_l');
};

/* the list */
function visible(s) {
  const hit = query ? new Set(core.search(data, query)) : null;
  return all.filter((u) => u.sub.id === s.id && (!hit || hit.has(u.id)) && (show === 'all' || (on(u) && (show === 'must' || !closed(u)))));
}
function control(u) {
  const v = a.units[u.id] || {}; const must = on(u);
  const field = (f, label, max) => `<label>${label}<input data-f="${f}" data-u="${u.id}" value="${esc(v[f])}" maxlength="${max}"></label>`;
  const small = [must ? '' : t('not'), t('page', { n: u.page }), u.every !== undefined ? t(`e_${u.every}`) : '', u.should ? t('should') : ''].filter(Boolean).join(lang === 'ar' ? '، ' : '. ');
  return `<div class="cl" id="${box(u.id)}" tabindex="-1">${num(u.id)}<div><p>${ids(u[lang])}</p>${u.items ? `<ul>${u.items.map((i) => `<li>${esc(i[lang])}</li>`).join('')}</ul>` : ''}</div>`
    + (must ? `<div class="set" role="group" aria-label="${u.id}">${core.STATUSES.map((x) => `<button type="button" data-set="${u.id}" data-v="${x}" aria-pressed="${v.status === x}">${t(`st_${x}`)}</button>`).join('')}</div>` : '')
    + `<details class="more" data-m="${u.id}" ${opened.has(u.id) ? 'open' : ''}><summary>${t('more')}${v.owner ? `${lang === 'ar' ? '،' : ','} ${esc(v.owner)}` : ''}</summary><p>${t('proof', { x: u[`proof_${lang}`] })}</p>${must ? `<div class="note">${field('owner', t('owner'), 200)}${field('evidence', t('ev_field'), 2000)}</div>` : ''}</details>`
    + `<small>${small}</small></div>`;
}
function rows() {
  $('#rows').innerHTML = data.domains.map((d) => {
    const parts = d.subs.map((s) => { const list = visible(s); return list.length ? `${s.ar ? `<h4 class="sub">${num(s.id)} ${s[lang]}</h4><p class="say">${s[`goal_${lang}`]}</p>` : ''}${list.map(control).join('')}` : ''; }).join('');
    return parts ? `<section class="art" id="a-${d.id}"><h3><span>${t('domain', { n: d.id })}</span> ${d[lang]}</h3><p class="say">${d[`goal_${lang}`]}</p>${parts}</section>` : '';
  }).join('') || `<p class="say">${t('nothing')}</p>`;
}
const bar = (m) => `<div class="bar" aria-hidden="true">${[['', m.counts.done], ['p', m.counts.partial], ['m', m.counts.missing], ['n', m.counts.na]].map(([k, n]) => `<i class="${k}" data-w="${(n / m.total) * 100}"></i>`).join('')}</div>`;
function side() {
  const to = $('#side'); if (!to) return;
  const m = core.evaluate(data, a);
  to.innerHTML = `<div><p class="big">${m.percent ?? 0}%</p><p>${t('met')}</p>${bar(m)}<dl>${['done', 'partial', 'missing', 'na', 'open'].map((x) => `<dt class="d-${x}">${t(`st_${x}`)}</dt><dd>${m.counts[x]}</dd>`).join('')}</dl></div><p>${t('counted')}</p>`;
  widths(to);
}
const widths = (from) => $$('[data-w]', from).forEach((i) => i.style.setProperty('width', `${i.dataset.w}%`));

/* what repeats */
const dayOf = (s) => new Date(`${s}T12:00:00+03:00`).toLocaleDateString(local(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bahrain' });
function dueCell(x) {
  if (!x.due) return `<div class="next-due">${t('due_none')}</div>`;
  const say = x.days < 0 ? t('due_late', { n: -x.days }) : x.days ? t('due_in', { n: x.days }) : t('due_now');
  return `<div class="next-due ${x.state}"><time datetime="${x.due}">${dayOf(x.due)}</time>${say}</div>`;
}
function cycle(x) {
  return `<li data-c="${x.id}">${num(x.id)}<p>${ids(x.u[lang])}</p><label>${t('last')}<input type="date" data-last="${x.id}" value="${x.last || ''}" max="${core.today()}"></label>${x.fixed ? `<div class="fix"><small>${t('every')}</small>${t(`m_${x.months}`)}</div>` : `<label>${t('every')}<select data-months="${x.id}">${core.MONTHS.map((n) => `<option value="${n}" ${n === x.months ? 'selected' : ''}>${t(`m_${n}`)}</option>`).join('')}</select></label>`}${dueCell(x)}</li>`;
}
function recycle(id) { save(); const x = core.calendar(data, a).find((c) => c.id === id); $(`[data-c="${id}"] .next-due`).outerHTML = dueCell(x); $('[data-do="ics"]').disabled = !core.calendar(data, a).some((c) => c.due); }

/* the incident */
function tell() {
  const b = a.incident; const yes = core.mustTell(b.level);
  $('#tell').className = `tell${yes ? ' yes' : ''}`;
  $('#tell').innerHTML = `<p>${ids(t(!b.level ? 'tell_none' : yes ? 'tell_yes' : 'tell_no'))}</p>${yes ? ['ncsc', 'sector'].map((k) => `<label class="tick"><input type="checkbox" data-told="${k}" ${b.told[k] ? 'checked' : ''}><span>${t(`told_${k}`)}</span></label>`).join('') : ''}`;
}

const VIEWS = {
  list() {
    $('#main').innerHTML = `<div class="work"><div><div class="find"><input type="search" id="q" value="${esc(query)}" placeholder="${t('search')}" aria-label="${t('search')}"><div class="pick" role="group" aria-label="${t('filter')}">${['must', 'open', 'all'].map((k) => `<button type="button" data-show="${k}" aria-pressed="${show === k}">${t(`f_${k}`)}</button>`).join('')}</div></div><div id="rows"></div></div><aside class="side" id="side"></aside></div>`;
    rows(); side();
  },
  calendar() {
    const list = core.calendar(data, a);
    $('#main').innerHTML = `<h2>${t('cal_t')}</h2><p class="say">${t('cal_p')}</p><h3 class="sub">${t('cal_fixed')}</h3><ul class="cy">${list.filter((x) => x.fixed).map(cycle).join('')}</ul><h3 class="sub">${t('cal_free')}</h3><p class="say">${t('cal_free_p')}</p><ul class="cy">${list.filter((x) => !x.fixed).map(cycle).join('')}</ul><div class="row"><button type="button" class="btn" data-do="ics" ${list.some((x) => x.due) ? '' : 'disabled'}>${t('ics')}</button></div>`;
  },
  incident() {
    const b = a.incident; const line = (k) => `<label>${t(`i_${k}`)}<input data-i="${k}" value="${esc(b[k])}" maxlength="300"></label>`;
    $('#main').innerHTML = `<h2>${t('inc_t')}</h2><p class="say">${ids(t('inc_p'))}</p><fieldset class="level"><legend>${t('i_level')}</legend><div class="set">${core.LEVELS.map((k) => `<button type="button" data-level="${k}" aria-pressed="${b.level === k}">${t(`l_${k}`)}</button>`).join('')}</div></fieldset><div id="tell" aria-live="polite"></div>`
      + `<div class="facts2"><label>${t('entity')}<input data-e="name" maxlength="200" value="${esc(a.entity.name)}" autocomplete="off"></label>${line('title')}${['occurred', 'detected'].map((k) => `<label>${t(`i_${k}`)}<input type="datetime-local" data-i="${k}" value="${b[k] || ''}"></label>`).join('')}${line('duration')}${line('resources')}${['technical', 'cause', 'iocs', 'actions', 'impact'].map((k) => `<label>${t(`i_${k}`)}<textarea data-i="${k}" maxlength="4000">${esc(b[k])}</textarea></label>`).join('')}<div class="pairs">${line('cost')}${line('fix')}</div></div>`
      + `<div class="row"><button type="button" class="btn" data-form="incident" data-l="${lang}">${t('inc_b')}</button><button type="button" class="btn bad" data-do="fresh">${t('fresh')}</button></div>`;
    tell();
  },
  forms() {
    $('#main').innerHTML = `<h2>${t('forms_t')}</h2><p class="say">${t('forms_p')}</p><label class="field">${t('entity')}<input data-e="name" value="${esc(a.entity.name)}" maxlength="200" autocomplete="off"></label><ul class="forms">${['assets', 'risks', 'supplier', 'pentest', 'incident'].map((k) => `<li><div><b>${t(`fm_${k}`)}</b><p>${ids(t(`fm_${k}_p`))}</p></div><div class="get">${[['ar', 'عربي'], ['en', 'English']].map(([l, n]) => `<button type="button" class="btn alt" lang="${l}" data-form="${k}" data-l="${l}" aria-label="${ui[`fm_${k}`][l]}, Word">${n}</button>`).join('')}</div></li>`).join('')}</ul>`;
  },
  report() {
    const m = core.evaluate(data, a);
    const fact = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
    $('#main').innerHTML = `<div class="row"><button type="button" class="btn" data-do="print">${t('print')}</button><button type="button" class="btn alt" data-do="save">${t('save')}</button><button type="button" class="btn alt" data-do="open">${t('open')}</button><button type="button" class="btn alt" data-do="csv">${t('csv')}</button><button type="button" class="btn bad" data-do="clear">${t('clear')}</button><input type="file" id="file" accept=".json,application/json" hidden></div>`
      + `<div class="paper"><h2>${t('rep_t')}</h2><p class="say">${t('edition')}</p><div class="facts">${fact(t('rep_for'), esc(a.entity.name) || t('rep_unset'))}${fact(t('rep_n'), m.total)}${fact(t('rep_date'), day(new Date()))}</div>`
      + `<div class="scores"><div><p class="big">${m.percent ?? 0}%</p><p>${t('met')}</p>${bar(m)}</div><table class="by"><thead><tr><th scope="col">${t('c_domain')}</th><th scope="col">${t('c_score')}</th></tr></thead><tbody>${data.domains.map((d) => { const x = core.evaluate(data, a, d.id); return x.total ? `<tr><th scope="row">${d.id}. ${d[lang]}</th><td>${x.percent === null ? t('st_na') : num(`${x.percent}%`)}</td></tr>` : ''; }).join('')}</tbody></table></div>`
      + `<table class="rep"><thead><tr>${['c_control', 'c_text', 'c_status', 'c_owner', 'c_evidence'].map((k) => `<th scope="col">${t(k)}</th>`).join('')}</tr></thead><tbody>${core.binding(data, a.entity).map((u) => { const v = a.units[u.id] || {}; return `<tr><th scope="row">${num(u.id)}</th><td>${ids(u[lang])}${u.items ? `<ul>${u.items.map((i) => `<li>${esc(i[lang])}</li>`).join('')}</ul>` : ''}</td><td class="s-${v.status || 'open'}">${t(`st_${v.status || 'open'}`)}</td><td>${esc(v.owner)}</td><td>${esc(v.evidence)}</td></tr>`; }).join('')}</tbody></table>`
      + `<p class="say last">${t('counted')} ${t('indep')}</p></div>`;
    widths($('#main'));
  },
  sources() {
    $('#main').innerHTML = `<div class="src"><section><h2>${t('src_t')}</h2><p class="say">${t('src_p')}</p><ul>${Object.entries(LINKS).map(([k, u]) => `<li><a href="${u}">${t(k)}</a></li>`).join('')}</ul></section>${['d36', 'fine', 'unit', 'note'].map((k) => `<section><h3>${t(`${k}_t`)}</h3><p class="say">${ids(t(`${k}_p`))}</p></section>`).join('')}</div>`;
  },
};

function refresh() { answer(); zones(); paint(); hint(); }
function view(k, move) {
  tab = k;
  $$('#tabs button').forEach((b) => { const yes = b.dataset.tab === k; b.setAttribute('aria-selected', yes); b.tabIndex = yes ? 0 : -1; });
  VIEWS[k]();
  if (move) { history.replaceState(null, '', `#${k}`); if (move === 'jump' || $('#tabs').getBoundingClientRect().top <= 0) scrollTo({ top: $('#main').getBoundingClientRect().top + scrollY - $('#tabs').offsetHeight, behavior: move === 'jump' && !calm() ? 'smooth' : 'auto' }); }
}
function mark(id, sel) {
  zones(); paint(); side();
  const u = all.find((x) => x.id === id);
  if (show === 'open' && closed(u)) { rows(); ($('.set button') || $('#q')).focus({ preventScroll: true }); return; }
  $(`#${box(id)}`).outerHTML = control(u); $(sel).focus({ preventScroll: true });
}
function go(target) {
  query = ''; const u = all.find((x) => x.id === target); const us = u ? [u] : all.filter((x) => x.dom.id === target);
  if (!us.some(on)) show = 'all'; else if (show !== 'all' && !us.some((x) => on(x) && (show === 'must' || !closed(x)))) show = 'must';
  view('list'); history.replaceState(null, '', '#list');
  const to = $(u ? `#${box(target)}` : `#a-${target}`);
  to.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  if (u) { to.focus({ preventScroll: true }); to.classList.add('hit'); setTimeout(() => to.classList.remove('hit'), 1600); }
}

const DO = {
  print: () => print(),
  save() { download('bh-baseline-assessment.json', JSON.stringify(a, null, 1), 'application/json'); flash(t('saved')); },
  open: () => $('#file').click(),
  csv() { download('bh-baseline-register.csv', core.csv(data, a, lang, words()), 'text/csv'); flash(t('saved')); },
  ics() { download('bh-baseline-dates.ics', core.ics(data, a, lang), 'text/calendar'); flash(t('saved')); },
  fresh() { if (confirm(t('sure_b'))) { a.incident = core.emptyAssessment().incident; save(); view('incident'); } },
  clear() { if (confirm(t('sure'))) { a = core.emptyAssessment(); opened.clear(); save(); chrome(); refresh(); view(tab); flash(t('cleared')); } },
};
function wordFile(kind, l) {
  const w = (d) => d.toLocaleString(l === 'ar' ? 'ar-u-ca-gregory-nu-latn' : 'en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Bahrain' });
  const at2 = (k) => (core.isTime(a.incident[k]) ? w(new Date(`${a.incident[k]}:00+03:00`)) : '');
  download(formName(kind, l), form(kind, a, l, { occurred: at2('occurred'), detected: at2('detected'), now: w(new Date()) }), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); flash(t('saved'));
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button, #sieve g[data-go]');
  if (!b) return;
  const d = b.dataset;
  if (d.tab) view(d.tab, b.closest('.tools') ? 'jump' : true);
  else if (d.go || d.dom) go(d.go || d.dom);
  else if (d.set) {
    const c = a.units[d.set] || (a.units[d.set] = {});
    if (c.status === d.v) delete c.status; else c.status = d.v;
    if (!Object.keys(c).length) delete a.units[d.set];
    save(); mark(d.set, `[data-set="${d.set}"][data-v="${d.v}"]`);
  } else if (d.show) { show = d.show; view('list'); $(`[data-show="${show}"]`).focus({ preventScroll: true }); }
  else if (d.level) { if (a.incident.level === d.level) delete a.incident.level; else a.incident.level = d.level; save(); $$('[data-level]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.level === a.incident.level)); tell(); }
  else if (d.form) wordFile(d.form, d.l);
  else if (d.do) DO[d.do]();
  else if (b.id === 'lang') { lang = lang === 'ar' ? 'en' : 'ar'; store.set('bhb:lang', lang); chrome(); drawSieve(); refresh(); view(tab); }
  else if (b.id === 'theme') { const now = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = now; store.set('bhb:theme', now); }
});
document.addEventListener('toggle', (e) => { const m = e.target.dataset?.m; if (m) { if (e.target.open) opened.add(m); else opened.delete(m); } }, true);
// Pointing at a domain lights its holes, and pointing at a hole reads its control.
const light = (id) => { if (at !== id) { at = id; paint(); } };
for (const [on1, off] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) {
  $('#zones').addEventListener(on1, (e) => { const b = e.target.closest('button'); if (b) light(b.dataset.dom); });
  $('#zones').addEventListener(off, () => light(''));
}
$('#sieve').addEventListener('pointerover', (e) => { const g = e.target.closest('g[data-go]'); if (g) hint(g.dataset.go); });
$('#sieve').addEventListener('pointerleave', () => hint());

document.addEventListener('input', (e) => {
  const x = e.target; const d = x.dataset;
  if (x.id === 'q') { query = x.value; rows(); }
  else if (d.e) { a.entity.name = x.value.replace(/\s+/g, ' '); save(); }
  else if (d.i) { if (x.value.trim() && (x.type !== 'datetime-local' || core.isTime(x.value))) a.incident[d.i] = x.value; else delete a.incident[d.i]; save(); }
  else if (d.f) {
    const c = a.units[d.u] || (a.units[d.u] = {});
    if (x.value.trim()) c[d.f] = x.value; else delete c[d.f];
    if (!Object.keys(c).length) delete a.units[d.u];
    save();
  }
});
document.addEventListener('change', async (e) => {
  const x = e.target; const d = x.dataset;
  if (d.case) { a.entity[d.case] = x.checked; save(); refresh(); if (tab !== 'incident') view(tab); }
  else if (d.last) { const c = a.cycles[d.last] || (a.cycles[d.last] = {}); if (core.isDay(x.value)) c.last = x.value; else delete c.last; recycle(d.last); }
  else if (d.months) { (a.cycles[d.months] || (a.cycles[d.months] = {})).months = Number(x.value); recycle(d.months); }
  else if (d.told) { if (x.checked) a.incident.told[d.told] = true; else delete a.incident.told[d.told]; save(); }
  else if (x.id === 'file' && x.files[0]) {
    try {
      const j = JSON.parse(await x.files[0].text());
      if (j.schema !== core.SCHEMA) throw new Error('schema');
      a = core.clean(data, j); save(); chrome(); refresh(); view(tab); flash(t('opened'));
    } catch { flash(t('badfile')); }
  }
});
document.addEventListener('keydown', (e) => {
  if (!e.target.matches?.('[role=tab]') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  const step = (e.key === 'ArrowLeft') === (lang === 'ar') ? 1 : -1;
  const i = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : (TABS.indexOf(tab) + step + TABS.length) % TABS.length;
  view(TABS[i], true); $(`#tab-${TABS[i]}`).focus();
});
const theme = store.get('bhb:theme');
root.dataset.theme = theme === 'dark' || theme === 'light' ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
chrome(); drawSieve(); refresh(); view(tab);
