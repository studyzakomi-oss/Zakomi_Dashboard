/* التقويم: يجمع المواعيد والمهام والمراجعة والمحتوى في أيامها. حسابات خالصة دون واجهة. */
import { add, monthDays, toDate, weekday } from './dates.js';

export const TYPES = ['events', 'tasks', 'reviews', 'content'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const minutes = s => TIME.test(s || '') ? +s.slice(0, 2) * 60 + +s.slice(3) : null;

/** @param first أول أيام الأسبوع: 0 الأحد، 1 الاثنين، 6 السبت */
export const weekStart = (k, first = 1) => add(k, -((weekday(k) - first + 7) % 7));
export const weekOf = (k, first) => { const s = weekStart(k, first); return Array.from({ length: 7 }, (_, i) => add(s, i)); };
/** أسابيع كاملة تغطي الشهر */
export function monthGrid(ym, first) {
  const days = monthDays(ym), out = [], end = days.at(-1);
  for (let k = weekStart(days[0], first); k <= end; k = add(k, 1)) out.push(k);
  while (out.length % 7) out.push(add(out.at(-1), 1));
  return out;
}
/** اليوم نفسه من شهر آخر، أو آخر أيامه إن كان أقصر */
export const sameDayIn = (k, ym) => { const d = monthDays(ym); return d[Math.min(d.length, toDate(k).getDate()) - 1]; };

/** الموعد إما في تاريخ واحد، أو يتكرر أسبوعيًا في days حتى until */
export const eventOn = (e, k) => e.date ? e.date === k : Array.isArray(e.days) && e.days.map(Number).includes(weekday(k)) && !(e.until && k > e.until);
const byTime = (a, b) => (minutes(a.from) ?? -1) - (minutes(b.from) ?? -1);
export const eventsOn = (events, k) => events.filter(e => eventOn(e, k)).sort(byTime);

/** كل ما يقع في يوم واحد. kind: chapter ليست مهمة، فلا تظهر إلا إن كان لها تاريخ. */
export function dayItems({ events = [], tasks = [], reviews = [], content = [] }, k) {
  return {
    events: eventsOn(events, k),
    tasks: tasks.filter(x => x.due === k).sort((a, b) => (a.st === 2) - (b.st === 2) || (b.pri === 'high') - (a.pri === 'high')),
    reviews: reviews.filter(x => x.next === k),
    content: content.filter(x => x.date === k)
  };
}

/** الفترات الفارغة بين from وto (بالدقائق)، وbusy قائمة [بداية، نهاية] */
export function freeSlots(busy, from, to, least = 45) {
  const out = [];
  let at = from;
  for (const [a, b] of [...busy].sort((x, y) => x[0] - y[0])) {
    if (Math.min(a, to) - at >= least) out.push([at, Math.min(a, to)]);
    at = Math.max(at, b);
  }
  if (to - at >= least) out.push([at, to]);
  return out;
}
export const eventSpan = e => { const a = minutes(e.from), b = minutes(e.to); return a === null ? null : [a, b !== null && b > a ? b : a + 60]; };

/** يوزع المهام على أخف الأيام من from، المهمة أولًا. @returns {[id, day][]} */
export function spread(list, all, from, { days = 7, max = 3 } = {}) {
  const moving = new Set(list.map(x => x.id)), load = {};
  for (let i = 0; i < days; i++) load[add(from, i)] = 0;
  for (const x of all) if (x.st !== 2 && x.due in load && !moving.has(x.id)) load[x.due]++;
  const keys = Object.keys(load);
  return [...list].sort((a, b) => (b.pri === 'high') - (a.pri === 'high') || (a.due || '').localeCompare(b.due || '')).map(x => {
    const k = keys.find(d => load[d] < max) || keys.reduce((a, b) => load[b] < load[a] ? b : a);
    load[k]++;
    return [x.id, k];
  });
}
