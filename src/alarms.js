/* تنبيهات الصلاة: نحسب ستين يومًا قادمًا ونسلّمها للجانب الأصلي، وهو يجدولها ويعيدها بعد إعادة التشغيل. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { add, hm, today, weekday } from './lib/dates.js';
import { instant, PRAYERS, times } from './lib/prayer.js';
import { placeOf } from './lib/cities.js';
import { t } from './i18n/index.js';
import { cfg, draw, toast, ui } from './state.js';

export const native = Capacitor.isNativePlatform();
export const Native = registerPlugin('HayatiAlarms');
const DAYS = 60;

export const prayerName = (p, k) => p === 'dhuhr' && weekday(k) === 5 ? t.prayers.friday : t.prayers[p];

export function planAlarms(c, from = today(), now = Date.now()) {
  const place = placeOf(c, ''), on = PRAYERS.filter(p => (c.ntf || {})[p]);
  if (!place || !on.length) return [];
  const items = [];
  for (let i = 0; i < DAYS; i++) {
    const k = add(from, i), tm = times(k, place, c);
    for (const p of on) {
      const at = instant(k, tm[p]), name = prayerName(p, k);
      if (at > now) items.push({ at, title: name, body: t.alarms.body(name, hm(tm[p])) });
    }
  }
  items.push({ at: instant(add(from, DAYS), 600), title: t.alarms.renewTitle, body: t.alarms.renewBody });
  return items.sort((a, b) => a.at - b.at);
}

export async function refreshStatus() {
  if (!native) return;
  try {
    const s = await Native.status();
    if (JSON.stringify(s) !== JSON.stringify(ui.alarms)) { ui.alarms = s; draw(); }
  } catch { /* تبقى الحالة السابقة */ }
}

let last = '';
export async function syncAlarms() {
  if (!native) return;
  const items = planAlarms(cfg()), sig = JSON.stringify(items);
  if (sig !== last) try {
    await Native.set({ items, channel: t.alarms.channel });
    last = sig;
  } catch { if (items.length) toast(t.alarms.failed); }
}
