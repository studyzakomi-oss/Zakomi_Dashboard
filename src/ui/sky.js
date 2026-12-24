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
  const st = (m, c) => `<stop offset="${((m - a) / (b - a)).toFixed(3)}" stop-color="${c}"/>`;
  const n = Math.max(a, Math.min(b, nowMinutes())), up = tm.altitude(n) > 0, pr = day(today()).prayers || {}, sun = up ? '#ffe7b8' : '#cfd6e6';
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  svg.innerHTML = `<defs><linearGradient id="g" x1="1" x2="0">${st(a, '#23263a')}${st(tm.fajr, '#343a5c')}${st(tm.rise, '#c98a78')}${st(tm.rise + 70, '#7fa3bf')}${st(tm.dhuhr, '#8db3cc')}${st(tm.asr, '#8fa9b8')}${st(tm.maghrib, '#cf8068')}${st(tm.maghrib + 45, '#4b4468')}${st(b, '#23263a')}</linearGradient><linearGradient id="v" x2="0" y2="1"><stop stop-color="#1b1b1d" stop-opacity=".38"/><stop offset="1" stop-color="#1b1b1d" stop-opacity="0"/></linearGradient></defs>
<rect width="${w}" height="${H}" fill="url(#g)"/><rect width="${w}" height="${hz}" fill="url(#v)"/>
<path d="M0 ${hz} Q${w * .2} ${hz - 16} ${w * .42} ${hz - 2} T${w * .8} ${hz - 6} T${w} ${hz} V${H} H0Z" fill="#232428"/>
<path d="${path}" fill="none" stroke="#f4efe6" stroke-opacity=".55" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>
<circle cx="${x(n)}" cy="${y(n)}" r="${up ? 22 : 15}" fill="${sun}" opacity=".22"/><circle cx="${x(n)}" cy="${y(n)}" r="${up ? 13 : 9}" fill="${sun}"/>
${PRAYERS.map(p => `<circle cx="${x(tm[p])}" cy="${y(tm[p])}" r="6" fill="${pr[p] === 1 ? '#93c29a' : pr[p] === 2 ? '#dfc07f' : '#28282b'}" stroke="#f4efe6" stroke-width="2"/>`).join('')}`;
}
