/* الإعدادات، وبداية أول تشغيل */
import { t } from '../i18n/index.js';
import { PRAYERS } from '../lib/prayer.js';
import { COUNTRIES, placeOf } from '../lib/cities.js';
import { cfg } from '../state.js';
import { GROUPS, manageable, STARTERS, SUGGESTED } from '../habits.js';
import { btn, h, head, sec, toggle } from '../ui/parts.js';
import { place } from '../ui/sky.js';
import { mascot } from '../ui/brand.js';
import { alarmsCard } from './daily.js';

export const cityOptions = sel => `<option value="" ${sel ? '' : 'selected'} disabled>${t.setup.pick}</option>${COUNTRIES.map(c => `<optgroup label="${c.label}">${c.cities.map(x => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${x.name}</option>`).join('')}</optgroup>`).join('')}<option value="custom" ${sel === 'custom' ? 'selected' : ''}>${t.settings.custom}</option>`;

export function settingsScreen() {
  const c = cfg(), off = PRAYERS.filter(p => +(c.off || {})[p]).map(p => `${t.prayers[p]} <span dir="ltr">${c.off[p] > 0 ? '+' : ''}${+c.off[p]}</span>`).join('، ');
  const line = (a, b) => `<div class="item"><span class="t">${a}<small>${b}</small></span></div>`;
  const pick = (k, v, options) => `<label class="item"><span class="t">${t.settings[k]}</span><select class="in" data-set="${k}">${options.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
  return head(t.nav.settings) + `<div class="cols"><div class="col">
${sec(t.settings.look, `<div class="card">${pick('theme', c.theme || 'light', Object.entries(t.settings.themes))}${pick('week', c.week ?? 1, [6, 0, 1].map(d => [d, t.days[d]]))}${pick('hijri', c.hijri || 0, [-2, -1, 0, 1, 2].map(d => [d, t.settings.shift(d)]))}<p class="dim sm">${t.settings.hijriHint}</p></div>`)}
${sec(t.settings.times, `<div class="card">${line(t.settings.city, place()?.name || t.prayer.noCity)}${line(t.settings.method, t.methods[c.method] || t.methods.a18)}${line(t.settings.asr, +c.asr === 2 ? t.settings.asr2 : t.settings.asr1)}${line(t.settings.offsets, off || t.settings.noOffsets)}</div><p class="dim sm" style="margin-top:8px">${t.prayer.approx}</p>`, btn('times', t.c.edit))}
${sec(t.settings.items, `<p class="dim sm">${t.settings.itemsHint}</p><div class="grp">${GROUPS.map(g => `<h3>${t.groups[g]}</h3><div class="card" style="padding:4px 14px">${manageable(g).map(x => `<div class="item">${x.isNew ? `<span class="t">${h(x.name)}</span>` : `<button class="t" data-a="edit" data-c="habits" data-id="${h(x.id)}">${h(x.name)}</button>`}${toggle('habitOn', x.id, !x.off, t.settings.toggle(x.name))}</div>`).join('')}</div>`).join('')}</div>`, btn('new', t.settings.newItem, 'data-c="habits"'))}</div>
<div class="col">${alarmsCard()}${sec(t.settings.data, `<div class="card"><p class="dim sm" style="margin-bottom:12px">${t.settings.dataHint}</p><div class="row wrap">${btn('exportShare', t.settings.share, '', 'pri')}${btn('exportFile', t.settings.saveFile)}${btn('exportCopy', t.settings.copy)}${btn('import', t.settings.import)}</div></div>`)}
${sec(t.settings.about, `<div class="card"><p class="num">${t.settings.version} <span dir="ltr">${h(__APP_VERSION__)}</span></p><p class="dim sm" style="margin-top:8px">${t.settings.aboutText}</p></div>`)}</div></div>`;
}

/* بداية أول تشغيل: المدينة ثم العناصر */
export const setup = { step: 1, city: '', lat: '', lng: '', picks: new Set(STARTERS), error: '' };
export function setupScreen() {
  const n = `<span class="dim num">${t.setup.step(setup.step, 2)}</span>`;
  if (setup.step === 1) {
    const ok = placeOf(setup, 'x');
    return `<div class="hero"><div class="who">${mascot('wave', 'happy')}</div><div class="say"><h1>${t.setup.welcome}</h1>${t.setup.intro}</div></div>
<div class="row" style="justify-content:space-between"><h2>${t.setup.cityTitle}</h2>${n}</div><p class="dim" style="margin:4px 0 14px">${t.setup.cityHint}</p>
<label class="field">${t.settings.city}<select class="in" id="setCity">${cityOptions(setup.city)}</select></label>
${setup.city === 'custom' ? `<div class="row"><label class="field grow">${t.f.lat}<input class="in" id="setLat" type="number" step="any" inputmode="text" value="${h(setup.lat)}"></label><label class="field grow">${t.f.lng}<input class="in" id="setLng" type="number" step="any" inputmode="text" value="${h(setup.lng)}"></label></div>` : ''}
<p class="err" role="alert">${setup.error}</p><p class="dim sm">${t.prayer.approx}</p>
<div class="nav row">${btn('setupNext', t.c.next, ok || setup.city === 'custom' ? '' : 'disabled', 'pri grow')}${btn('import', t.setup.haveBackup, '', '')}</div>`;
  }
  return `<div class="row" style="justify-content:space-between"><h1>${t.setup.itemsTitle}</h1>${n}</div><p class="dim" style="margin-top:6px">${t.setup.itemsHint}</p>
<div class="grp">${GROUPS.map(g => `<h3>${t.groups[g]}</h3><div class="pills">${SUGGESTED.filter(x => x.group === g).map(x => { const on = setup.picks.has(x.id); return `<button data-a="pick" data-id="${x.id}" aria-pressed="${on}"><i>${on ? '✓' : ''}</i>${x.name}</button>`; }).join('')}</div>`).join('')}</div>
<div class="nav row">${btn('setupDone', t.setup.finish, '', 'pri grow')}${btn('setupBack', t.c.back)}</div>`;
}
