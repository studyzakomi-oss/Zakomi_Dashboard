/* مواقيت تقريبية من موضع الشمس. الناتج بالدقائق منذ منتصف الليل. */
import { toDate } from './dates.js';

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** زاوية الفجر، ثم زاوية العشاء أو عدد الدقائق بعد المغرب */
export const METHODS = {
  a18: { fajr: 18, isha: 18 },
  mwl: { fajr: 18, isha: 17 },
  egypt: { fajr: 19.5, isha: 17.5 },
  makkah: { fajr: 18.5, ishaMin: 90 },
  morocco: { fajr: 19, isha: 17 },
  isna: { fajr: 15, isha: 15 },
  a12: { fajr: 12, isha: 12 }
};

const R = Math.PI / 180, sin = x => Math.sin(x * R), cos = x => Math.cos(x * R);

function solar(k) {
  const [y, m, d] = k.split('-').map(Number);
  const n = Date.UTC(y, m - 1, d, 12) / 864e5 + 2440587.5 - 2451545;
  const g = 357.529 + .98560028 * n, q = 280.459 + .98564736 * n, l = q + 1.915 * sin(g) + .02 * sin(2 * g), e = 23.439 - .00000036 * n;
  const ra = Math.atan2(cos(e) * sin(l), cos(l)) / R / 15;
  let eq = (q / 15 - ra) % 24;
  if (eq > 12) eq -= 24;
  if (eq < -12) eq += 24;
  return { dec: Math.asin(sin(e) * sin(l)) / R, eq };
}

/**
 * @param k مفتاح اليوم
 * @param place {lat, lng}
 * @param opt {method, asr: 1 أو 2, off: {fajr: دقائق, ...}}
 * @param tz فرق التوقيت بالساعات، وافتراضيًا توقيت الجهاز في ذلك اليوم
 */
export function times(k, { lat, lng }, opt = {}, tz = -toDate(k).getTimezoneOffset() / 60) {
  const { dec, eq } = solar(k), noon = 12 - eq + tz - lng / 15, me = Object.hasOwn(METHODS, opt.method) ? METHODS[opt.method] : METHODS.a18;
  const cosH = a => (sin(a) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec));
  const H = a => Math.acos(Math.max(-1, Math.min(1, cosH(a)))) / R / 15;
  const asrAlt = Math.atan(1 / ((+opt.asr === 2 ? 2 : 1) + Math.tan(Math.abs(lat - dec) * R))) / R;
  const rise = noon - H(-.833), set = noon + H(-.833), night = 24 - (set - rise);
  // في خطوط العرض العالية قد لا تبلغ الشمس الزاوية، فيُستعمل سُبع الليل
  const twilight = a => cosH(-a) < -1 ? night / 7 : null;
  const f7 = twilight(me.fajr), i7 = me.ishaMin ? null : twilight(me.isha);
  const t = {
    fajr: f7 != null ? rise - f7 : noon - H(-me.fajr),
    rise,
    dhuhr: noon + 1 / 60,
    asr: noon + H(asrAlt),
    maghrib: set,
    isha: me.ishaMin ? set + me.ishaMin / 60 : i7 != null ? set + i7 : noon + H(-me.isha)
  };
  const off = opt.off || {};
  for (const x in t) t[x] = Math.round(t[x] * 60 + (+off[x] || 0));
  t.altitude = m => Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos((m / 60 - noon) * 15)) / R;
  return t;
}

/** لحظة الصلاة المطلقة بالميلي ثانية */
export const instant = (k, minutes) => toDate(k).getTime() + (minutes - 720) * 60000;
