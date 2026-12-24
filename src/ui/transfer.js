/* تصدير النسخة واستيرادها */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { t } from '../i18n/index.js';
import { today } from '../lib/dates.js';
import { exportText, parseImport, planImport } from '../lib/transfer.js';
import { batch, patch, S, toast } from '../state.js';
import { $, btn, h } from './parts.js';

const Files = registerPlugin('HayatiFiles');
const native = Capacitor.isNativePlatform();
const MAX = 20 * 1024 * 1024;
const fileName = () => `hayati-${today()}.json`;

/** يعرف الاقتراح متى أُخذت آخر نسخة */
const saved = () => patch('settings', 'main', { exported: today() });

function download() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([exportText(S)], { type: 'application/json' }));
  a.download = fileName();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  saved();
}
export async function exportShare() {
  if (!native) return download();
  try { await Files.share({ name: fileName(), text: exportText(S) }); saved(); } catch { toast(t.settings.shareFailed); }
}
export async function exportFile() {
  if (!native) return download();
  try { if ((await Files.save({ name: fileName(), text: exportText(S) })).saved) { toast(t.settings.saved); saved(); } } catch { toast(t.settings.shareFailed); }
}
export const exportCopy = () => navigator.clipboard.writeText(exportText(S)).then(() => { toast(t.settings.copied); saved(); }, () => toast(t.settings.copyFailed));

let parsed = null, prefer = 'file';

export function openImport() {
  const g = $('dlg');
  parsed = null;
  prefer = 'file';
  g.className = '';
  g.innerHTML = `<h2 id="dT">${t.imp.title}</h2><p class="dim" style="margin:8px 0 14px">${t.imp.intro}</p><input type="file" id="impFile" hidden>${btn('importPick', t.imp.file, 'style="width:100%"', 'pri')}<label style="margin-top:14px">${t.imp.paste}<textarea class="in" id="impText" dir="ltr" spellcheck="false"></textarea></label><p id="ferr" class="err" role="alert"></p><div class="row" style="margin-top:10px">${btn('importRead', t.imp.read, '', 'b grow')}${btn('close', t.c.cancel, '', '')}</div>`;
  $('impFile').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX) return error('too_big');
    try { read(await file.text()); } catch { error('unreadable'); }
  };
  if (!g.open) g.showModal();
}
export const importPick = () => $('impFile').click();
export const importRead = () => read($('impText').value);
const error = code => { $('ferr').textContent = t.imp[code] || t.imp.unreadable; };

function read(text) {
  if (text.length > MAX) return error('too_big');
  try { parsed = parseImport(text); } catch (e) { return error(e.code); }
  summary();
}

function summary() {
  const { summary: rows, total } = planImport(S, parsed.data, prefer), used = Object.entries(rows).filter(([, r]) => r.added + r.updated + r.same);
  const nothing = !total.added && !total.updated && !total.conflicts, g = $('dlg');
  g.innerHTML = `<h2 id="dT">${t.imp.title}</h2><table class="sumt" style="margin:12px 0"><tr><th>${t.imp.section}</th><th>${t.imp.added}</th><th>${t.imp.updated}</th><th>${t.imp.same}</th></tr>${used.map(([c, r]) => `<tr><td>${t.imp.names[c]}</td><td class="num">${r.added}</td><td class="num">${r.updated}</td><td class="num">${r.same}</td></tr>`).join('')}</table>
${nothing ? `<p>${t.imp.nothing}</p>` : `<p class="dim sm">${t.imp.keep} ${t.imp.hidden}</p>`}
${parsed.skipped ? `<p class="sm" style="margin-top:8px">${t.imp.skipped(parsed.skipped)}</p>` : ''}${parsed.unknown.length ? `<p class="sm" style="margin-top:8px">${h(t.imp.unknown(parsed.unknown.slice(0, 5).join('، ')))}</p>` : ''}
${total.conflicts ? `<fieldset style="border:0;padding:0;margin:14px 0 0"><legend>${t.imp.conflicts(total.conflicts)}</legend>${[['file', t.imp.useFile], ['device', t.imp.useDevice]].map(([v, n]) => `<label class="row" style="display:flex;min-height:44px"><input type="radio" name="prefer" value="${v}" ${prefer === v ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>` : ''}
<div class="row" style="margin-top:14px">${nothing ? '' : btn('importRun', t.imp.run, '', 'pri grow')}${btn('close', nothing ? t.c.close : t.c.cancel)}</div>`;
  g.querySelectorAll('[name=prefer]').forEach(r => { r.onchange = () => { prefer = r.value; summary(); }; });
}

export async function importRun() {
  const plan = planImport(S, parsed.data, prefer);
  $('dlg').close();
  if (await batch(plan.writes)) toast(t.imp.finished(plan.total.added, plan.total.updated));
}
