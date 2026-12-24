import { describe, expect, it } from 'vitest';
import { dayItems, eventOn, freeSlots, minutes, monthGrid, sameDayIn, spread, weekOf } from '../src/lib/calendar.js';
import { fasting, hijri, occasion } from '../src/lib/hijri.js';
import { planAlarms } from '../src/alarms.js';

describe('شبكة التقويم', () => {
  it('أسابيع كاملة تبدأ من اليوم المختار', () => {
    for (const first of [0, 1, 6]) for (let m = 1; m <= 12; m++) {
      const ym = '2027-' + String(m).padStart(2, '0'), g = monthGrid(ym, first);
      expect(g.length % 7).toBe(0);
      expect(new Date(g[0] + 'T12:00').getDay()).toBe(first);
      expect(new Set(g).size).toBe(g.length);
      expect(g.filter(k => k.startsWith(ym)).length).toBe(new Date(2027, m, 0).getDate());
    }
  });
  it('فبراير الذي يملأ أربعة أسابيع تمامًا', () => expect(monthGrid('2027-02', 1)).toHaveLength(28));
  it('الأسبوع عبر نهاية السنة', () => expect(weekOf('2027-01-01', 1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']));
  it('الانتقال من 31 إلى شهر أقصر', () => expect(sameDayIn('2027-01-31', '2027-02')).toBe('2027-02-28'));
});

describe('المواعيد', () => {
  it('الأسبوعي يتوقف بعد آخر يوم، وذو التاريخ لا يتكرر', () => {
    const w = { days: [1, 3], until: '2027-01-13' };
    expect(['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-18'].map(k => eventOn(w, k))).toEqual([true, false, true, false]);
    expect(eventOn({ date: '2027-01-11', days: [] }, '2027-01-18')).toBe(false);
    expect(eventOn({}, '2027-01-18')).toBe(false);
    expect(eventOn({ days: ['1'] }, '2027-01-11')).toBe(true);
  });
  it('الوقت غير الصالح لا يُحسب', () => expect([minutes('08:30'), minutes('24:00'), minutes('8'), minutes(undefined)]).toEqual([510, null, null, null]));
  it('يجمع اليوم كل الأنواع مرتبة', () => {
    const d = dayItems({ events: [{ id: 'b', date: '2027-01-01', from: '10:00' }, { id: 'a', date: '2027-01-01', from: '08:00' }], tasks: [{ id: 't', due: '2027-01-01', st: 2 }, { id: 'u', due: '2027-01-01' }], reviews: [{ next: '2027-01-02' }] }, '2027-01-01');
    expect(d.events.map(x => x.id)).toEqual(['a', 'b']);
    expect(d.tasks.map(x => x.id)).toEqual(['u', 't']);
    expect(d.reviews).toEqual([]);
  });
  it('الفراغ بين المواعيد المتداخلة', () => {
    expect(freeSlots([[600, 720], [540, 660]], 480, 900)).toEqual([[480, 540], [720, 900]]);
    expect(freeSlots([], 480, 500)).toEqual([]);
    expect(freeSlots([[1000, 1100]], 480, 900)).toEqual([[480, 900]]);
  });
  it('توزيع المهام على الأيام الأخف دون فقد أي مهمة', () => {
    const late = Array.from({ length: 5 }, (_, i) => ({ id: 'l' + i, due: '2026-12-01', pri: i === 4 ? 'high' : 'normal' }));
    const all = [...late, { id: 'x', due: '2027-01-01' }, { id: 'y', due: '2027-01-01', st: 2 }];
    const plan = spread(late, all, '2027-01-01');
    expect(plan[0]).toEqual(['l4', '2027-01-01']);
    expect(plan.map(p => p[1])).toEqual(['2027-01-01', '2027-01-01', '2027-01-02', '2027-01-02', '2027-01-02']);
    expect(spread(Array.from({ length: 40 }, (_, i) => ({ id: '' + i })), [], '2027-01-01')).toHaveLength(40);
  });
});

describe('التاريخ الهجري', () => {
  it('تواريخ معروفة في تقويم أم القرى', () => {
    expect(hijri('2024-07-07')).toEqual({ d: 1, m: 1, y: 1446 });
    expect(hijri('2025-03-01')).toEqual({ d: 1, m: 9, y: 1446 });
    expect(hijri('2025-06-06')).toEqual({ d: 10, m: 12, y: 1446 });
  });
  it('الفرق يقدّم ويؤخّر، وله حد', () => {
    expect(hijri('2025-02-28', 1).m).toBe(9);
    expect(hijri('2025-03-01', 99)).toEqual(hijri('2025-03-01', 2));
  });
  it('لا اقتراح صيام في رمضان والعيدين وأيام التشريق', () => {
    const at = k => fasting(k, hijri(k));
    expect(occasion(hijri('2025-06-06'))).toBe('adha');
    expect(['2025-06-06', '2025-06-07', '2025-06-08', '2025-06-09', '2025-03-03', '2025-03-30'].map(at)).toEqual([null, null, null, null, null, null]);
    expect(at('2025-06-05')).toBe('arafah');
    expect(at('2025-06-10')).toBe('white');
    expect(at('2025-06-16')).toBe('monday');
    expect(at('2025-06-17')).toBe(null);
  });
});

describe('تذكير المواعيد', () => {
  const now = new Date(2027, 0, 1, 9, 0).getTime(), plan = e => planAlarms({}, '2027-01-01', now, [{ id: 'e', title: 'x', from: '10:00', ...e }]);
  it('قبل الموعد بالمدة المختارة، حتى دون مدينة', () => {
    const a = plan({ date: '2027-01-02', remind: '15' });
    expect(a).toHaveLength(1);
    expect(a[0].at).toBe(new Date(2027, 0, 2, 9, 45).getTime());
    expect(a[0].event).toBe(true);
  });
  it('لا تذكير لما فات أو بلا اختيار', () => {
    expect(plan({ date: '2027-01-01', remind: '1440' })).toEqual([]);
    expect(plan({ date: '2027-01-02', remind: '' })).toEqual([]);
  });
  it('الأسبوعي يتكرر بمعرّفات مختلفة، ثم تذكير بالتجديد', () => {
    const a = plan({ days: [5], date: '', remind: '5' });
    expect(a.length).toBe(10);
    expect(new Set(a.map(x => x.id)).size).toBe(10);
    expect(plan({ days: [5], until: '2027-01-08', remind: '5' })).toHaveLength(2);
  });
});
