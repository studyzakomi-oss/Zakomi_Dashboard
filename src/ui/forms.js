/* نماذج الإضافة والتعديل. كل حقل: [المفتاح، العنوان، النوع، مطلوب، الخيارات] */
import { t } from '../i18n/index.js';
import { today } from '../lib/dates.js';
import { minutes } from '../lib/calendar.js';
import { askForAlarms } from '../alarms.js';
import { METHODS, PRAYERS } from '../lib/prayer.js';
import { placeOf } from '../lib/cities.js';
import { all, cfg, newId, patch, remove, S } from '../state.js';
import { GROUPS } from '../habits.js';
import { KINDS, STAGES } from '../screens/work.js';
import { cityOptions } from '../screens/settings.js';
import { ART_KEYS } from './art.js';
import { $, h } from './parts.js';

const AREAS = ['study', 'deen', 'health', 'habits', 'content', 'skills', 'money', 'cyber', 'other'].map(a => [a, t.areas[a]]);
const FORMS = {
  tasks: { fields: () => [['title', t.f.title, 'text', 1], ['area', t.f.area, 'select', 0, AREAS], ['due', t.f.due, 'date'], ['subj', t.f.subj, 'select', 0, [['', t.f.noSubj], ...all('subjects').map(x => [x.id, x.name])]], ['kind', t.f.kind, 'select', 0, [...KINDS].reverse().map(k => [k, t.kinds[k]])], ['pri', t.f.pri, 'select', 0, [['normal', t.f.normal], ['high', t.f.high]]], ['note', t.f.note, 'textarea']], init: () => ({ area: 'other', pri: 'normal', st: 0, kind: 'todo', at: Date.now() }) },
  events: { fields: () => [['title', t.f.etitle, 'text', 1], ['kind', t.f.ekind, 'select', 0, Object.entries(t.eventKinds)], ['days', t.f.edays, 'days'], ['date', t.f.edate, 'date'], ['until', t.f.until, 'date'], ['from', t.f.from, 'time', 1], ['to', t.f.to, 'time'], ['place', t.f.place, 'text'], ['area', t.f.area, 'select', 0, AREAS], ['remind', t.f.remind, 'select', 0, ['', 5, 15, 30, 60, 1440].map(n => [n, t.reminders[n]])], ['note', t.f.note, 'textarea']], init: () => ({ area: 'study', kind: 'meet', date: today(), from: '', to: '', remind: '' }) },
  reviews: { fields: () => [['kind', t.f.rkind, 'select', 0, [['quran', t.f.rquran], ['lesson', t.f.rlesson]]], ['title', t.f.rtitle, 'text', 1], ['group', t.f.rgroup, 'text'], ['next', t.f.rnext, 'date', 1]], init: () => ({ kind: 'lesson', next: today(), step: 0 }) },
  subjects: { fields: () => [['name', t.f.subjects, 'text', 1], ['coef', t.f.coef, 'number'], ['avg', t.f.avg, 'number'], ['target', t.f.target, 'number']], init: () => ({ coef: 1 }) },
  habits: { fields: () => [['name', t.f.name, 'text', 1], ['icon', t.f.icon, 'select', 0, ART_KEYS.map(k => [k, t.art[k]])], ['group', t.f.area, 'select', 0, GROUPS.map(g => [g, t.groups[g]])], ['off', t.f.state, 'select', 0, [['', t.f.active], ['1', t.f.paused]]]], init: () => ({ icon: 'star', group: 'routine' }) },
  content: { fields: () => [['title', t.f.ctitle, 'text', 1], ['series', t.f.series, 'list', 0, [...new Set(all('content').map(x => x.series).filter(Boolean))]], ['st', t.f.stage, 'select', 0, STAGES.map(i => [i, t.stages[i]])], ['date', t.f.pub, 'date'], ['research', t.f.research, 'textarea'], ['script', t.f.script, 'textarea'], ['note', t.f.cnote, 'textarea']], init: () => ({ st: 0 }) },
  days: { long: true, fields: () => [['journal', t.f.journal, 'textarea']], init: () => ({}) },
  settings: { fields: () => [['city', t.settings.city, 'city', 1], ['lat', t.f.lat, 'number'], ['lng', t.f.lng, 'number'], ['method', t.settings.method, 'select', 0, Object.keys(METHODS).map(k => [k, t.methods[k]])], ['asr', t.settings.asr, 'select', 0, [[1, t.settings.asr1], [2, t.settings.asr2]]], ...PRAYERS.map(p => ['off_' + p, t.f.off(t.prayers[p]), 'number'])], init: () => ({}) }
};
let state = null;

function control([k, , type, required, options], v) {
  const value = v[k] ?? '', at = `class="in" id="f_${k}" name="${k}" ${required ? 'required' : ''}`;
  if (type === 'select') return `<select ${at}>${options.map(([a, b]) => `<option value="${h(a)}" ${String(value) === String(a) ? 'selected' : ''}>${h(b)}</option>`).join('')}</select>`;
  if (type === 'city') return `<select ${at}>${cityOptions(value)}</select>`;
  if (type === 'textarea') return `<textarea ${at}>${h(value)}</textarea>`;
  if (type === 'days') { const first = +(cfg().week ?? 1), on = Array.isArray(value) ? value.map(Number) : []; return `<span class="dpick">${[0, 1, 2, 3, 4, 5, 6].map(i => (i + first) % 7).map(i => `<label><input type="checkbox" name="${k}" value="${i}" ${on.includes(i) ? 'checked' : ''}><span>${t.daysShort[i]}</span></label>`).join('')}</span>`; }
  const list = type === 'list' ? `list="l_${k}"` : '', number = type === 'number' ? 'step="any" inputmode="text"' : '';
  return `<input ${at} ${list} ${number} type="${type === 'list' ? 'text' : type}" value="${h(value)}" autocomplete="off">${list ? `<datalist id="l_${k}">${options.map(x => `<option value="${h(x)}">`).join('')}</datalist>` : ''}`;
}

export function openForm(c, id, pre = {}) {
  const f = FORMS[c], g = $('dlg'), single = c === 'days' || c === 'settings';
  const v = id && !single ? { ...S[c][id], ...pre } : { ...f.init(), ...pre }, name = t.f[c];
  state = { c, id, pre };
  g.className = f.long ? 'long' : '';
  g.innerHTML = `<h2 id="dT">${single ? name : id ? t.f.edit(name) : t.f.add(name)}</h2><form novalidate>${f.fields().map(x => { const tag = x[2] === 'days' ? 'div' : 'label'; return `<${tag} class="fl" data-f="${x[0]}">${x[1]}${control(x, v)}</${tag}>`; }).join('')}<p id="ferr" class="err" role="alert"></p><div class="row"><button class="pri grow">${t.c.save}</button><button type="button" class="b" data-a="close">${t.c.cancel}</button>${id && !single ? `<button type="button" class="err" data-a="removeOpen">${t.c.remove}</button>` : ''}</div></form>`;
  const form = g.querySelector('form');
  if (c === 'settings') {
    const sync = () => ['lat', 'lng'].forEach(k => { g.querySelector(`[data-f="${k}"]`).hidden = form.elements.city.value !== 'custom'; });
    form.elements.city.onchange = sync;
    sync();
  }
  if (c === 'events') {
    // التكرار الأسبوعي أو تاريخ واحد: لا يظهر إلا ما يلزم
    const sync = () => { const weekly = !!form.querySelector('[name=days]:checked'); g.querySelector('[data-f=date]').hidden = weekly; g.querySelector('[data-f=until]').hidden = !weekly; };
    form.querySelectorAll('[name=days]').forEach(x => { x.onchange = sync; });
    sync();
  }
  form.onsubmit = e => { e.preventDefault(); submit(new FormData(form)); };
  if (!g.open) g.showModal();
}

export const openTimes = () => { const c = cfg(), pre = { ...c }; PRAYERS.forEach(p => { pre['off_' + p] = (c.off || {})[p] || 0; }); openForm('settings', 'main', pre); };

function submit(fd) {
  const { c, id, pre } = state, o = {}, err = m => { $('ferr').textContent = m; };
  for (const [k, , type] of FORMS[c].fields()) o[k] = type === 'days' ? fd.getAll(k).map(Number) : type === 'number' ? (fd.get(k) === '' || fd.get(k) === null ? '' : +fd.get(k)) : String(fd.get(k) || '').trim();
  if ('title' in o && !o.title || 'name' in o && !o.name) return err(t.e.name);
  if (c === 'subjects' && [o.avg, o.target].some(x => x > 20 || x < 0)) return err(t.e.avg);
  if (c === 'reviews' && !o.next) o.next = today();
  if (c === 'content') o.st = +o.st;
  if (c === 'events') {
    if (o.days.length) o.date = ''; else o.until = '';
    if (!o.date && !o.days.length) return err(t.e.when);
    if (minutes(o.from) === null) return err(t.e.from);
    if (o.to && minutes(o.to) <= minutes(o.from)) return err(t.e.to);
    if (o.remind) askForAlarms();
  }
  if (c === 'settings') {
    if (!o.city) return err(t.e.city);
    if (!placeOf(o, 'x')) return err(t.e.coords);
    if (o.city !== 'custom') { delete o.lat; delete o.lng; }
    o.asr = +o.asr;
    o.off = {};
    PRAYERS.forEach(p => { o.off[p] = Math.round(+o['off_' + p]) || 0; delete o['off_' + p]; });
  }
  patch(c, id || newId(), id ? o : { ...FORMS[c].init(), ...pre, ...o });
  closeForm();
}

export function removeOpen() {
  const { c, id } = state;
  closeForm();
  // أعمال المادة لا معنى لها دونها، فتُحذف معها وتعود معها
  if (c === 'subjects') return remove([[c, id], ...all('tasks').filter(x => x.subj === id).map(x => ['tasks', x.id])], t.e.subjectDeleted);
  return remove([[c, id]]);
}
export function closeForm() { state = null; $('dlg').close(); }
