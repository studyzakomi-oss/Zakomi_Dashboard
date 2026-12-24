/* الشخصية واقتراحاتها في شاشة اليوم */
import { t } from '../i18n/index.js';
import { nowMinutes, today } from '../lib/dates.js';
import { tips } from '../lib/tips.js';
import { all, cfg, S, ui } from '../state.js';
import { GROUPS, habitsIn, isDone } from '../habits.js';
import { hijriOf } from '../screens/calendar.js';
import { mascot } from './brand.js';
import { btn, h, isTask } from './parts.js';
import { todayTimes } from './sky.js';

export function currentTips() {
  const c = cfg();
  return tips({ k: today(), now: nowMinutes(), tm: todayTimes(), days: S.days, habits: GROUPS.flatMap(habitsIn), tasks: all('tasks'), events: all('events'), reviews: all('reviews'), content: all('content'), subjects: all('subjects'), hijri: hijriOf, exported: c.exported, hidden: c.tips });
}

const text = x => t.tips[x.id](...x.args.map(a => typeof a === 'string' ? h(a) : a));
const buttons = (x, cls) => (x.action ? btn(x.action, t.tipDo[x.id], Object.entries(x.data).map(([k, v]) => `data-${k}="${h(v)}"`).join(' '), cls) : '') + btn('hideTip', t.tipHide, `data-id="${h(x.tid)}" data-v="${x.hold}"`, '');

function rest() {
  const k = today(), habits = GROUPS.flatMap(habitsIn), tasks = all('tasks').filter(x => isTask(x) && x.due === k);
  if (habits.length + tasks.length && habits.every(x => isDone(x.id, k)) && tasks.every(x => x.st === 2)) return ['jump', 'excited', t.coach.allDone];
  const m = nowMinutes();
  return ['wave', 'happy', m < 720 ? t.coach.morning : m < 1080 ? t.coach.noon : t.coach.evening];
}

let seen = '';
export function coach() {
  const list = currentTips(), [top, ...more] = list, [pose, expr, idle] = top ? [top.pose, top.expr] : rest();
  // تتحرك الشخصية عند تغيّر الاقتراح فقط، لا مع كل ضغطة
  const now = top ? top.tid : idle, fresh = now !== seen;
  seen = now;
  const shown = ui.allTips ? more : more.slice(0, 2);
  return `<section class="coach" aria-label="${t.coach.title}"><div class="who${fresh ? ' fresh' : ''}">${mascot(pose, expr)}</div><div class="bub"><p>${top ? text(top) : idle}</p>${top ? `<div class="row wrap">${buttons(top, 'pri')}</div>` : ''}</div></section>
${shown.length ? `<div class="tips">${shown.map(x => `<div><p class="grow">${text(x)}</p><div class="row">${buttons(x, 'b')}</div></div>`).join('')}${more.length > 2 ? btn('allTips', ui.allTips ? t.coach.less : t.coach.more(more.length - 2), '', '') : ''}</div>` : ''}`;
}
