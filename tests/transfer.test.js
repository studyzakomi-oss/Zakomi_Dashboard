import { describe, expect, it } from 'vitest';
import { COLLECTIONS, exportText, parseImport, planImport } from '../src/lib/transfer.js';

const data = o => parseImport(JSON.stringify(o)).data;
const apply = (S, writes) => { const o = structuredClone(S); for (const w of writes) (o[w.collection] ??= {})[w.id] = w.data; return o; };

describe('التصدير', () => {
  it('ينتج كل الأقسام بالصيغة المرجعية', () => {
    const o = JSON.parse(exportText({ days: { '2026-05-01': { pages: 2 } }, other: { x: 1 } }));
    expect(Object.keys(o)).toEqual(COLLECTIONS);
    expect(o.days).toEqual({ '2026-05-01': { pages: 2 } });
  });
  it('ذهاب وعودة دون فقد', () => {
    const S = { days: { '2026-05-01': { prayers: { fajr: 1 }, habits: { am: true }, journal: 'سطر\nثانٍ' } }, tasks: { a: { title: 'مهمة', st: 2, due: '2026-05-01' } } };
    const { data: d, skipped } = parseImport(exportText(S));
    expect(skipped).toBe(0);
    expect(d.days).toEqual(S.days);
    expect(d.tasks).toEqual(S.tasks);
  });
});

describe('الاستيراد', () => {
  it('تكراره لا يضيف شيئًا', () => {
    const inc = data({ tasks: { a: { title: 'أ' } }, days: { '2026-05-01': { habits: { am: true } } } });
    const first = planImport({}, inc);
    expect(first.total).toEqual({ added: 2, updated: 0, same: 0, conflicts: 0 });
    const again = planImport(apply({}, first.writes), inc);
    expect(again.writes).toEqual([]);
    expect(again.total.same).toBe(2);
  });

  it('يدمج اليوم الواحد من مصدرين، ولا يمحو ما سُجل', () => {
    const S = { days: { '2026-05-01': { prayers: { fajr: 1, asr: 0 }, habits: { am: true, pm: false }, water: 3 } } };
    const p = planImport(S, data({ days: { '2026-05-01': { prayers: { fajr: 0, asr: 1 }, habits: { am: false, pm: true, wird: true }, water: 0, pages: 4 } } }));
    expect(p.writes[0].data).toEqual({ prayers: { fajr: 1, asr: 1 }, habits: { am: true, pm: true, wird: true }, water: 3, pages: 4 });
    expect(p.total.conflicts).toBe(0);
  });

  it('التعارض يحسمه المستخدم', () => {
    const S = { habits: { am: { name: 'قديم', o: 1 } } }, inc = data({ habits: { am: { name: 'جديد' } } });
    expect(planImport(S, inc, 'file').writes[0].data).toEqual({ name: 'جديد', o: 1 });
    expect(planImport(S, inc, 'device').writes).toEqual([]);
    expect(planImport(S, inc, 'device').total.conflicts).toBe(1);
  });

  it('لا يغيّر البيانات الأصلية', () => {
    const S = { days: { '2026-05-01': { habits: { am: true } } } }, before = JSON.stringify(S);
    planImport(S, data({ days: { '2026-05-01': { habits: { pm: true } } } }));
    expect(JSON.stringify(S)).toBe(before);
  });

  it('يرفض ما ليس نسخة بيانات', () => {
    const code = t => { try { parseImport(t); } catch (e) { return e.code; } };
    expect(code('مرحبا')).toBe('not_json');
    for (const t of ['[]', 'null', '3', '{}', '{"x":{}}', '{"days":[]}']) expect(code(t), t).toBe('not_ours');
  });

  it('يتجاهل السجلات التالفة ويعدّها', () => {
    const r = parseImport('\uFEFF' + JSON.stringify({ days: { '2026-13-01': {}, 'x': {}, '2026-05-01': { pages: 1 } }, tasks: { a: { title: '' }, b: 5, 'c d': { title: 'x' }, e: { title: 'سليم', due: 'غدًا' } }, reviews: { r: { title: 'بلا موعد' } }, extra: {} }));
    expect(r.skipped).toBe(6);
    expect(r.unknown).toEqual(['extra']);
    expect(r.data.tasks).toEqual({ e: { title: 'سليم' } });
  });

  it('لا يلوث النماذج الأولية', () => {
    const r = parseImport('{"tasks":{"__proto__":{"title":"x"},"a":{"title":"t","__proto__":{"bad":1}}}}');
    expect(Object.keys(r.data.tasks)).toEqual(['a']);
    expect(r.data.tasks.a.bad).toBeUndefined();
    expect({}.bad).toBeUndefined();
  });
});
