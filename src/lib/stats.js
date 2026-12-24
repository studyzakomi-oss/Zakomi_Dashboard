/* حسابات خالصة: السلاسل والنسب والتتبع الشهري */
import { add, monthDays } from './dates.js';

export const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;

/** عدد الأيام المتتالية حتى اليوم. اليوم غير المكتمل لا يكسر السلسلة. */
export function streak(done, today) {
  let n = 0, k = today;
  if (!done(k)) k = add(k, -1);
  while (done(k) && n < 999) { n++; k = add(k, -1); }
  return n;
}

/**
 * @param items [{name, on: dayKey => 0 | 1 | 2}]، ولا يُحسب إلا 1 (2 = صلاة متأخرة)
 */
export function monthStats(ym, items, today) {
  const days = monthDays(ym), n = days.length;
  const weeks = Array.from({ length: Math.ceil(n / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const count = (x, ds) => ds.filter(d => x.on(d) === 1).length;
  const sum = ds => items.reduce((a, x) => a + count(x, ds), 0);
  const required = items.length * n, done = sum(days);
  return {
    days, weeks, required, done,
    left: required - done,
    percent: required ? done / required * 100 : 0,
    weekPercent: weeks.map(w => pct(sum(w), items.length * w.length)),
    past: days.filter(d => d <= today).length,
    ranked: items.map(x => ({ ...x, count: count(x, days) })).sort((a, b) => b.count - a.count)
  };
}

/** المعدل الموزون بالمعاملات، أو null دون علامات */
export function weightedAverage(subjects) {
  const g = subjects.filter(x => x.avg !== '' && x.avg != null && Number.isFinite(+x.avg));
  const c = g.reduce((a, x) => a + (+x.coef || 1), 0);
  return c ? g.reduce((a, x) => a + x.avg * (+x.coef || 1), 0) / c : null;
}

const STEP = [1, 3, 7, 14, 30, 60];
/** المراجعة المتباعدة: الإتقان يُبعد الموعد، والضعف يعيده إلى الغد */
export function nextReview(step, mastered, today) {
  const s = +step || 0;
  return { step: mastered ? s + 1 : 0, next: add(today, mastered ? STEP[Math.min(s, 5)] : 1), last: today };
}
