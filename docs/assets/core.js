// Scope, scoring, the calendar of repeated work and exports. No DOM and no files, so the page, the command line and the MCP server share it.

export const SCHEMA = 'bh-baseline-assessment/1';
export const STATUSES = ['done', 'partial', 'missing', 'na'];
// Fourteen controls speak of something an entity may not have. The document sets no exemptions, so this is the toolkit's reading.
export const CASES = ['cloud', 'ot', 'social', 'dev'];
export const LEVELS = ['low', 'medium', 'high'];
export const INCIDENT = ['title', 'level', 'occurred', 'detected', 'duration', 'resources', 'technical', 'cause', 'iocs', 'actions', 'impact', 'cost', 'fix'];
export const MONTHS = [1, 3, 6, 12];
const VALUE = { done: 1, partial: 0.5, missing: 0 };

const cache = new WeakMap();
export function units(data) {
  if (!cache.has(data)) cache.set(data, data.domains.flatMap((dom) => dom.subs.flatMap((sub) => sub.units.map((u) => ({ ...u, dom, sub })))));
  return cache.get(data);
}
export const applies = (u, e) => !u.when || e[u.when] !== false;
export const binding = (data, e) => units(data).filter((u) => applies(u, e));
export const repeated = (data, e) => binding(data, e).filter((u) => u.every !== undefined);

export function emptyAssessment() {
  return { schema: SCHEMA, entity: { name: '', cloud: true, ot: true, social: true, dev: true }, units: {}, cycles: {}, incident: { told: {} } };
}

export const isTime = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}:00+03:00`));
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
// Bahrain keeps UTC+3 all year.
export const today = (now = new Date()) => new Date(now.getTime() + 3 * 36e5).toISOString().slice(0, 10);
export function addMonths(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  const end = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, end))).toISOString().slice(0, 10);
}

// Reads a saved file and keeps only what belongs to it.
export function clean(data, input) {
  const out = emptyAssessment();
  if (!input || typeof input !== 'object') return out;
  const e = input.entity || {};
  out.entity.name = String(e.name || '').slice(0, 200);
  for (const k of CASES) out.entity[k] = e[k] !== false;
  for (const u of units(data)) {
    const v = (input.units || {})[u.id];
    if (v && typeof v === 'object') {
      const keep = {};
      if (STATUSES.includes(v.status)) keep.status = v.status;
      for (const k of ['owner', 'evidence']) if (typeof v[k] === 'string' && v[k].trim()) keep[k] = v[k].slice(0, 2000);
      if (Object.keys(keep).length) out.units[u.id] = keep;
    }
    const c = (input.cycles || {})[u.id];
    if (u.every !== undefined && c && typeof c === 'object') {
      const keep = {};
      if (isDay(c.last)) keep.last = c.last;
      if (!u.every && MONTHS.includes(c.months)) keep.months = c.months;
      if (Object.keys(keep).length) out.cycles[u.id] = keep;
    }
  }
  const b = input.incident || {};
  for (const k of INCIDENT) {
    if (typeof b[k] !== 'string' || !b[k].trim()) continue;
    if (k === 'level' ? LEVELS.includes(b[k]) : ['occurred', 'detected'].includes(k) ? isTime(b[k]) : true) out.incident[k] = b[k].slice(0, 4000);
  }
  for (const k of ['ncsc', 'sector']) if ((b.told || {})[k] === true) out.incident.told[k] = true;
  return out;
}

export function evaluate(data, a, domain) {
  const list = binding(data, a.entity).filter((u) => !domain || u.dom.id === domain);
  const n = { done: 0, partial: 0, missing: 0, na: 0, open: 0 };
  let sum = 0;
  for (const u of list) {
    const st = (a.units[u.id] || {}).status;
    n[st || 'open'] += 1;
    if (st && st !== 'na') sum += VALUE[st];
  }
  // An unanswered control counts as not met. Leaving it out would show a high figure on the first answer.
  const base = list.length - n.na;
  return { total: list.length, base, counts: n, percent: base ? Math.floor((sum / base) * 1000) / 10 : null };
}

// The next date of each repeated control. Four have an interval in the document. For the others the entity sets one,
// and until it does the toolkit suggests a year.
export function calendar(data, a, day = today()) {
  return repeated(data, a.entity).map((u) => {
    const c = a.cycles[u.id] || {}; const months = u.every || c.months || 12;
    const due = c.last ? addMonths(c.last, months) : null;
    const days = due ? Math.round((Date.parse(due) - Date.parse(day)) / 864e5) : null;
    return { id: u.id, u, fixed: u.every > 0, months, last: c.last || null, due, days, state: !due ? 'none' : days < 0 ? 'late' : days <= 30 ? 'soon' : 'ok' };
  });
}

// Control 4.2.5: the NCSC and the sector regulator hear of incidents classified as medium or high.
export const mustTell = (level) => level === 'medium' || level === 'high';

const ics1 = (s) => String(s).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
function foldLine(line) {
  // Lines of a calendar file hold 75 bytes, and Arabic letters take two.
  const out = []; let cur = ''; let n = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (n + b > 73) { out.push(cur); cur = ' '; n = 1; }
    cur += ch; n += b;
  }
  return [...out, cur].join('\r\n');
}
// Each due date is a day in the calendar that comes round again, with a reminder two weeks before.
export function ics(data, a, lang, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SiteQ8//Bahrain-Baseline-Controls//EN', 'CALSCALE:GREGORIAN'];
  const flat = (d) => d.replace(/-/g, '');
  for (const x of calendar(data, a, today(now))) if (x.due) {
    const title = `${x.id} ${x.u[lang].replace(/\.$/, '')}`;
    lines.push('BEGIN:VEVENT', `UID:${x.id}@bh-baseline`, `DTSTAMP:${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`, `DTSTART;VALUE=DATE:${flat(x.due)}`, `RRULE:FREQ=MONTHLY;INTERVAL=${x.months}`, `SUMMARY:${ics1(title)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${ics1(title)}`, 'TRIGGER:-P14D', 'END:VALARM', 'END:VEVENT');
  }
  return `${[...lines, 'END:VCALENDAR'].map(foldLine).join('\r\n')}\r\n`;
}

const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
export const full = (u, lang) => [u[lang], ...(u.items || []).map((i) => i[lang])].join(' ');
export function csv(data, a, lang, w) {
  const rows = [[w.c_control, w.c_domain, w.c_sub, w.c_text, w.c_page, w.c_must, w.c_status, w.c_owner, w.c_evidence, w.c_last, w.c_due]];
  const cal = Object.fromEntries(calendar(data, a).map((x) => [x.id, x]));
  for (const u of units(data)) {
    const v = a.units[u.id] || {}; const must = applies(u, a.entity); const c = cal[u.id] || {};
    // The mark keeps a number such as 1.1.1 from being read as a date.
    rows.push([`\u200e${u.id}`, u.dom[lang], u.sub[lang] || '', full(u, lang), u.page, w[must ? 'must' : 'not'], must ? w[`st_${v.status || 'open'}`] : '', v.owner, v.evidence, c.last, c.due]);
  }
  return '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

export const fold = (s) => String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
export function search(data, q) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return units(data).filter((u) => {
    const hay = fold([u.id, full(u, 'ar'), full(u, 'en'), u.sub.ar, u.sub.en, u.dom.ar, u.dom.en].join(' '));
    return words.every((x) => (/^\d+(\.\d+)*$/.test(x) ? u.id === x || u.id.startsWith(`${x}.`) : hay.includes(x)));
  }).map((u) => u.id);
}
