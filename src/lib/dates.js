/* التواريخ: مفتاح اليوم 'YYYY-MM-DD' بتوقيت الجهاز. يبدأ اليوم عند منتصف الليل. */
export const p2 = n => String(n).padStart(2, '0');
export const key = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
/** منتصف النهار، كي لا يغيّر التوقيت الصيفي اليوم عند الجمع والطرح */
export const toDate = k => { const [y, m, d] = k.split('-'); return new Date(+y, m - 1, +d, 12); };
export const add = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return key(d); };
export const today = () => key(new Date());
export const diff = (a, b) => Math.round((toDate(a) - toDate(b)) / 864e5);
export const weekday = k => toDate(k).getDay();
export const lastDays = (n, end = today()) => Array.from({ length: n }, (_, i) => add(end, i - n + 1));
export const addMonths = (ym, n) => { const [y, m] = ym.split('-'); return key(new Date(+y, m - 1 + n, 1, 12)).slice(0, 7); };
export const monthDays = ym => { const [y, m] = ym.split('-').map(Number); return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => ym + '-' + p2(i + 1)); };
export const nowMinutes = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export const hm = m => { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); };
