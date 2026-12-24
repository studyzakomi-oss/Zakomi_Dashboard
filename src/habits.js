/* العناصر اليومية المقترحة. المعرّفات ثابتة ولا تتغير، فالسجلات المستوردة تعتمد عليها. */
import { t } from './i18n/index.js';
import { all, day, S } from './state.js';

export const GROUPS = ['sunnah', 'adhkar', 'quran', 'routine', 'dev'];
const LIST = {
  duha: ['sunnah', 'dawn'], witr: ['sunnah', 'sunnah'],
  am: ['adhkar', 'beads'], pm: ['adhkar', 'beads'], slp: ['adhkar', 'sleep'],
  yasin: ['quran', 'quran'], waqia: ['quran', 'quran'], mulk: ['quran', 'quran'], wird: ['quran', 'quran'],
  teeth1: ['routine', 'teeth'], teeth2: ['routine', 'teeth'], water: ['routine', 'water'], shower: ['routine', 'shower'], walk: ['routine', 'walk'], social: ['routine', 'phone'],
  read: ['dev', 'study'], type: ['dev', 'keys'], calm: ['dev', 'calm']
};
export const SUGGESTED = Object.entries(LIST).map(([id, [group, icon]], o) => ({ id, group, icon, o, name: t.suggested[id] }));
/** المفعّل عند أول تشغيل: عدد قليل */
export const STARTERS = ['am', 'pm', 'wird', 'water', 'read'];

const byOrder = (a, b) => (a.o ?? 99) - (b.o ?? 99);
const groupOf = x => GROUPS.includes(x.group) ? x.group : 'routine';
export const habitsIn = g => all('habits').filter(x => !x.off && groupOf(x) === g).sort(byOrder);
/** كل العناصر للإدارة: المفعّل والموقوف وما لم يُضف بعد من المقترحات */
export const manageable = g => [...all('habits'), ...SUGGESTED.filter(x => !S.habits[x.id]).map(x => ({ ...x, off: '1', isNew: true }))].filter(x => groupOf(x) === g).sort(byOrder);
export const record = ({ name, group, icon, o }) => ({ name, group, icon, o });
export const isDone = (id, k) => !!(day(k).habits || {})[id];
