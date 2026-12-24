/* أجزاء مشتركة بين الشاشات. كل دالة تعيد نص HTML، وكل نص من المستخدم يمر عبر h(). */
import { t } from '../i18n/index.js';
import { diff, lastDays, today, toDate, weekday } from '../lib/dates.js';
import { pct, streak } from '../lib/stats.js';
import { all, day, ui } from '../state.js';
import { habitsIn, isDone } from '../habits.js';
import { art, face } from './art.js';

export const $ = id => document.getElementById(id);
export const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nf = n => (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
export const nice = k => { const d = toDate(k); return d.getDate() + ' ' + t.months[d.getMonth()]; };
export const rel = k => { const n = diff(k, today()); return n === 0 ? t.today : n === 1 ? t.tomorrow : n === -1 ? t.yesterday : nice(k); };

export const AREA_COLOR = { study: '#8fb4d3', deen: '#93c29a', health: '#e6a0a8', money: '#dfc07f', review: '#b9a6dc', habits: '#8ecac3', cyber: '#7fc4b4', content: '#ee9c86', skills: '#a5b8ec', other: '#b5b2ad' };
export const area = a => Object.hasOwn(AREA_COLOR, a) ? a : 'other';

export const btn = (a, text, attrs = '', cls = 'b') => `<button class="${cls}" data-a="${a}" ${attrs}>${text}</button>`;
export const sec = (title, body, side = '') => `<section class="sec"><div class="row"><h2>${title}</h2>${side}</div>${body}</section>`;
export const head = (title, side = '') => `<div class="head"><h1>${title}</h1><div class="row wrap">${side}</div></div>`;
export const none = text => `<p class="empty">${text}</p>`;
export const tag = a => `<span class="tag" style="--c:${AREA_COLOR[area(a)]}">${t.areas[area(a)]}</span>`;
export const toggle = (a, id, on, label) => `<button class="sw" role="switch" data-a="${a}" data-id="${h(id)}" aria-checked="${!!on}" aria-label="${h(label)}"></button>`;

/* المهام */
export const isTask = x => x.kind !== 'chapter';
export const byDue = (a, b) => (a.pri === 'high' ? 0 : 1) - (b.pri === 'high' ? 0 : 1) || (a.due || '9').localeCompare(b.due || '9');
export const taskRow = x => {
  const late = x.due && x.due < today() && x.st !== 2;
  return `<div class="item"><button class="ck" data-a="taskDone" data-id="${h(x.id)}" aria-pressed="${x.st === 2}" aria-label="${t.task.complete}"></button><button class="t ${x.st === 2 ? 'done' : ''}" data-a="edit" data-c="tasks" data-id="${h(x.id)}">${h(x.title)}${x.due ? `<small ${late ? 'style="color:var(--bad)"' : ''}>${late ? t.task.late : ''}${rel(x.due)}</small>` : ''}</button>${x.pri === 'high' ? `<span class="tag" style="--c:#ee9c86">${t.task.high}</span>` : ''}${tag(x.area)}</div>`;
};

/* المراجعة المتباعدة */
export const byNext = (a, b) => a.next.localeCompare(b.next);
export const dueReviews = kind => all('reviews').filter(r => r.next <= today() && (!kind || r.kind === kind)).sort(byNext);
export const reviewRow = r => {
  const due = r.next <= today();
  return `<div class="item wrap"><button class="t" style="flex-basis:130px" data-a="edit" data-c="reviews" data-id="${h(r.id)}">${h(r.title)}<small>${r.group ? h(r.group) + '، ' : ''}${due ? (r.next < today() ? t.review.since(nice(r.next)) : t.review.due) : t.review.next(rel(r.next))}</small></button>${due ? btn('review', t.review.good, `data-id="${h(r.id)}" data-v="1"`) + btn('review', t.review.weak, `data-id="${h(r.id)}" data-v="0"`, '') : ''}</div>`;
};

/* الأهداف الثلاثة */
export const onTime = k => { const p = day(k).prayers || {}; return ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter(x => p[x] === 1).length; };
const GOALS = [
  ['prayers', k => onTime(k) / 5],
  ['quran', k => day(k).quran || isDone('wird', k) ? 1 : 0],
  ['lesson', k => day(k).lesson ? 1 : 0]
];
export const goals = () => `<div class="card">${GOALS.map(([id, f]) => `<div class="goal"><div><b>${t.goals[id]}</b><div class="dim sm">${t.streak(streak(k => f(k) >= 1, today()))}</div></div><strong class="num">${id === 'prayers' ? onTime(today()) + '/5' : f(today()) ? t.goals.done : t.goals.notDone}</strong><div class="wk" role="img" aria-label="${t.goals.week}">${lastDays(7).map(k => `<span><i style="width:${f(k) * 100}%"></i></span>`).join('')}</div></div>`).join('')}</div>`;

/* العناصر اليومية */
export const pill = (x, k) => { const on = isDone(x.id, k); return `<button data-a="habit" data-id="${h(x.id)}" data-d="${k}" aria-pressed="${on}"><i>${on ? '✓' : ''}</i>${h(x.name)}</button>`; };
const tile = (x, k) => {
  const [color, body] = art(x.icon), on = isDone(x.id, k), n = streak(d => isDone(x.id, d), today());
  return `<button class="tile" style="--k:${color}" data-a="habit" data-id="${h(x.id)}" data-d="${k}" aria-pressed="${on}"><span class="top"><i>${on ? '✓' : ''}</i>${n > 1 ? `<span class="num">${t.streakShort(n)}</span>` : ''}</span><svg class="art" viewBox="0 0 64 64" aria-hidden="true">${body}</svg><span>${h(x.name)}</span></button>`;
};
export const ring = v => `<svg class="ring" viewBox="0 0 48 48" role="img" aria-label="${v}%"><circle cx="24" cy="24" r="20"/>${v > 0 ? `<circle class="v" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="${v} 100"/>` : ''}<text x="24" y="28">${v}%</text></svg>`;
export const rings = g => {
  const items = habitsIn(g);
  return `<div class="rings">${lastDays(7).map(k => {
    const mood = [1, 2, 3, 4, 5].includes(day(k).mood) ? face(day(k).mood - 1) : '<svg class="fc"></svg>';
    return `<button data-a="day" data-id="${k}" class="${k === ui.day ? 'cur' : ''}" aria-pressed="${k === ui.day}" aria-label="${t.days[weekday(k)]} ${nice(k)}"><span>${t.daysShort[weekday(k)]}</span>${ring(pct(items.filter(x => isDone(x.id, k)).length, items.length))}${g === 'routine' ? mood : ''}</button>`;
  }).join('')}</div>`;
};
export const checklist = (g, title) => {
  const k = ui.day, items = habitsIn(g), n = items.filter(x => isDone(x.id, k)).length;
  return sec(`${title || rel(k)} <span class="dim num sm">${t.list.of(n, items.length)}</span>`,
    (items.length ? `<div class="tiles">${items.map(x => tile(x, k)).join('')}</div>` : none(t.list.none)) +
    (ui.editing ? `<div class="card" style="margin-top:14px">${items.map(x => `<div class="item"><span class="t">${h(x.name)}</span>${btn('edit', t.c.edit, `data-c="habits" data-id="${h(x.id)}"`)}</div>`).join('')}<div class="row wrap" style="margin-top:10px">${btn('new', t.list.add, `data-c="habits" data-group="${g}"`)}${btn('go', t.list.pick, 'data-id="settings"', '')}</div></div>` : ''),
    btn('editList', ui.editing ? t.list.finish : t.c.edit, '', ''));
};

/* عدّادات يومية */
export const stepper = (name, field, v, unit, step) => `<div class="item"><span class="t">${name}</span>${btn('step', '−', `data-id="${field}" data-v="${-step}" aria-label="${t.c.less(name)}"`)}<b class="num" style="min-width:72px;text-align:center">${nf(v)} ${unit}</b>${btn('step', '+', `data-id="${field}" data-v="${step}" aria-label="${t.c.more(name)}"`)}</div>`;
export const weekSum = f => lastDays(7).reduce((s, k) => s + (+day(k)[f] || 0), 0);
export const bars = f => {
  const ks = lastDays(7), m = Math.max(1, ...ks.map(k => +day(k)[f] || 0));
  return `<div class="bars">${ks.map(k => { const v = +day(k)[f] || 0; return `<div><span class="num">${v ? nf(v) : ''}</span><i style="height:${v / m * 70}px"></i><span class="dim">${t.daysShort[weekday(k)]}</span></div>`; }).join('')}</div>`;
};
