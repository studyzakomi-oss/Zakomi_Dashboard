import { describe, expect, it } from 'vitest';
import { tips } from '../src/lib/tips.js';
import { add } from '../src/lib/dates.js';
import { hijri } from '../src/lib/hijri.js';
import ar from '../src/i18n/ar.js';

const k = '2027-01-05', tm = { fajr: 380, rise: 450, dhuhr: 780, asr: 960, maghrib: 1110, isha: 1190 }; // ثلاثاء
const base = { k, now: 600, tm, days: {}, habits: [], tasks: [], events: [], reviews: [], content: [], subjects: [], hijri };
const ids = x => tips({ ...base, ...x }).map(y => y.id);

describe('الاقتراحات', () => {
  it('لا شيء لمستخدم جديد، ولا انهيار دون مدينة', () => { expect(ids({})).toEqual([]); expect(ids({ tm: null, now: 1300 })).toEqual(['journal']); });
  it('الصلاة القريبة أولًا', () => expect(ids({ now: 770, tasks: [{ id: 'a', due: '2027-01-01' }] })[0]).toBe('prayer'));
  it('الامتحان خلال أسبوع فقط، ودون زر إن أُضيفت مهمته', () => {
    const e = d => [{ id: 'e', title: 'x', kind: 'exam', date: add(k, d), from: '08:00' }];
    expect(ids({ events: e(7) })).toEqual(['exam']);
    expect(ids({ events: e(8) })).toEqual([]);
    expect(ids({ events: e(-1) })).toEqual([]);
    expect(ids({ events: e(0) })).toEqual([]);
    expect(ids({ events: e(0), now: 400 })).toEqual(['examToday']);
    expect(tips({ ...base, events: e(3), tasks: [{ due: k, exam: 'e', st: 2 }] })[0].action).toBeUndefined();
  });
  it('الفصول والمهام المنجزة ليست متأخرات', () => expect(ids({ tasks: [{ due: '2027-01-01', kind: 'chapter' }, { due: '2027-01-01', st: 2 }] })).toEqual([]));
  it('يوم مزدحم، إلا إن كان كله مهمًا', () => {
    const six = pri => Array.from({ length: 6 }, (_, i) => ({ id: '' + i, title: 't', due: k, pri }));
    expect(ids({ tasks: six('normal') })).toContain('busy');
    expect(ids({ tasks: six('high') })).not.toContain('busy');
  });
  it('السلسلة مساءً فقط', () => {
    const days = Object.fromEntries([1, 2, 3].map(i => [add(k, -i), { habits: { a: true } }])), habits = [{ id: 'a', name: 'أ' }];
    expect(ids({ days, habits })).toEqual([]);
    expect(ids({ days, habits, now: 1050 })).toEqual(['streak']);
  });
  it('الوقت الفارغ يتجنب المواعيد والصلوات', () => {
    const x = tips({ ...base, tasks: [{ id: 't', title: 'م', due: k }], events: [{ id: 'e', date: k, from: '10:00', to: '12:30' }] }).find(y => y.id === 'slot');
    expect(x.args.slice(1, 3)).toEqual(['13:20', '16:00']);
    expect(x.data).toEqual({ id: 't', from: '13:20', to: '14:20' });
  });
  it('المصروف يختفي حتى نهاية مدته', () => {
    const x = { tasks: [{ id: 'a', title: 'م', due: '2027-01-01' }], tm: null };
    expect(ids({ ...x, hidden: { late: k } })).toEqual([]);
    expect(ids({ ...x, hidden: { late: add(k, -1) } })).toEqual(['late']);
  });
  it('صيام الغد', () => { expect(ids({ k: '2027-01-06', now: 1000 })).toContain('fast'); expect(ids({ k: '2027-01-06', now: 500 })).not.toContain('fast'); });
  it('لكل اقتراح نص وزر', () => expect(Object.keys(ar.tipDo).every(x => ar.tips[x])).toBe(true));
});
