/*
 * الاقتراحات: قواعد بسيطة تعمل على الجهاز وحده، دون ذكاء اصطناعي ولا إنترنت.
 * كل قاعدة تعيد {id, args, action, data, pose, expr, hold} أو لا شيء. الترتيب هو الأولوية.
 * النص في i18n (tips)، والفعل في ui/actions.js. hold عدد الأيام التي يختفي فيها الاقتراح عند صرفه.
 */
import { add, diff, hm, lastDays, weekday } from './dates.js';
import { streak } from './stats.js';
import { eventsOn, eventSpan, freeSlots } from './calendar.js';
import { fasting } from './hijri.js';

const DAY_MAX = 5;
const isTask = x => x.kind !== 'chapter';
const done = (c, id, k) => !!((c.days[k] || {}).habits || {})[id];

const RULES = [
  c => { // صلاة بعد قليل
    const p = c.tm && ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].find(x => c.tm[x] > c.now && c.tm[x] - c.now <= 15);
    return p && { id: 'prayer', key: p, args: [p, c.tm[p] - c.now], action: 'go', data: { id: 'prayer' }, pose: 'point' };
  },
  c => { // امتحان خلال أسبوع
    const x = c.events.filter(e => e.kind === 'exam' && e.date >= c.k && diff(e.date, c.k) <= 7).sort((a, b) => a.date.localeCompare(b.date))[0];
    if (!x || x.date === c.k && eventSpan(x)?.[0] <= c.now) return;
    const ready = c.tasks.some(t => t.due === c.k && t.exam === x.id);
    return { id: x.date === c.k ? 'examToday' : 'exam', key: x.id, args: [x.title, diff(x.date, c.k)], ...(ready || x.date === c.k ? {} : { action: 'examTask', data: { id: x.id } }), pose: x.date === c.k ? 'cheer' : 'think', expr: x.date === c.k ? 'excited' : 'think' };
  },
  c => { // متأخرات: توزيعها على الأيام الأخف
    const n = c.open.filter(x => x.due && x.due < c.k).length;
    return n && { id: 'late', args: [n], action: 'spreadLate', pose: 'oops', expr: 'surprised' };
  },
  c => { // يوم مزدحم
    const x = c.open.filter(t => t.due === c.k), movable = x.filter(t => t.pri !== 'high');
    return x.length > DAY_MAX && movable.length && { id: 'busy', args: [x.length, Math.min(movable.length, x.length - DAY_MAX)], action: 'lighten', pose: 'think', expr: 'think' };
  },
  c => { // أذكار الصباح والمساء في وقتها
    if (!c.tm) return;
    const id = c.now >= c.tm.fajr && c.now < c.tm.dhuhr ? 'am' : c.now >= c.tm.asr && c.now < c.tm.isha ? 'pm' : null;
    return id && c.habits.some(x => x.id === id) && !done(c, id, c.k) && { id: 'adhkar', key: id, args: [id], action: 'go', data: { id: 'adhkar' }, pose: 'present' };
  },
  c => weekday(c.k) === 5 && c.tm && c.now >= c.tm.fajr && c.now < c.tm.maghrib && { id: 'friday', args: [], action: 'go', data: { id: 'quran' }, pose: 'present', expr: 'happy' },
  c => { const n = c.reviews.filter(r => r.next <= c.k).length; return n && { id: 'reviews', args: [n], action: 'go', data: { id: c.reviews.some(r => r.next <= c.k && r.kind === 'lesson') ? 'study' : 'quran' }, pose: 'point' }; },
  c => { // سلسلة على وشك الانقطاع
    if (c.now < 17 * 60) return;
    const x = c.habits.filter(h => !done(c, h.id, c.k)).map(h => ({ ...h, n: streak(d => done(c, h.id, d), c.k) })).sort((a, b) => b.n - a.n)[0];
    return x && x.n >= 3 && { id: 'streak', key: x.id, args: [x.name, x.n], action: 'habit', data: { id: x.id, d: c.k }, pose: 'cheer' };
  },
  c => { // وقت فارغ لأهم مهمة
    const todo = c.open.filter(x => x.due && x.due <= c.k).sort((a, b) => (b.pri === 'high') - (a.pri === 'high') || a.due.localeCompare(b.due))[0];
    if (!todo || !c.tm || c.events.some(e => e.task === todo.id && e.date === c.k)) return;
    const busy = eventsOn(c.events, c.k).map(eventSpan).filter(Boolean);
    for (const p of ['dhuhr', 'asr', 'maghrib', 'isha']) busy.push([c.tm[p], c.tm[p] + 20]);
    const s = freeSlots(busy, Math.max(Math.ceil(c.now / 15) * 15, c.tm.rise), 22 * 60)[0];
    return s && { id: 'slot', key: todo.id, args: [todo.title, hm(s[0]), hm(s[1]), s[1] - s[0]], action: 'book', data: { id: todo.id, from: hm(s[0]), to: hm(Math.min(s[1], s[0] + 60)) }, pose: 'point' };
  },
  c => { // صيام الغد
    if (c.now < 15 * 60) return;
    const d = add(c.k, 1), why = fasting(d, c.hijri(d));
    return why && !c.tasks.some(t => t.due === d && t.fast) && { id: 'fast', args: [why], action: 'fastTask', data: { d }, pose: 'present' };
  },
  c => { // نشر قريب ولم يكتمل
    const x = c.content.filter(v => v.date >= c.k && diff(v.date, c.k) <= 2 && +v.st !== 3).sort((a, b) => a.date.localeCompare(b.date))[0];
    return x && { id: 'publish', key: x.id, args: [x.title, diff(x.date, c.k)], action: 'edit', data: { c: 'content', id: x.id }, pose: 'point' };
  },
  c => { // فكرة تنتظر منذ أسبوع دون نشر
    const order = [2, 1, 4, 0], x = c.content.filter(v => +v.st !== 3 && !(v.date >= c.k)).sort((a, b) => order.indexOf(+a.st || 0) - order.indexOf(+b.st || 0))[0];
    return x && !c.content.some(v => +v.st === 3 && v.date && v.date <= c.k && diff(c.k, v.date) < 7) && { id: 'idea', key: x.id, hold: 3, args: [x.title], action: 'edit', data: { c: 'content', id: x.id }, pose: 'think', expr: 'think' };
  },
  c => c.now >= 21 * 60 && !(c.days[c.k] || {}).journal && { id: 'journal', args: [], action: 'go', data: { id: 'habits' }, pose: 'wave' },
  c => { // نسخة احتياطية
    const used = Object.keys(c.days).length >= 7;
    return used && (!c.exported || diff(c.k, c.exported) >= 14) && { id: 'backup', hold: 3, args: [c.exported ? diff(c.k, c.exported) : 0], action: 'exportShare', pose: 'shrug', expr: 'surprised' };
  },
  c => { // عنصر مهمل
    const ks = lastDays(14, c.k).filter(d => Object.values((c.days[d] || {}).habits || {}).some(Boolean));
    const x = ks.length >= 7 && c.habits.find(h => !ks.some(d => done(c, h.id, d)) && Object.keys(c.days).some(d => done(c, h.id, d))); // المضاف حديثًا ليس مهملًا
    return x && { id: 'neglect', key: x.id, hold: 14, args: [x.name], action: 'habitOn', data: { id: x.id }, pose: 'shrug', expr: 'think' };
  },
  c => { // مادة دون هدفها
    const gap = s => (s.target - s.avg) * (+s.coef || 1);
    const x = c.subjects.filter(s => s.avg !== '' && s.avg != null && +s.target > +s.avg).sort((a, b) => gap(b) - gap(a))[0];
    return x && { id: 'subject', key: x.id, hold: 7, args: [x.name, +x.avg, +x.target], action: 'go', data: { id: 'study' }, pose: 'point' };
  }
];

/**
 * @param c {k, now, tm, days, habits, tasks, events, reviews, content, subjects, hijri, exported, hidden}
 *   hidden: {معرّف الاقتراح: آخر يوم يبقى فيه مخفيًا}
 */
export function tips(c) {
  const ctx = { ...c, open: c.tasks.filter(x => isTask(x) && x.st !== 2) };
  return RULES.map(r => r(ctx)).filter(Boolean)
    .map(x => ({ expr: 'happy', hold: 1, data: {}, ...x, tid: x.id + (x.key ? '.' + x.key : '') }))
    .filter(x => !((c.hidden || {})[x.tid] >= c.k));
}
export { DAY_MAX };
