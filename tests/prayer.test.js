import { describe, expect, it } from 'vitest';
import { hm } from '../src/lib/dates.js';
import { instant, times } from '../src/lib/prayer.js';
import { CITIES } from '../src/lib/cities.js';

/* قيم مرجعية من مكتبة adhan (زاوية 18/18)، والسماح دقيقتان. الترتيب: فجر، شروق، ظهر، عصر، مغرب، عشاء */
const REF = [
  ['مكة', 21.4225, 39.8262, 3, '2026-03-20', ['05:11', '06:25', '12:28', '15:53', '18:32', '19:46']],
  ['مكة', 21.4225, 39.8262, 3, '2026-12-21', ['05:34', '06:54', '12:19', '15:23', '17:44', '19:03']],
  ['القاهرة', 30.0444, 31.2357, 2, '2026-09-23', ['04:24', '05:44', '11:47', '15:14', '17:51', '19:10']],
  ['جاكرتا', -6.2, 106.8167, 7, '2026-06-21', ['04:47', '06:02', '11:54', '15:16', '17:47', '19:02']],
  ['لندن', 51.5074, -0.1278, 0, '2026-12-21', ['05:59', '08:04', '11:59', '13:38', '15:53', '17:58']],
  ['نيويورك', 40.7128, -74.006, -5, '2026-12-21', ['05:38', '07:17', '11:54', '14:14', '16:32', '18:11']]
];
const ORDER = ['fajr', 'rise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const min = s => { const [a, b] = s.split(':'); return a * 60 + +b; };

describe('المواقيت', () => {
  for (const [name, lat, lng, tz, day, want] of REF) it(`${name} ${day}`, () => {
    const t = times(day, { lat, lng }, {}, tz);
    ORDER.forEach((p, i) => expect(Math.abs(t[p] - min(want[i])), `${p}: ${hm(t[p])}`).toBeLessThanOrEqual(2));
  });

  it('الفرق بالدقائق وطريقة الحساب والعصر الحنفي', () => {
    const at = { lat: 30.04, lng: 31.24 }, a = times('2026-05-01', at, {}, 3);
    const b = times('2026-05-01', at, { off: { asr: 5, fajr: -3, isha: 'x' } }, 3);
    expect([b.asr - a.asr, b.fajr - a.fajr, b.isha - a.isha]).toEqual([5, -3, 0]);
    expect(times('2026-05-01', at, { method: 'egypt' }, 3).fajr).toBeLessThan(a.fajr);
    expect(times('2026-05-01', at, { asr: 2 }, 3).asr).toBeGreaterThan(a.asr + 30);
    const m = times('2026-05-01', at, { method: 'makkah' }, 3);
    expect(m.isha - m.maghrib).toBe(90);
  });

  it('كل المدن، في كل الفصول، تعطي ستة أوقات مرتبة', () => {
    for (const c of CITIES) for (const d of ['2026-03-20', '2026-06-21', '2026-09-23', '2026-12-21']) {
      const t = times(d, c, {}, Math.round(c.lng / 15)), v = ORDER.map(p => t[p]);
      expect(v.every(Number.isFinite), c.id + d).toBe(true);
      expect([...v].sort((x, y) => x - y), c.id + d).toEqual(v);
    }
  });

  it('خطوط العرض العالية: لا فجر عند منتصف الليل', () => {
    const t = times('2026-06-21', { lat: 59.91, lng: 10.75 }, {}, 2);
    expect(t.rise - t.fajr).toBeGreaterThan(30);
    expect(t.rise - t.fajr).toBeLessThan(60);
  });

  it('لحظة التنبيه توافق ساعة الجهاز', () => {
    const d = new Date(instant('2026-05-01', 15 * 60 + 42));
    expect([d.getDate(), d.getHours(), d.getMinutes()]).toEqual([1, 15, 42]);
    expect(new Date(instant('2026-05-01', 24 * 60 + 10)).getDate()).toBe(2);
  });

  it('معرّفات المدن فريدة', () => expect(new Set(CITIES.map(c => c.id)).size).toBe(CITIES.length));
});
