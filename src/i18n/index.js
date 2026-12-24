/*
 * لإضافة لغة: انسخ ar.js باسم لغتك، ترجم القيم، ثم أضفها إلى LOCALES.
 * dir و lang يُطبَّقان على الصفحة تلقائيًا.
 */
import ar from './ar.js';

const LOCALES = { ar };
const wanted = (globalThis.navigator?.language || 'ar').slice(0, 2);
export const t = LOCALES[wanted] || LOCALES.ar;
