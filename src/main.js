import './fonts.css';
import './style.css';
import { App } from '@capacitor/app';
import { t } from './i18n/index.js';
import { today } from './lib/dates.js';
import { placeOf } from './lib/cities.js';
import { openStore } from './storage/store.js';
import { backend } from './storage/backends.js';
import { all, cfg, connect, onChange, patch, S, ui } from './state.js';
import { native, refreshStatus, syncAlarms } from './alarms.js';
import { adhkarScreen, devScreen, habitsScreen, prayerScreen, quranScreen, todayScreen } from './screens/daily.js';
import { contentScreen, studyScreen, tasksScreen } from './screens/work.js';
import { calendarScreen } from './screens/calendar.js';
import { trackScreen } from './screens/track.js';
import { settingsScreen, setup, setupScreen } from './screens/settings.js';
import { actions } from './ui/actions.js';
import { $, btn, h } from './ui/parts.js';
import { drawSky } from './ui/sky.js';
import { icon } from './ui/art.js';
import { logo } from './ui/brand.js';

/* لإضافة قسم: شاشة هنا، واسم في i18n (nav)، ورسم في ui/art.js */
const SCREENS = { today: todayScreen, calendar: calendarScreen, prayer: prayerScreen, adhkar: adhkarScreen, quran: quranScreen, habits: habitsScreen, study: studyScreen, content: contentScreen, tasks: tasksScreen, dev: devScreen, track: trackScreen, settings: settingsScreen };
const MAIN = ['today', 'calendar', 'prayer', 'tasks'];

let ready = false, frame = 0, shownNav = '', lastDay = today();

const setupNeeded = () => !cfg().ready && !(placeOf(cfg(), 'x') && all('habits').length);
const navButton = k => `<button data-a="go" data-id="${k}" class="${ui.view === k ? 'cur' : ''}" ${ui.view === k ? 'aria-current="page"' : ''}>${icon(k)}<span>${t.nav[k]}</span></button>`;

function paintNav() {
  if (shownNav === ui.view) return;
  shownNav = ui.view;
  $('sideN').innerHTML = Object.keys(SCREENS).map(k => (k === 'track' ? '<div class="sep"></div>' : '') + navButton(k)).join('');
  $('bar').innerHTML = MAIN.map(navButton).join('') + `<button data-a="more" class="${MAIN.includes(ui.view) ? '' : 'cur'}">${icon('more')}<span>${t.nav.more}</span></button>`;
  $('more').innerHTML = `<div class="row" style="justify-content:space-between"><h2>${t.nav.all}</h2>${btn('closeMore', t.c.close)}</div>` + Object.keys(SCREENS).filter(k => !MAIN.includes(k)).map(navButton).join('');
}

function paint() {
  if (!ready) return;
  const first = setupNeeded(), view = $('view'), a = document.activeElement;
  document.body.classList.toggle('setup', first);
  // أبقِ التركيز على الزر نفسه بعد إعادة الرسم
  const focus = a && view.contains(a) && a.dataset.a ? `[data-a="${a.dataset.a}"]` + ['id', 'd', 'v', 'c'].map(x => a.dataset[x] != null ? `[data-${x}="${CSS.escape(a.dataset[x])}"]` : '').join('') : '';
  const old = $('mt');
  if (old) ui.scrollX = old.scrollLeft;
  view.innerHTML = first ? setupScreen() : SCREENS[ui.view]();
  if (first) {
    const pick = $('setCity');
    if (pick) pick.onchange = () => { setup.city = pick.value; setup.error = ''; draw(); };
    for (const k of ['Lat', 'Lng']) if ($('set' + k)) $('set' + k).oninput = e => { setup[k.toLowerCase()] = e.target.value; };
  } else paintNav();
  drawSky();
  const mt = $('mt');
  if (mt) {
    if (ui.scrollX != null) mt.scrollLeft = ui.scrollX;
    else { const c = mt.querySelector('.tdy'); if (c) mt.scrollLeft += c.getBoundingClientRect().left - mt.getBoundingClientRect().left - 60; }
  }
  if (focus) view.querySelector(focus)?.focus({ preventScroll: true });
}

function theme() {
  const v = cfg().theme || 'light', dark = v === 'dark' || v === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try { localStorage.setItem('hayati-theme', dark ? 'dark' : ''); } catch { /* للومضة الأولى فقط */ }
}

let settingsSeen = null;
function draw() {
  if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); });
  const now = JSON.stringify([cfg(), S.events]);
  if (ready) theme();
  if (ready && now !== settingsSeen) { settingsSeen = now; setTimeout(syncAlarms, 300); }
}

let timer;
function toast(message, undo) {
  const el = $('toast');
  el.textContent = message;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = t.c.undo;
    b.onclick = () => { undo(); el.hidden = true; };
    el.append(b);
  }
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { el.hidden = true; }, 6000);
}

function route() {
  const k = location.hash.slice(1);
  ui.view = Object.hasOwn(SCREENS, k) ? k : 'today';
  ui.subject = null;
  ui.editing = false;
  ui.scrollX = null;
  paint();
  scrollTo(0, 0);
}

/** انتقال اليوم عند منتصف الليل، حتى لو بقي التطبيق مفتوحًا أو في الخلفية */
function rollover() {
  const k = today();
  if (k === lastDay) return false;
  if (ui.cal.day === lastDay) ui.cal.day = k;
  if (ui.day === lastDay || ui.day < k) ui.day = k;
  if (ui.month === lastDay.slice(0, 7)) ui.month = k.slice(0, 7);
  lastDay = k;
  draw();
  syncAlarms();
  return true;
}

function goBack() {
  const open = document.querySelector('dialog[open]');
  if (open) return open.close();
  if (document.body.classList.contains('setup') && setup.step === 2) return actions.setupBack();
  if (ui.subject) return actions.subject({});
  if (ui.view !== 'today' && !document.body.classList.contains('setup')) { location.hash = 'today'; return; }
  App.minimizeApp();
}

async function boot() {
  document.documentElement.lang = t.lang;
  document.documentElement.dir = t.dir;
  document.title = t.app;
  $('brand').innerHTML = `${logo}<b>${t.app}</b>`;
  try { if (localStorage.getItem('hayati-theme')) document.documentElement.dataset.theme = 'dark'; } catch { /* المظهر الفاتح */ }
  $('more').setAttribute('aria-label', t.nav.all);
  document.querySelectorAll('nav').forEach(n => n.setAttribute('aria-label', t.nav.label));
  onChange(draw, toast);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    // زر رُسم قبل منتصف الليل يحمل تاريخ أمس: أعد الرسم بدل تسجيل يوم خاطئ
    if (b && !rollover()) actions[b.dataset.a]?.({ ...b.dataset });
  });
  document.addEventListener('change', e => {
    const k = e.target.dataset.set;
    if (k) patch('settings', 'main', { [k]: k === 'theme' ? e.target.value : +e.target.value });
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ready && theme());
  try { connect(await openStore(backend())); } catch (e) {
    console.error(e);
    $('view').innerHTML = `<p class="empty">${h(t.loadFailed)}</p>`;
    return;
  }
  ready = true;
  route();
  draw();
  addEventListener('hashchange', route);
  addEventListener('resize', drawSky);
  setInterval(() => { if (!rollover()) drawSky(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (!rollover()) drawSky(); refreshStatus(); syncAlarms(); } });
  if (native) App.addListener('backButton', goBack);
  refreshStatus();
}
boot();
