/* كل زر يحمل data-a، واسمه هنا. الوسيط e هو dataset الزر. */
import { t } from '../i18n/index.js';
import { add, addMonths, nowMinutes, today } from '../lib/dates.js';
import { sameDayIn, spread } from '../lib/calendar.js';
import { DAY_MAX } from '../lib/tips.js';
import { fasting } from '../lib/hijri.js';
import { hijriOf } from '../screens/calendar.js';
import { nextReview } from '../lib/stats.js';
import { placeOf } from '../lib/cities.js';
import { all, batch, cfg, day, draw, newId, patch, S, toast, ui } from '../state.js';
import { record, SUGGESTED } from '../habits.js';
import { askForAlarms, Native, native, refreshStatus } from '../alarms.js';
import { icon } from './art.js';
import { setup } from '../screens/settings.js';
import { closeForm, openForm, openTimes, removeOpen } from './forms.js';
import * as transfer from './transfer.js';
import { $, btn, isTask, rel } from './parts.js';
import { todayTimes } from './sky.js';

function coords() {
  if (setup.city !== 'custom') return;
  setup.lat = $('setLat')?.value ?? setup.lat;
  setup.lng = $('setLng')?.value ?? setup.lng;
}

/** ينقل المهام إلى أيامها الجديدة دفعة واحدة، مع تراجع */
async function moveTasks(plan) {
  const old = plan.map(([id]) => ({ collection: 'tasks', id, data: S.tasks[id] }));
  if (await batch(plan.map(([id, due]) => ({ collection: 'tasks', id, data: { ...S.tasks[id], due } })))) {
    const days = [...new Set(plan.map(x => x[1]))].sort().map(rel).join('، ');
    toast(t.cal.moved(plan.length, days), () => batch(old));
  }
}
const openTasks = () => all('tasks').filter(x => isTask(x) && x.st !== 2);

export const actions = {
  go(e) { location.hash = e.id; $('more').close(); },
  more() { $('more').showModal(); },
  closeMore() { $('more').close(); },
  close: closeForm,
  removeOpen,
  new(e) {
    const p = {};
    for (const k of ['area', 'kind', 'group', 'subj', 'date', 'due', 'next']) if (e[k]) p[k] = e[k];
    if (e.c === 'tasks' && ui.view === 'today') p.due = today();
    openForm(e.c, null, p);
  },
  edit(e) { if (S[e.c][e.id]) openForm(e.c, e.id); },
  journal() { openForm('days', ui.day, { journal: day(ui.day).journal }); },
  times: openTimes,

  pray(e) {
    const s = (day(e.d).prayers || {})[e.id] || 0, tm = todayTimes();
    if (!s && e.d === today() && tm && tm[e.id] > nowMinutes() + 10) return toast(t.prayer.notYet);
    patch('days', e.d, { prayers: { [e.id]: (s + 1) % 3 } });
  },
  habit(e) { patch('days', e.d, { habits: { [e.id]: !(day(e.d).habits || {})[e.id] } }); },
  habitOn(e) {
    const s = !S.habits[e.id] && SUGGESTED.find(x => x.id === e.id);
    patch('habits', e.id, s ? record(s) : { off: S.habits[e.id].off ? '' : '1' });
  },
  step(e) { patch('days', today(), { [e.id]: Math.max(0, (+day(today())[e.id] || 0) + +e.v) }); },
  mood(e) { patch('days', ui.day, { mood: day(ui.day).mood === +e.v ? 0 : +e.v }); },

  taskDone(e) { const done = S.tasks[e.id].st === 2; patch('tasks', e.id, { st: done ? 0 : 2, doneAt: done ? '' : today() }); },
  taskStatus(e) { patch('tasks', e.id, { st: +e.v, doneAt: +e.v === 2 ? today() : '' }); },
  stage(e) { patch('content', e.id, { st: +e.v }); },
  async review(e) {
    const r = S.reviews[e.id], k = today(), flag = r.kind === 'quran' ? 'quran' : 'lesson', was = !!day(k)[flag];
    const old = { step: r.step || 0, next: r.next, last: r.last || '' }, now = nextReview(r.step, e.v === '1', k);
    patch('days', k, { [flag]: true });
    if (await patch('reviews', e.id, now)) toast(t.review.scheduled(rel(now.next)), () => { patch('reviews', e.id, old); patch('days', k, { [flag]: was }); });
  },

  /* التقويم */
  calMode(e) { ui.cal.mode = e.id; draw(); },
  calDay(e) { ui.cal.day = e.id; draw(); },
  calOpen(e) { ui.cal.day = e.id; ui.cal.mode = 'month'; draw(); scrollTo(0, 0); },
  calToday() { ui.cal.day = today(); draw(); },
  calMove(e) { ui.cal.day = ui.cal.mode === 'week' ? add(ui.cal.day, 7 * e.v) : sameDayIn(ui.cal.day, addMonths(ui.cal.day.slice(0, 7), +e.v)); draw(); },
  calHide(e) { patch('settings', 'main', { hide: { [e.id]: !(cfg().hide || {})[e.id] } }); },
  calAdd() {
    const k = ui.cal.day, g = $('dlg');
    g.className = '';
    g.innerHTML = `<h2 id="dT">${t.cal.add(rel(k))}</h2><div class="adds">${[['events', 'date'], ['tasks', 'due'], ['reviews', 'next'], ['content', 'date']].map(([c, f]) => btn('new', icon(c) + t.f[c], `data-c="${c}" data-${f}="${k}"`)).join('')}</div>${btn('close', t.c.cancel, '', '')}`;
    g.showModal();
  },

  /* الاقتراحات */
  hideTip(e) { patch('settings', 'main', { tips: { [e.id]: add(today(), +e.v - 1) } }); },
  allTips() { ui.allTips = !ui.allTips; draw(); },
  spreadLate() { const open = openTasks(); moveTasks(spread(open.filter(x => x.due && x.due < today()), open, today())); },
  lighten() {
    const k = today(), open = openTasks(), now = open.filter(x => x.due === k), extra = now.filter(x => x.pri !== 'high').sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, now.length - DAY_MAX);
    moveTasks(spread(extra, open, add(k, 1)));
  },
  examTask(e) { patch('tasks', newId(), { title: t.cal.prepare(S.events[e.id].title), area: 'study', kind: 'todo', pri: 'high', st: 0, due: today(), at: Date.now(), exam: e.id }).then(ok => ok && toast(t.cal.added)); },
  fastTask(e) { patch('tasks', newId(), { title: t.cal.fast(t.fasting[fasting(e.d, hijriOf(e.d))]), area: 'deen', kind: 'todo', pri: 'normal', st: 0, due: e.d, at: Date.now(), fast: true }).then(ok => ok && toast(t.cal.added)); },
  book(e) { const x = S.tasks[e.id]; patch('events', newId(), { title: x.title, kind: 'meet', area: x.area, date: today(), days: [], from: e.from, to: e.to, place: '', remind: '', task: e.id }).then(ok => ok && toast(t.cal.booked(e.from, e.to))); },

  day(e) { ui.day = e.id; draw(); },
  editList() { ui.editing = !ui.editing; draw(); },
  filter(e) { ui.taskFilter = e.id; draw(); },
  board() { ui.board = !ui.board; draw(); },
  subject(e) { ui.subject = e.id || null; draw(); scrollTo(0, 0); },
  month(e) { ui.month = addMonths(ui.month, +e.v); ui.scrollX = null; draw(); },

  async alarm(e) {
    const on = !(cfg().ntf || {})[e.id];
    if (on) {
      if (!native) return toast(t.alarms.web);
      if (!placeOf(cfg(), 'x')) return toast(t.e.city);
      if (!await askForAlarms()) return;
    }
    patch('settings', 'main', { ntf: { [e.id]: on } });
  },
  openNotify() { Native.openNotificationSettings().catch(() => toast(t.alarms.failed)); },
  openExact() { Native.openExactSettings().catch(() => toast(t.alarms.failed)); },

  exportShare: transfer.exportShare,
  exportFile: transfer.exportFile,
  exportCopy: transfer.exportCopy,
  import: transfer.openImport,
  importPick: transfer.importPick,
  importRead: transfer.importRead,
  importRun: transfer.importRun,

  setupNext() {
    coords();
    setup.error = placeOf(setup, 'x') ? '' : setup.city === 'custom' ? t.e.coords : t.e.city;
    if (!setup.error) {
      // من استورد نسخة لديه عناصره، فلا نسأله عنها
      if (Object.keys(S.habits).length) { setup.picks.clear(); return actions.setupDone(); }
      setup.step = 2;
      scrollTo(0, 0);
    }
    draw();
  },
  setupBack() { setup.step = 1; draw(); },
  pick(e) { setup.picks.has(e.id) ? setup.picks.delete(e.id) : setup.picks.add(e.id); draw(); },
  async setupDone() {
    const main = { ...(S.settings.main || {}), city: setup.city, ready: true };
    if (setup.city === 'custom') Object.assign(main, { lat: +setup.lat, lng: +setup.lng });
    const habits = SUGGESTED.filter(x => setup.picks.has(x.id) && !S.habits[x.id]).map(x => ({ collection: 'habits', id: x.id, data: record(x) }));
    if (await batch([{ collection: 'settings', id: 'main', data: main }, ...habits])) { location.hash = 'today'; scrollTo(0, 0); refreshStatus(); }
  }
};
