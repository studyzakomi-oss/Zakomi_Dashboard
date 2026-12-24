/* التاريخ الهجري التقديري (تقويم أم القرى) من مكتبة النظام، دون إنترنت. الرؤية قد تختلف يومًا، فيُضبط الفرق من الإعدادات. */
import { add, weekday } from './dates.js';

let format;
try {
  format = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
  if (format.resolvedOptions().calendar !== 'islamic-umalqura') format = null;
} catch { format = null; }

/** @returns {{d, m, y}} أو null إن لم يدعم الجهاز هذا التقويم */
export function hijri(k, shift = 0) {
  if (!format) return null;
  const o = {};
  for (const p of format.formatToParts(new Date(add(k, Math.max(-2, Math.min(2, +shift || 0))) + 'T12:00:00Z'))) o[p.type] = +p.value;
  return { d: o.day, m: o.month, y: o.year };
}

const OCCASIONS = { '1/1': 'newYear', '9/1': 'tasua', '10/1': 'ashura', '1/9': 'ramadan', '21/9': 'lastTen', '1/10': 'fitr', '9/12': 'arafah', '10/12': 'adha' };
export const occasion = h => h && OCCASIONS[h.d + '/' + h.m] || null;

/** سبب استحباب الصيام في هذا اليوم، أو null. لا يقترح شيئًا في رمضان ولا في العيدين وأيام التشريق. */
export function fasting(k, h) {
  if (!h || h.m === 9 || h.m === 10 && h.d === 1 || h.m === 12 && h.d >= 10 && h.d <= 13) return null;
  const o = occasion(h);
  if (o === 'arafah' || o === 'ashura' || o === 'tasua') return o;
  if (h.d >= 13 && h.d <= 15) return 'white';
  return { 1: 'monday', 4: 'thursday' }[weekday(k)] || null;
}
