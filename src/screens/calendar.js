/* التقويم: شهر، وأسبوع، وقائمة القادم. النوع يُعرف بالرسم لا باللون. */
import { t } from '../i18n/index.js';
import { add, diff, hm, monthDays, nowMinutes, today, toDate, weekday } from '../lib/dates.js';
import { dayItems, minutes, monthGrid, TYPES, weekOf } from '../lib/calendar.js';
import { fasting, hijri, occasion } from '../lib/hijri.js';
import { PRAYERS, times } from '../lib/prayer.js';
import { pct } from '../lib/stats.js';
import { all, cfg, day, ui } from '../state.js';
import { GROUPS, habitsIn, isDone } from '../habits.js';
import { prayerName } from '../alarms.js';
import { btn, h, head, nice, none, onTime, rel, reviewRow, taskRow } from '../ui/parts.js';
import { icon } from '../ui/art.js';
import { place } from '../ui/sky.js';

const MODES = ['month', 'week', 'next'];
const first = () => +(cfg().week ?? 1);
export const hijriOf = k => hijri(k, cfg().hijri);
const hijriText = x => x ? `${x.d} ${t.hijri[x.m - 1]} ${x.y}` : '';
const shown = c => !(cfg().hide || {})[c];
const data = () => Object.fromEntries(TYPES.map(c => [c, shown(c) ? all(c) : []]));
const count = x => TYPES.reduce((n, c) => n + x[c].length, 0);
const isExam = x => x.kind === 'exam';
const finished = (c, x) => c === 'tasks' && x.st === 2 || c === 'content' && +x.st === 3;

/* خلية يوم: علامات صغيرة في الهاتف، وعناوين حين يتسع المكان */
function cell(k, d, ym) {
  const x = dayItems(d, k), hj = hijriOf(k), oc = occasion(hj), n = count(x), sel = k === ui.cal.day;
  const list = TYPES.flatMap(c => x[c].map(i => [c, i])), exam = x.events.some(isExam);
  const label = `${t.days[weekday(k)]} ${nice(k)}${oc ? '، ' + t.occasions[oc] : ''}، ${n ? t.cal.items(n) : t.cal.free}`;
  return `<button class="cell${k.slice(0, 7) !== ym ? ' out' : ''}${k === today() ? ' now' : ''}${sel ? ' sel' : ''}${exam ? ' exam' : ''}${oc ? ' hol' : ''}" data-a="calDay" data-id="${k}" aria-pressed="${sel}" aria-label="${label}">
<span class="nums"><b class="num">${toDate(k).getDate()}</b>${hj ? `<small class="num">${hj.d}</small>` : ''}</span>${oc ? `<span class="occ">${t.occasions[oc]}</span>` : ''}
<span class="marks">${TYPES.filter(c => x[c].length).map(c => icon(c === 'events' && exam ? 'exam' : c)).join('')}</span>
<span class="names">${list.slice(0, 3).map(([c, i]) => `<span class="${finished(c, i) ? 'done' : ''}">${icon(isExam(i) ? 'exam' : c)}<span>${h(i.title)}</span></span>`).join('')}${n > 3 ? `<span class="dim">${t.cal.more(n - 3)}</span>` : ''}</span></button>`;
}

function month(d) {
  const ym = ui.cal.day.slice(0, 7), grid = monthGrid(ym, first());
  return `<div class="cal" role="group" aria-label="${t.cal.grid}">${grid.slice(0, 7).map(k => `<span class="dn">${t.daysShort[weekday(k)]}</span>`).join('')}${grid.map(k => cell(k, d, ym)).join('')}</div>`;
}

export const eventRow = (e, k) => {
  const past = k < today() || k === today() && (minutes(e.to) ?? minutes(e.from) ?? 1440) < nowMinutes();
  return `<button class="ev ${isExam(e) ? 'exam' : ''} ${past ? 'past' : ''}" data-a="edit" data-c="events" data-id="${h(e.id)}"><span class="tm num">${h(e.from || '')}${e.to ? `<small>${h(e.to)}</small>` : ''}</span><span class="grow"><b>${h(e.title)}</b><small>${[isExam(e) ? t.eventKinds.exam : '', e.place && h(e.place), Array.isArray(e.days) && e.days.length && !e.date ? t.cal.weekly : ''].filter(Boolean).join('، ')}</small></span>${icon(isExam(e) ? 'exam' : 'events')}</button>`;
};
const contentRow = c => `<div class="item">${icon('content')}<button class="t ${+c.st === 3 ? 'done' : ''}" data-a="edit" data-c="content" data-id="${h(c.id)}">${h(c.title)}<small>${t.stages[+c.st] || t.stages[0]}</small></button></div>`;
const loose = x => x.tasks.map(taskRow).join('') + x.reviews.map(reviewRow).join('') + x.content.map(contentRow).join('');

/* يوم واحد: المواعيد والصلوات بترتيب الوقت، ثم ما لا وقت له */
function dayPanel(d) {
  const k = ui.cal.day, x = dayItems(d, k), hj = hijriOf(k), oc = occasion(hj), fast = fasting(k, hj), p = place();
  const pr = !(cfg().hide || {}).prayers && p ? PRAYERS.map(id => ({ id, at: times(k, p, cfg())[id] })) : [];
  const line = [...x.events.map(e => [minutes(e.from) ?? 0, eventRow(e, k)]), ...pr.map(q => [q.at, `<div class="pl"><span class="num">${hm(q.at)}</span><span>${prayerName(q.id, k)}</span></div>`])].sort((a, b) => a[0] - b[0]).map(q => q[1]).join('');
  const items = GROUPS.flatMap(habitsIn), habits = items.filter(i => isDone(i.id, k)).length;
  const note = [oc && t.occasions[oc], fast && fast !== oc && t.cal.fast(t.fasting[fast])].filter(Boolean).join('، ');
  return `<section class="card day"><div class="row"><div class="grow"><h2>${t.days[weekday(k)]} ${nice(k)}</h2><p class="dim sm">${[hijriText(hj), Math.abs(diff(k, today())) < 2 ? rel(k) : diff(k, today()) > 0 ? t.cal.inDays(diff(k, today())) : ''].filter(Boolean).join('، ')}</p></div>${btn('calAdd', t.c.add, '', 'pri')}</div>
${note ? `<p class="note">${note}</p>` : ''}${line ? `<div class="tl">${line}</div>` : ''}${loose(x) || (x.events.length ? '' : none(t.cal.nothing))}
${k <= today() && items.length ? `<div class="log"><span>${t.cal.log}</span><b class="num">${t.prayers5} ${onTime(k)}/5</b><b class="num">${t.cal.habits} ${habits}/${items.length}</b><div class="meter grow"><i style="width:${pct(habits + onTime(k), items.length + 5)}%"></i></div></div>` : ''}</section>`;
}

const group = (k, d) => {
  const x = dayItems(d, k), hj = hijriOf(k), oc = occasion(hj);
  return `<section class="dg ${k === today() ? 'now' : ''}"><button class="dh" data-a="calOpen" data-id="${k}" aria-label="${t.cal.open(nice(k))}"><b class="num">${toDate(k).getDate()}</b><span>${t.daysShort[weekday(k)]}</span></button><div class="grow">${oc ? `<p class="note">${t.occasions[oc]}</p>` : ''}${x.events.map(e => eventRow(e, k)).join('')}${loose(x) || (x.events.length || oc ? '' : `<p class="dim sm free">${t.cal.free}</p>`)}</div></section>`;
};

export function calendarScreen() {
  const { mode, day: sel } = ui.cal, d = data(), [Y, M] = sel.split('-').map(Number), k = today();
  let title = `${t.months[M - 1]} ${Y}`, sub = '', body;
  if (mode === 'month') {
    const ds = monthDays(sel.slice(0, 7)), a = hijriOf(ds[0]), b = hijriOf(ds.at(-1));
    if (a) sub = a.m === b.m ? `${t.hijri[a.m - 1]} ${a.y}` : `${t.hijri[a.m - 1]} – ${t.hijri[b.m - 1]} ${b.y}`;
    body = `<div class="calw">${month(d)}${dayPanel(d)}</div>`;
  } else if (mode === 'week') {
    const w = weekOf(sel, first());
    title = `${w[0].slice(0, 7) === w[6].slice(0, 7) ? toDate(w[0]).getDate() : nice(w[0])} – ${nice(w[6])}`;
    body = `<div class="days">${w.map(x => group(x, d)).join('')}</div>`;
  } else {
    const ds = Array.from({ length: 30 }, (_, i) => add(k, i)).filter(x => count(dayItems(d, x)) || occasion(hijriOf(x)));
    title = t.cal.next;
    body = ds.length ? `<div class="days">${ds.map(x => group(x, d)).join('')}</div>` : none(t.cal.emptyNext);
  }
  const exams = all('events').filter(e => isExam(e) && e.date >= k).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  return head(t.nav.calendar, `<div class="seg" role="group">${MODES.map(m => `<button data-a="calMode" data-id="${m}" aria-pressed="${m === mode}">${t.cal.modes[m]}</button>`).join('')}</div>`) +
    `<div class="calh"><div class="grow"><h2>${title}</h2>${sub ? `<p class="dim sm">${sub}</p>` : ''}</div>${mode === 'next' ? '' : btn('calMove', t.c.prev, 'data-v="-1"') + btn('calToday', t.today) + btn('calMove', t.c.next, 'data-v="1"')}</div>
${exams.length ? `<div class="exams">${exams.map(e => `<button data-a="calOpen" data-id="${h(e.date)}">${icon('exam')}<span>${h(e.title)}</span><b>${rel(e.date) === nice(e.date) ? t.cal.inDays(diff(e.date, k)) : rel(e.date)}</b></button>`).join('')}</div>` : ''}
<div class="chips" role="group" aria-label="${t.cal.show}">${[...TYPES, 'prayers'].map(c => { const on = !(cfg().hide || {})[c]; return `<button data-a="calHide" data-id="${c}" class="${on ? 'on' : ''}" aria-pressed="${on}">${icon(c === 'prayers' ? 'prayer' : c)}${t.cal.types[c]}</button>`; }).join('')}</div>${body}${mode === 'month' ? `<p class="dim sm" style="margin-top:14px">${t.cal.approx}</p>` : ''}`;
}
