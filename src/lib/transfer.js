/* تصدير البيانات واستيرادها. الصيغة: {"days": {id: {...}}, "tasks": {...}, ...} */
export const COLLECTIONS = ['days', 'tasks', 'events', 'reviews', 'subjects', 'habits', 'money', 'content', 'skills', 'notes', 'settings', 'goals', 'look', 'lists'];

const NEED = { tasks: ['title'], events: ['title'], reviews: ['title', 'next'], subjects: ['name'], habits: ['name'], money: ['date'], content: ['title'], skills: ['name'], notes: ['title'], goals: ['title'], look: ['title'], lists: ['title'] };
const DATES = ['due', 'doneAt', 'date', 'next', 'last', 'until'];
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ID = /^[\w.:-]{1,128}$/;
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const empty = v => v === undefined || v === null || v === '' || v === 0 || v === false;
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

export const exportText = S => JSON.stringify(Object.fromEntries(COLLECTIONS.map(c => [c, S[c] || {}])), null, 1);

function clean(v, depth = 0) {
  if (Array.isArray(v)) return depth > 6 ? [] : v.slice(0, 1000).map(x => clean(x, depth + 1));
  if (!isObj(v)) return v;
  const o = {};
  if (depth <= 6) for (const k of Object.keys(v)) if (!BAD.has(k)) o[k] = clean(v[k], depth + 1);
  return o;
}

/** يقرأ النص ويتحقق منه. يرمي خطأ برمز: not_json أو not_ours */
export function parseImport(text) {
  let raw;
  try { raw = JSON.parse(String(text).replace(/^\uFEFF/, '').trim()); } catch { throw Object.assign(new Error('not json'), { code: 'not_json' }); }
  if (!isObj(raw) || !COLLECTIONS.some(c => isObj(raw[c]))) throw Object.assign(new Error('unknown format'), { code: 'not_ours' });
  const data = {}, unknown = Object.keys(raw).filter(k => !COLLECTIONS.includes(k));
  let skipped = 0;
  for (const c of COLLECTIONS) {
    if (raw[c] === undefined) continue;
    if (!isObj(raw[c])) { skipped++; continue; }
    data[c] = {};
    for (const id of Object.keys(raw[c])) {
      const v = raw[c][id];
      if (!isObj(v) || BAD.has(id) || !(c === 'days' ? DAY : ID).test(id)) { skipped++; continue; }
      const r = clean(v);
      if (c !== 'days') for (const f of DATES) if (r[f] !== undefined && r[f] !== '' && !DAY.test(r[f])) delete r[f];
      if ((NEED[c] || []).some(f => typeof r[f] !== 'string' || !r[f].trim())) { skipped++; continue; }
      data[c][id] = r;
    }
  }
  return { data, skipped, unknown };
}

/**
 * يدمج سجلين حقلًا حقلًا. القيمة الفارغة لا تمحو قيمة مسجلة أبدًا.
 * عند وجود قيمتين مختلفتين تُعد تعارضًا، ويحسمه prefer: 'file' أو 'device'.
 */
function mergeRecord(old, inc, prefer) {
  const out = { ...old };
  let conflict = false;
  for (const k of Object.keys(inc)) {
    const a = Object.hasOwn(old, k) ? old[k] : undefined, b = inc[k];
    if (isObj(a) && isObj(b)) {
      const r = mergeRecord(a, b, prefer);
      out[k] = r.out;
      conflict ||= r.conflict;
    } else if (a === undefined) out[k] = b;
    else if (empty(b) || same(a, b)) continue;
    else if (empty(a)) out[k] = b;
    else { conflict = true; if (prefer === 'file') out[k] = b; }
  }
  return { out, conflict };
}

/** خطة الاستيراد دون تنفيذ: ما سيُكتب، وملخص لكل قسم */
export function planImport(current, incoming, prefer = 'file') {
  const writes = [], summary = {}, total = { added: 0, updated: 0, same: 0, conflicts: 0 };
  for (const c of Object.keys(incoming)) {
    const s = summary[c] = { added: 0, updated: 0, same: 0, conflicts: 0 };
    for (const id of Object.keys(incoming[c])) {
      const old = Object.hasOwn(current[c] || {}, id) ? current[c][id] : null;
      if (!old) { s.added++; writes.push({ collection: c, id, data: incoming[c][id] }); continue; }
      const { out, conflict } = mergeRecord(old, incoming[c][id], prefer);
      if (conflict) s.conflicts++;
      if (same(old, out)) s.same++;
      else { s.updated++; writes.push({ collection: c, id, data: out }); }
    }
    for (const k in total) total[k] += s[k];
  }
  return { writes, summary, total };
}
