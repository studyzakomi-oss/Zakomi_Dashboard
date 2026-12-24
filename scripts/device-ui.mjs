/* يقود التطبيق المثبّت على المحاكي عبر WebView DevTools: تشغيل أول، حفظ، تنبيهات، تدوير، إعادة تشغيل. */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const PKG = 'org.hayati.app.debug', OUT = 'device-report/';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 28 }).toString().trim();
const sh = cmd => adb('shell', cmd);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, f, seconds = 60) => {
  let last;
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(500)) try { const v = await f(); if (v) return v; } catch (e) { last = e; }
  throw new Error('انتهت المهلة: ' + what + (last ? ' - ' + last.message : ''));
};
const shot = n => writeFileSync(OUT + n + '.png', execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 }));

let ws, id = 0;
async function attach() {
  ws?.close();
  const pid = await until('العملية', () => sh(`pidof ${PKG}`));
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const page = await until('الصفحة', async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page'));
  ws = new WebSocket(page.webSocketDebuggerUrl.replace(/\/\/[^/]+/, '//127.0.0.1:9333'));
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
}
const run = expression => new Promise((ok, no) => {
  const me = ++id, wait = setTimeout(() => no(new Error('لا رد: ' + expression)), 30000);
  const on = e => { const m = JSON.parse(e.data); if (m.id !== me) return; clearTimeout(wait); ws.removeEventListener('message', on); m.result.exceptionDetails ? no(new Error(JSON.stringify(m.result.exceptionDetails.exception?.description))) : ok(m.result.result.value); };
  ws.addEventListener('message', on);
  ws.send(JSON.stringify({ id: me, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
});
const has = sel => until(sel, () => run(`!!document.querySelector(${JSON.stringify(sel)})`));
const click = async sel => { await has(sel); await run(`document.querySelector(${JSON.stringify(sel)}).click()`); await sleep(400); };
const launch = async () => { sh(`am start -W -n ${PKG}/org.hayati.app.MainActivity`); await attach(); };
const alarms = () => sh('dumpsys alarm').split('\n').filter(l => l.includes('org.hayati.app.FIRE')).length;

sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS || true`);
sh(`appops set ${PKG} SCHEDULE_EXACT_ALARM allow || true`);
await launch();
await has('#setCity');
console.log('✓ يفتح التطبيق دون صلاحية إنترنت. WebView:', await run('navigator.userAgent.match(/Chrome\\/[\\d.]+/)[0]'));
shot('1-setup');

await run(`(() => { const s = document.querySelector('#setCity'); s.value = 'cairo'; s.onchange(); })()`);
await sleep(300);
await click('[data-a=setupNext]');
await click('[data-a=setupDone]');
await click('[data-a=habit][data-id=am]');
await has('[data-a=habit][data-id=am][aria-pressed=true]');
assert.equal(await run(`document.fonts.load('16px "IBM Plex Sans Arabic"', 'حياتي').then(f => f.length > 0)`), true);
shot('2-today');

await run(`location.hash = 'prayer'`);
for (const p of ['fajr', 'isha']) { await click(`[data-a=alarm][data-id=${p}]`); await has(`[data-a=alarm][data-id=${p}][aria-checked=true]`); }
await until('جدولة التنبيه', () => alarms() > 0);
console.log('✓ التنبيه مجدول');
shot('3-prayer');

sh(`am force-stop ${PKG}`);
await launch();
await has('[data-a=habit][data-id=am][aria-pressed=true]');
console.log('✓ البيانات باقية بعد الإغلاق القسري');

sh('settings put system accelerometer_rotation 0');
sh('settings put system user_rotation 1');
await until('التدوير', () => run('innerWidth > innerHeight'));
await has('[data-a=habit][data-id=am][aria-pressed=true]');
await sleep(1000);
shot('4-landscape');
sh('settings put system user_rotation 0');
console.log('✓ تدوير الشاشة');

ws.close();
adb('reboot');
await sleep(5000);
adb('wait-for-device');
await until('الإقلاع', () => sh('getprop sys.boot_completed') === '1', 240);
await until('إعادة الجدولة بعد التشغيل', () => alarms() > 0, 120);
console.log('✓ التنبيهات عادت بعد إعادة التشغيل، دون فتح التطبيق');
process.exit(0);
