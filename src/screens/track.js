/* التتبع الشهري: ملخص، ثم شبكة الأيام، ثم التحليل */
import { t } from '../i18n/index.js';
import { today } from '../lib/dates.js';
import { PRAYERS } from '../lib/prayer.js';
import { monthStats } from '../lib/stats.js';
import { day, ui } from '../state.js';
import { GROUPS, habitsIn, isDone } from '../habits.js';
import { btn, h, head, nice, sec } from '../ui/parts.js';

export function trackScreen() {
  const [Y, M] = ui.month.split('-').map(Number), k = today();
  const groups = [
    [t.track.prayers, PRAYERS.map(p => ({ name: t.prayers[p], id: p, a: 'pray', on: d => { const v = (day(d).prayers || {})[p]; return v === 1 || v === 2 ? v : 0; } }))],
    ...GROUPS.map(g => [t.groups[g], habitsIn(g).map(x => ({ name: x.name, id: x.id, a: 'habit', on: d => isDone(x.id, d) ? 1 : 0 }))])
  ].filter(g => g[1].length);
  const m = monthStats(ui.month, groups.flatMap(g => g[1]), k), n = m.days.length, P = m.percent.toFixed(1);
  return head(t.nav.track, btn('month', t.c.prev, 'data-v="-1"') + `<b>${t.months[M - 1]} ${Y}</b>` + btn('month', t.c.next, 'data-v="1"')) +
    `<div class="sumr"><div class="card"><div class="wb" style="--w:${m.weeks.length}" role="img" aria-label="${t.track.chart}">${m.weekPercent.map((p, i) => `<div><b class="num">${p}%</b><i style="height:${p * 1.15}px"></i><span class="dim">${t.track.week(i + 1)}</span></div>`).join('')}</div></div>
<div class="card kp">${['required', 'done', 'left'].map(x => `<div><span class="dim">${t.track[x]}</span><b class="big num" style="font-size:26px">${m[x]}</b></div>`).join('')}</div>
<div class="card donut"><svg viewBox="0 0 120 120" role="img" aria-label="${t.track.percent(P)}"><circle cx="60" cy="60" r="48" fill="none" stroke="var(--up)" stroke-width="15"/><circle cx="60" cy="60" r="48" fill="none" stroke="var(--navy)" stroke-width="15" pathLength="100" stroke-dasharray="${P} 100" transform="rotate(-90 60 60)"/><text x="60" y="66" font-size="19">${P}%</text></svg></div></div>
<div class="mt" id="mt" tabindex="0" aria-label="${t.track.grid}"><table><tr class="wh"><th></th>${m.weeks.map((w, i) => `<th colspan="${w.length}">${t.track.week(i + 1)}</th>`).join('')}</tr><tr><th></th>${m.days.map((d, i) => `<th class="num ${d === k ? 'tdy' : ''}">${i + 1}</th>`).join('')}</tr>${groups.map(([g, a]) => `<tr class="g"><td>${g}</td><td colspan="${n}"></td></tr>` + a.map(x => `<tr><td>${h(x.name)}</td>${m.days.map(d => { const s = x.on(d); return `<td><button class="s${s}" ${d > k ? 'disabled' : ''} data-a="${x.a}" data-id="${h(x.id)}" data-d="${d}" aria-label="${h(x.name)} ${nice(d)}: ${t.track.states[s]}"></button></td>`; }).join('')}</tr>`).join('')).join('')}</table></div>
<p class="dim sm" style="margin-bottom:26px">${t.track.legend}</p>
${sec(t.track.analysis, `<div class="card">${m.ranked.map(x => `<div class="an"><span>${h(x.name)}</span><b class="num" dir="ltr">${x.count}/${n}</b><div class="meter"><i style="width:${x.count / n * 100}%"></i></div><span class="num">${Math.round(x.count / n * 100)}%</span></div>`).join('')}</div>`)}${m.past && m.past < n ? `<p class="dim sm" style="margin-top:10px">${t.track.past(m.past, n, Math.round(m.past / n * 100))}</p>` : ''}`;
}
