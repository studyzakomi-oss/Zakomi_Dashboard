import { afterEach, describe, expect, it, vi } from 'vitest';
import { add, addMonths, diff, hm, key, lastDays, monthDays, today, weekday } from '../src/lib/dates.js';

const TZ = process.env.TZ;
afterEach(() => { vi.useRealTimers(); process.env.TZ = TZ ?? ''; if (TZ === undefined) delete process.env.TZ; });

describe('حدود اليوم', () => {
  it('يبدأ اليوم عند منتصف الليل بتوقيت الجهاز، لا بتوقيت UTC', () => {
    vi.useFakeTimers();
    for (const zone of ['Pacific/Auckland', 'America/Los_Angeles', 'Africa/Cairo', 'UTC']) {
      process.env.TZ = zone;
      vi.setSystemTime(new Date(2026, 4, 9, 23, 59, 59));
      expect(today(), zone).toBe('2026-05-09');
      vi.setSystemTime(new Date(2026, 4, 10, 0, 0, 0));
      expect(today(), zone).toBe('2026-05-10');
    }
  });

  it('نهاية الشهر والسنة والسنة الكبيسة', () => {
    expect(add('2026-12-31', 1)).toBe('2027-01-01');
    expect(add('2027-03-01', -1)).toBe('2027-02-28');
    expect(add('2028-02-28', 1)).toBe('2028-02-29');
    expect(monthDays('2028-02')).toHaveLength(29);
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
  });

  it('تغيير الساعة الصيفي لا يكرر يومًا ولا يسقطه', () => {
    for (const zone of ['Africa/Cairo', 'Europe/Paris', 'America/New_York']) {
      process.env.TZ = zone;
      let k = '2026-01-01';
      for (let i = 1; i <= 365; i++) { const n = add(k, 1); expect(diff(n, k)).toBe(1); expect(n > k).toBe(true); k = n; }
      expect(k).toBe('2027-01-01');
    }
  });

  it('آخر سبعة أيام، ويوم الأسبوع، والساعة', () => {
    expect(lastDays(7, '2026-03-02')).toEqual(['2026-02-24', '2026-02-25', '2026-02-26', '2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02']);
    expect(weekday('2026-05-01')).toBe(5);
    expect(hm(1450)).toBe('00:10');
    expect(hm(-5)).toBe('23:55');
    expect(key(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
