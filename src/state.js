/* الحالة في الذاكرة، والكتابة عبر طبقة التخزين. الواجهة لا تكلم SQLite مباشرة. */
import { COLLECTIONS } from './lib/transfer.js';
import { merge } from './storage/store.js';
import { today } from './lib/dates.js';
import { t } from './i18n/index.js';

export const S = Object.fromEntries(COLLECTIONS.map(c => [c, {}]));
/** حالة العرض المؤقتة، ولا تُحفظ */
export const ui = { view: 'today', taskFilter: 'all', board: false, allTips: false, cal: { mode: 'month', day: today() }, day: today(), month: today().slice(0, 7), scrollX: null, subject: null, editing: false, alarms: null };

let db = null, redraw = () => {}, notify = () => {};
export const onChange = (draw, toast) => { redraw = draw; notify = toast; };
export const draw = () => redraw();
export const toast = (m, undo) => notify(m, undo);

export const all = c => Object.entries(S[c]).map(([id, v]) => ({ id, ...v }));
export const cfg = () => ({ city: '', method: 'a18', asr: 1, ...(S.settings.main || {}) });
export const day = k => S.days[k] || {};
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function connect(store) {
  db = store;
  for (const c of COLLECTIONS) store.collection(c).onSnapshot(s => {
    const o = {};
    s.docs.forEach(d => { o[d.id] = d.data(); });
    S[c] = o;
    redraw();
  });
}

function failed(e) {
  toast(e?.code === 'quota_exceeded' ? t.e.quota : t.e.save);
  // أعد الشاشة إلى ما هو محفوظ فعلًا
  for (const c of COLLECTIONS) db.collection(c).onSnapshot(s => { S[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); })();
  redraw();
  return false;
}

/** يدمج v في السجل، أو ينشئه. تتغير الشاشة فورًا، وتعود إن فشل الحفظ. */
export function patch(c, id, v) {
  S[c] = { ...S[c], [id]: merge(S[c][id] || {}, v) };
  redraw();
  const ref = db.doc(c + '/' + id);
  return ref.update(v).catch(e => { if (e?.code === 'invalid_argument') return ref.set(v); throw e; }).then(() => true, failed);
}

export const batch = writes => db.batch(writes).then(() => true, failed);

/** حذف سجل أو أكثر، مع إمكانية التراجع */
export function remove(items, message = t.e.deleted) {
  const old = items.map(([collection, id]) => ({ collection, id, data: S[collection][id] }));
  return batch(old.map(({ collection, id }) => ({ collection, id, deleted: true })))
    .then(ok => { if (ok) toast(message, () => batch(old)); });
}
