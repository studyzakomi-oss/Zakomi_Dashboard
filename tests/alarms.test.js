import { describe, expect, it } from 'vitest';
import { planAlarms } from '../src/alarms.js';

describe('خطة التنبيهات', () => {
  const now = new Date(2026, 4, 1, 12, 0).getTime();
  it('لا شيء دون مدينة أو دون تفعيل', () => {
    expect(planAlarms({ city: 'cairo' }, '2026-05-01', now)).toEqual([]);
    expect(planAlarms({ ntf: { asr: true } }, '2026-05-01', now)).toEqual([]);
  });
  it('ستون يومًا للصلوات المختارة، ثم تذكير بالتجديد', () => {
    const a = planAlarms({ city: 'custom', lat: 0, lng: 0, ntf: { fajr: true, isha: true, asr: false } }, '2026-05-01', now);
    expect(a.every(x => x.at > now)).toBe(true);
    expect(a.length).toBeGreaterThanOrEqual(119);
    expect(a.map(x => x.at)).toEqual([...a.map(x => x.at)].sort((x, y) => x - y));
    expect(a.at(-1).title).toBe('تنبيهات الصلاة');
  });
});
