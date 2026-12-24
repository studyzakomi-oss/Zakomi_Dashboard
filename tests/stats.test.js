import { describe, expect, it } from 'vitest';
import { monthStats, nextReview, streak, weightedAverage } from '../src/lib/stats.js';

const on = set => ({ name: 'x', on: d => set[d] || 0 });

describe('التتبع الشهري', () => {
  it('شهر من 31 يومًا: خمسة أسابيع، آخرها ثلاثة أيام', () => {
    const m = monthStats('2026-05', [on({ '2026-05-01': 1, '2026-05-07': 1, '2026-05-31': 1, '2026-04-30': 1 }), on({ '2026-05-01': 2 })], '2026-05-10');
    expect(m.weeks.map(w => w.length)).toEqual([7, 7, 7, 7, 3]);
    expect([m.required, m.done, m.left, m.past]).toEqual([62, 3, 59, 10]);
    expect(m.weekPercent).toEqual([14, 0, 0, 0, 17]);
    expect(m.percent).toBeCloseTo(4.84, 2);
    expect(m.ranked[0].count).toBe(3);
  });
  it('الصلاة المتأخرة (2) لا تُحسب', () => expect(monthStats('2026-05', [on({ '2026-05-01': 2 })], '2026-05-10').done).toBe(0));
  it('فبراير أربعة أسابيع، والكبيس خمسة', () => {
    expect(monthStats('2027-02', [], '2027-02-01').weeks).toHaveLength(4);
    expect(monthStats('2028-02', [], '2028-02-01').weeks).toHaveLength(5);
  });
  it('دون عناصر: لا قسمة على صفر', () => {
    const m = monthStats('2026-05', [], '2026-05-10');
    expect([m.percent, ...m.weekPercent]).toEqual([0, 0, 0, 0, 0, 0]);
  });
  it('شهر قادم وشهر ماضٍ', () => {
    expect(monthStats('2026-06', [], '2026-05-10').past).toBe(0);
    expect(monthStats('2026-04', [], '2026-05-10').past).toBe(30);
  });
});

describe('السلاسل والمراجعة والمعدل', () => {
  const done = new Set(['2026-05-07', '2026-05-08', '2026-05-09']);
  it('اليوم غير المكتمل لا يكسر السلسلة', () => {
    expect(streak(k => done.has(k), '2026-05-09')).toBe(3);
    expect(streak(k => done.has(k), '2026-05-10')).toBe(3);
    expect(streak(k => done.has(k), '2026-05-11')).toBe(0);
  });
  it('المراجعة المتباعدة', () => {
    expect(nextReview(0, true, '2026-05-31')).toEqual({ step: 1, next: '2026-06-01', last: '2026-05-31' });
    expect(nextReview(2, true, '2026-05-01').next).toBe('2026-05-08');
    expect(nextReview(9, true, '2026-05-01').next).toBe('2026-06-30');
    expect(nextReview(4, false, '2026-05-01')).toMatchObject({ step: 0, next: '2026-05-02' });
  });
  it('المعدل الموزون', () => {
    expect(weightedAverage([{ avg: 10, coef: 1 }, { avg: 16, coef: 2 }, { avg: '', coef: 5 }])).toBe(14);
    expect(weightedAverage([{ avg: '' }])).toBe(null);
  });
});
