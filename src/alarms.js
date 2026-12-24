/* تنبيهات الصلاة: نحسب ستين يومًا قادمًا ونسلّمها للجانب الأصلي، وهو يجدولها ويعيدها بعد إعادة التشغيل. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { add, hm, today, weekday } from './lib/dates.js';
import { instant, PRAYERS, times } from './lib/prayer.js';
import { placeOf } from './lib/cities.js';
import { t } from './i18n/index.js';
import { eventOn, minutes } from './lib/calendar.js';
import { all, cfg, draw, toast, ui } from './state.js';

export const native = Capacitor.isNativePlatform();
export const Native = registerPlugin('HayatiAlarms');
const DAYS = 60;

export const prayerName = (p, k) => p === 'dhuhr' && weekday(k) === 5 ? t.prayers.friday : t.prayers[p];

/** معرّف ثابت لإشعار الموعد. الصلوات كلها بالمعرّف 1، فيحل الجديد محل القديم. */
const noteId = s => { let n = 0; for (const x of s) n = (n * 31 + x.charCodeAt(0)) >>> 0; return 10 + n % 1e9; };

export function planAlarms(c, from = today(), now = Date.now(), events = []) {
  const place = placeOf(c, ''), on = place ? PRAYERS.filter(p => (c.ntf || {})[p]) : [], end = add(from, DAYS);
  const timed = events.filter(e => e.remind && minutes(e.from) !== null), items = [];
  if (!on.length && !timed.length) return [];
  for (let i = 0; i < DAYS; i++) {
    const k = add(from, i), tm = on.length && times(k, place, c);
    for (const e of timed) if (eventOn(e, k)) {
      const m = minutes(e.from), at = instant(k, m) - e.remind * 60000;
      if (at > now) items.push({ at, title: e.title, body: t.alarms.event(+e.remind, e.from, e.place), id: noteId(e.id + k), event: true });
    }
    for (const p of on) {
      const at = instant(k, tm[p]), name = prayerName(p, k);
      if (at > now) items.push({ at, title: name, body: t.alarms.body(name, hm(tm[p])) });
    }
  }
  // لا حاجة إلى التجديد إن انتهت كل المواعيد قبل نهاية المدة
  if (on.length || timed.some(e => e.date ? e.date >= end : !e.until || e.until >= end)) items.push({ at: instant(end, 600), title: t.alarms.renewTitle, body: t.alarms.renewBody });
  return items.sort((a, b) => a.at - b.at);
}

export async function refreshStatus() {
  if (!native) return;
  try {
    const s = await Native.status();
    if (JSON.stringify(s) !== JSON.stringify(ui.alarms)) { ui.alarms = s; draw(); }
  } catch { /* تبقى الحالة السابقة */ }
}

/** يطلب صلاحية الإشعارات عند الحاجة. @returns false إن تعذر الطلب نفسه */
export async function askForAlarms() {
  if (!native) { toast(t.alarms.web); return false; }
  try { ui.alarms = await Native.ask(); } catch { toast(t.alarms.failed); return false; }
  if (!ui.alarms.enabled) toast(t.alarms.denied);
  draw();
  return true;
}

let last = '';
export async function syncAlarms() {
  if (!native) return;
  const items = planAlarms(cfg(), undefined, undefined, all('events')), sig = JSON.stringify(items);
  if (sig !== last) try {
    await Native.set({ items, channel: t.alarms.channel, events: t.alarms.events });
    last = sig;
  } catch { if (items.length) toast(t.alarms.failed); }
}
