import { Capacitor, registerPlugin } from '@capacitor/core';

const native = registerPlugin('HayatiStore');

const sqlite = {
  readAll: async () => (await native.readAll()).rows,
  write: rows => native.write({ rows })
};

/** للتطوير في المتصفح فقط. التطبيق المثبّت يستخدم SQLite دائمًا. */
const browser = {
  readAll: async () => Object.values(JSON.parse(localStorage.getItem('hayati-dev') || '{}')).filter(r => !r.deleted_at).map(r => [r.collection, r.id, r.data]),
  async write(rows) {
    const all = JSON.parse(localStorage.getItem('hayati-dev') || '{}');
    for (const r of rows) all[r.collection + '/' + r.id] = r;
    localStorage.setItem('hayati-dev', JSON.stringify(all));
  }
};

export const backend = () => Capacitor.isNativePlatform() ? sqlite : browser;
