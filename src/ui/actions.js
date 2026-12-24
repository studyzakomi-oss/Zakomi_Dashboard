/* كل زر يحمل data-a، واسمه هنا. الوسيط e هو dataset الزر. */
import { t } from '../i18n/index.js';
import { addMonths, nowMinutes, today } from '../lib/dates.js';
import { nextReview } from '../lib/stats.js';
import { placeOf } from '../lib/cities.js';
import { batch, cfg, day, draw, patch, S, toast, ui } from '../state.js';
import { record, SUGGESTED } from '../habits.js';
import { Native, native, refreshStatus } from '../alarms.js';
import { setup } from '../screens/settings.js';
import { closeForm, openForm, openTimes, removeOpen } from './forms.js';
import * as transfer from './transfer.js';
import { $, rel } from './parts.js';
import { todayTimes } from './sky.js';

function coords() {
  if (setup.city !== 'custom') return;
  setup.lat = $('setLat')?.value ?? setup.lat;
  setup.lng = $('setLng')?.value ?? setup.lng;
}

export const actions = {
  go(e) { location.hash = e.id; $('more').close(); },
  more() { $('more').showModal(); },
  closeMore() { $('more').close(); },
  close: closeForm,
  removeOpen,
  new(e) {
    const p = {};
    for (const k of ['area', 'kind', 'group', 'subj']) if (e[k]) p[k] = e[k];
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
      try { ui.alarms = await Native.ask(); } catch { return toast(t.alarms.failed); }
      if (!ui.alarms.enabled) toast(t.alarms.denied);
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
