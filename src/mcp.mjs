// A read-only MCP server over standard input and output. It answers from the bundled data and opens no connection.
import { createInterface } from 'node:readline';
import { readFileSync } from 'node:fs';
import * as core from './core.js';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const NOTE = 'Independent summary of the Baseline Cybersecurity Controls of Bahrain, document NCSC-CP-D22-0001 (2022) of the National Cyber Security Center. The document of the Center is the one that counts. The evidence is a suggestion of this toolkit. Decision No. 36 of 2026 of the Center, in force since 19 August 2026, adopts separate standards for critical sectors that are sent only to the entities they bind and are not covered here.';
const str = (description) => ({ type: 'string', description });
const bool = (description) => ({ type: 'boolean', description });
const CASES = { cloud: bool('It uses cloud services. Left out means yes'), ot: bool('It has operational technology or IoT. Left out means yes'), social: bool('It has social media accounts. Left out means yes'), dev: bool('It develops software. Left out means yes') };

export function tools(data) {
  const all = core.units(data);
  const flat = (u) => ({ id: u.id, domain: u.dom.en, domain_ar: u.dom.ar, ...(u.sub.en ? { subdomain: u.sub.en, subdomain_ar: u.sub.ar } : {}), text: u.en, text_ar: u.ar, ...(u.items ? { items: u.items } : {}), page: u.page, heading_says: u.should ? 'should' : 'must', ...(u.every === undefined ? {} : { repeats: u.every ? `at least every ${u.every} months` : 'periodically, no interval set' }), ...(u.when ? { counts_only_if: u.when } : {}), evidence: u.proof_en, evidence_ar: u.proof_ar });
  const open = (assessment) => { if (assessment.schema !== core.SCHEMA) throw new Error(`Expected a file with schema ${core.SCHEMA}`); return core.clean(data, assessment); };
  const saved = { assessment: { type: 'object', description: 'The content of the saved file' } };
  return {
    bhbc_scope: { description: 'The controls an entity assesses, by what it has', props: CASES, run: (e) => { const list = core.binding(data, e); return { controls: list.length, by_domain: data.domains.map((d) => ({ id: d.id, en: d.en, ar: d.ar, controls: list.filter((u) => u.dom.id === d.id).length })), mandatory_for: 'Public and private entities in the critical sectors of Bahrain’s critical national infrastructure. Other entities are encouraged to follow it.', note: 'The document lists no exemptions. Leaving out what an entity does not have is the reading of this toolkit.' }; } },
    bhbc_control: { description: 'A domain, subdomain or control in full with suggested evidence', props: { id: str('A number such as 3, 3.3 or 3.3.1') }, need: ['id'], run: ({ id }) => { const us = all.filter((u) => u.id === String(id) || u.id.startsWith(`${id}.`)); if (!us.length) throw new Error(`No control ${id}`); return us.map(flat); } },
    bhbc_search: { description: 'Controls that match words in Arabic or English, or a number', props: { query: str('Words or a number') }, need: ['query'], run: ({ query }) => { const ids = new Set(core.search(data, query)); return all.filter((u) => ids.has(u.id)).map(flat); } },
    bhbc_due: { description: 'The controls that repeat and when each is next due, from a saved assessment', props: saved, need: ['assessment'], run: ({ assessment }) => core.calendar(data, open(assessment)).map(({ u, ...x }) => ({ ...x, text: u.en, interval_from: x.fixed ? 'document' : 'entity' })) },
    bhbc_report: { description: 'Score and open work of an assessment saved by the page or the command line', props: saved, need: ['assessment'],
      run: ({ assessment }) => { const a = open(assessment); return { entity: a.entity, ...core.evaluate(data, a), by_domain: data.domains.map((d) => ({ id: d.id, en: d.en, percent: core.evaluate(data, a, d.id).percent })), open: core.binding(data, a.entity).filter((u) => !['done', 'na'].includes((a.units[u.id] || {}).status)).map((u) => u.id) }; } },
  };
}
export function answer(data, m) {
  const T = tools(data);
  const ok = (result) => ({ jsonrpc: '2.0', id: m.id, result });
  const bad = (code, message) => ({ jsonrpc: '2.0', id: m.id ?? null, error: { code, message } });
  if (!m || typeof m !== 'object' || typeof m.method !== 'string') return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } };
  if (m.id === undefined) return null;
  if (m.method === 'initialize') return ok({ protocolVersion: m.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'bahrain-baseline-controls', version }, instructions: NOTE });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: Object.entries(T).map(([name, x]) => ({ name, description: x.description, inputSchema: { type: 'object', properties: x.props, required: x.need || [] }, annotations: { readOnlyHint: true, openWorldHint: false } })) });
  if (m.method === 'tools/call') {
    const name = m.params?.name;
    if (!Object.hasOwn(T, name)) return bad(-32602, `Unknown tool ${name}`);
    const args = m.params.arguments || {};
    try {
      for (const k of T[name].need || []) if (args[k] === undefined || args[k] === null) throw new Error(`${k} is required`);
      return ok({ content: [{ type: 'text', text: JSON.stringify(T[name].run(args), null, 1) }] });
    } catch (e) { return ok({ isError: true, content: [{ type: 'text', text: e.message }] }); }
  }
  return bad(-32601, `Unknown method ${m.method}`);
}

export function serveMcp(data) {
  createInterface({ input: process.stdin }).on('line', (line) => {
    if (!line.trim()) return;
    let m; try { m = JSON.parse(line); } catch { process.stdout.write('{"jsonrpc":"2.0","id":null,"error":{"code":-32700,"message":"Parse error"}}\n'); return; }
    const r = answer(data, m);
    if (r) process.stdout.write(`${JSON.stringify(r)}\n`);
  });
}
