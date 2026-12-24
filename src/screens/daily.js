/* اليوم، والصلاة، والأذكار، والقرآن، والروتين، وتطوير الذات */
import { t } from '../i18n/index.js';
import { lastDays, today, toDate, weekday } from '../lib/dates.js';
import { PRAYERS } from '../lib/prayer.js';
import { all, cfg, day, ui } from '../state.js';
import { GROUPS, habitsIn, isDone } from '../habits.js';
import { native } from '../alarms.js';
import { btn, byDue, byNext, checklist, dueReviews, goals, h, head, isTask, nf, nice, none, pill, reviewRow, rings, sec, stepper, taskRow, toggle, weekSum } from '../ui/parts.js';
import { prayers } from '../ui/sky.js';
import { face } from '../ui/art.js';
import { coach } from '../ui/coach.js';
import { eventsOn } from '../lib/calendar.js';
import { eventRow } from './calendar.js';

export function alarmsCard() {
  const on = cfg().ntf || {}, any = PRAYERS.some(p => on[p]) || all('events').some(e => e.remind), st = ui.alarms;
  const warn = !native ? `<p class="dim sm">${t.alarms.web}</p>`
    : any && st && !st.enabled ? `<div class="warn">${t.alarms.denied}<br>${btn('openNotify', t.alarms.openNotify, '', '')}</div>`
      : any && st && !st.exact ? `<div class="warn">${t.alarms.inexact}<br>${btn('openExact', t.alarms.openExact, '', '')}</div>` : '';
  return sec(t.alarms.title, `<div class="card">${warn}${PRAYERS.map(p => `<div class="item"><span class="t">${t.prayers[p]}</span>${toggle('alarm', p, on[p], t.alarms.on(t.prayers[p]))}</div>`).join('')}<p class="dim sm" style="margin-top:10px">${t.alarms.hint}</p></div>`);
}

export function todayScreen() {
  const k = today(), reviews = dueReviews(), groups = GROUPS.filter(g => habitsIn(g).length), events = eventsOn(all('events'), k);
  const tasks = all('tasks').filter(isTask).filter(x => x.st !== 2 && x.due && x.due <= k || x.st === 2 && x.doneAt === k).sort((a, b) => (a.st === 2) - (b.st === 2) || byDue(a, b));
  return head(`${t.days[weekday(k)]} ${nice(k)}`, btn('new', t.home.newTask, 'data-c="tasks"', 'pri')) + coach() +
    `<div class="cols"><div class="col">${prayers()}${sec(t.home.list, groups.length ? `<div class="grp">${groups.map(g => { const x = habitsIn(g); return `<h3>${t.groups[g]} <span class="num">${x.filter(i => isDone(i.id, k)).length}/${x.length}</span></h3><div class="pills">${x.map(i => pill(i, k)).join('')}</div>`; }).join('')}</div>` : none(t.home.noHabits) + btn('go', t.home.manage, 'data-id="settings"'), btn('go', t.home.track, 'data-id="track"', ''))}</div>
<div class="col">${sec(t.home.events, events.map(e => eventRow(e, k)).join('') || none(t.home.noEvents), btn('go', t.nav.calendar, 'data-id="calendar"', '') + btn('new', t.c.add, 'data-c="events"'))}${sec(t.home.tasks, tasks.length ? tasks.map(taskRow).join('') : none(t.home.noTasks), btn('go', t.home.allTasks, 'data-id="tasks"', ''))}${sec(t.home.reviews, reviews.length ? reviews.slice(0, 6).map(reviewRow).join('') : none(all('reviews').length ? t.home.noReviews : t.home.firstReview), btn('new', t.c.add, 'data-c="reviews"'))}${goals()}</div></div>`;
}

export function prayerScreen() {
  const w = lastDays(7);
  return head(t.nav.prayer, btn('times', t.prayer.settings)) + `<div class="cols"><div class="col">${prayers()}<p class="dim sm" style="margin-top:-16px">${t.prayer.approx}</p>${sec(t.prayer.last7, `<table class="tb"><tr><th></th>${w.map(k => `<th class="num">${toDate(k).getDate()}</th>`).join('')}</tr>${PRAYERS.map(p => `<tr><td>${t.prayers[p]}</td>${w.map(k => { const v = (day(k).prayers || {})[p], s = v === 1 || v === 2 ? v : 0; return `<td><button class="dot s${s}" data-a="pray" data-id="${p}" data-d="${k}" aria-label="${t.prayers[p]} ${nice(k)}: ${t.prayer.long[s]}"></button></td>`; }).join('')}</tr>`).join('')}</table><p class="dim sm">${t.prayer.legend}</p>`)}${checklist('sunnah', t.prayer.extra)}</div>
<div class="col">${alarmsCard()}${goals()}</div></div>`;
}

export const adhkarScreen = () => head(t.nav.adhkar) + rings('adhkar') + checklist('adhkar');
export const devScreen = () => head(t.nav.dev) + rings('dev') + checklist('dev');

export const quranScreen = () => head(t.nav.quran) + rings('quran') + `<div class="cols"><div>${checklist('quran')}</div><div class="col">${sec(t.quran.reviews, all('reviews').filter(r => r.kind === 'quran').sort(byNext).map(reviewRow).join('') || none(t.quran.none), btn('new', t.c.add, 'data-c="reviews" data-kind="quran"'))}${sec(t.quran.pages, stepper(t.quran.page, 'pages', day(today()).pages, t.quran.unit, 1) + `<p class="dim sm">${t.quran.week(nf(weekSum('pages')))}</p>`)}</div></div>`;

export function habitsScreen() {
  const d = day(ui.day);
  return head(t.nav.habits) + rings('routine') + `<div class="cols"><div>${checklist('routine')}</div><div>${sec(t.routine.journal, `<div class="moods" role="group" aria-label="${t.routine.mood}">${t.moods.map((m, i) => `<button data-a="mood" data-v="${i + 1}" aria-pressed="${d.mood === i + 1}" aria-label="${m}">${face(i)}</button>`).join('')}</div><button class="jr ${d.journal ? '' : 'dim'}" data-a="journal">${d.journal ? h(d.journal) : t.routine.write}</button>`, `<span class="dim">${t.moods[d.mood - 1] || ''}</span>`)}</div></div>`;
}
