/* بطاقة الصلوات ورسم مسار الشمس */
import { t } from '../i18n/index.js';
import { hm, nowMinutes, today } from '../lib/dates.js';
import { PRAYERS, times } from '../lib/prayer.js';
import { placeOf } from '../lib/cities.js';
import { prayerName } from '../alarms.js';
import { cfg, day } from '../state.js';
import { $, btn } from './parts.js';

export const place = () => placeOf(cfg(), t.settings.custom);
export const todayTimes = () => { const p = place(); return p && times(today(), p, cfg()); };

export function prayers() {
  const k = today(), tm = todayTimes(), pr = day(k).prayers || {}, now = nowMinutes(), next = tm && PRAYERS.find(p => tm[p] > now);
  return `<div class="sky">${tm ? `<svg id="sky" role="img" aria-label="${t.prayer.path}"></svg>` : `<div style="padding:16px"><p style="margin-bottom:10px">${t.prayer.noCity}</p>${btn('times', t.prayer.choose, '', 'pri')}</div>`}<div class="pr">${PRAYERS.map(p => { const s = [1, 2].includes(pr[p]) ? pr[p] : 0; return `<button data-a="pray" data-id="${p}" data-d="${k}" class="s${s} ${next === p ? 'nx' : ''}"><b>${prayerName(p, k)}</b><small class="num">${tm ? hm(tm[p]) : '--:--'}</small><i>${t.prayer.states[s]}</i></button>`; }).join('')}</div></div>`;
}

export function drawSky() {
  const svg = $('sky');
  if (!svg) return;
  const tm = todayTimes(), w = svg.clientWidth, H = svg.clientHeight;
  if (!tm || !w) return;
  const a = tm.fajr - 50, b = tm.isha + 50, x = m => w - (m - a) / (b - a) * w, top = Math.max(1, tm.altitude(tm.dhuhr)), hz = H * .68;
  const y = m => { const v = tm.altitude(m); return v > 0 ? hz - v / top * (hz - 26) : Math.min(H - 4, hz - v / 20 * (H - hz - 8)); };
  let path = '';
  for (let m = a; m <= b; m += 6) path += (path ? 'L' : 'M') + x(m).toFixed(1) + ' ' + y(m).toFixed(1);
  const n = Math.max(a, Math.min(b, nowMinutes())), up = tm.altitude(n) > 0, pr = day(today()).prayers || {};
  let gone = '';
  for (let m = a; m < n; m += 6) gone += (gone ? 'L' : 'M') + x(m).toFixed(1) + ' ' + y(m).toFixed(1);
  if (gone) gone += 'L' + x(n).toFixed(1) + ' ' + y(n).toFixed(1);
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  // ألوان مسطحة: لا تدرجات في الهوية. الأزرق لما مضى من اليوم وحده.
  svg.innerHTML = `<rect width="${w}" height="${H}" fill="#001F55"/>
<path d="M0 ${hz} Q${w * .2} ${hz - 16} ${w * .42} ${hz - 2} T${w * .8} ${hz - 6} T${w} ${hz} V${H} H0Z" fill="#1E2A5A"/>
<path d="${path}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>
<path d="${gone}" fill="none" stroke="#4C86E8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
${PRAYERS.map(p => `<circle cx="${x(tm[p])}" cy="${y(tm[p])}" r="7" fill="${pr[p] === 1 ? '#fff' : pr[p] === 2 ? '#8FA0CF' : '#001F55'}" stroke="#fff" stroke-width="2.500"/>`).join('')}
<circle cx="${x(n)}" cy="${y(n)}" r="${up ? 14 : 10}" fill="#fff" stroke="#141418" stroke-width="2.500"/>${up ? `<circle cx="${x(n)}" cy="${y(n)}" r="6" fill="#4C86E8"/>` : `<circle cx="${x(n) + 4}" cy="${y(n) - 3}" r="6" fill="#001F55"/>`}`;
}
