import { describe, expect, it } from 'vitest';
import { openStore } from '../src/storage/store.js';

function disk() {
  const rows = new Map();
  return {
    rows, fail: false, writes: 0,
    readAll: async () => [...rows.values()].filter(r => r.deleted_at === null).map(r => [r.collection, r.id, r.data]),
    async write(list) { this.writes++; if (this.fail) throw Object.assign(new Error('full'), { code: 'quota_exceeded' }); list.forEach(r => rows.set(r.collection + '/' + r.id, r)); }
  };
}
const read = (db, c) => { let o; db.collection(c).onSnapshot(s => { o = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); })(); return o; };

describe('طبقة التخزين', () => {
  it('تبقى البيانات بعد إعادة الفتح', async () => {
    const d = disk(), a = await openStore(d);
    await a.doc('tasks/1').set({ title: 'أ', x: { y: 1 } });
    await a.doc('tasks/1').update({ x: { z: 2 } });
    expect(read(await openStore(d), 'tasks')).toEqual({ 1: { title: 'أ', x: { y: 1, z: 2 } } });
  });
  it('تحديث سجل غير موجود يفشل برمز معروف', async () => {
    const db = await openStore(disk());
    await expect(db.doc('days/x').update({})).rejects.toMatchObject({ code: 'invalid_argument' });
  });
  it('الكتابات المتزامنة لا يضيع بعضها بعضًا', async () => {
    const db = await openStore(disk());
    await db.doc('days/d').set({ habits: {} });
    await Promise.all(['a', 'b', 'c'].map(k => db.doc('days/d').update({ habits: { [k]: true } })));
    expect(read(db, 'days').d.habits).toEqual({ a: true, b: true, c: true });
  });
  it('الحذف علامة، ووقت التعديل يتزايد دائمًا', async () => {
    const d = disk(), db = await openStore(d, () => 1000);
    await db.doc('tasks/1').set({ title: 'أ' });
    const t1 = d.rows.get('tasks/1').updated_at;
    await db.doc('tasks/1').delete();
    const r = d.rows.get('tasks/1');
    expect(r.deleted_at).toBe(r.updated_at);
    expect(r.updated_at).toBeGreaterThan(t1);
    expect(JSON.parse(r.data)).toEqual({ title: 'أ' });
    expect(read(db, 'tasks')).toEqual({});
  });
  it('فشل القرص لا يغيّر الذاكرة ولا يوقف ما بعده', async () => {
    const d = disk(), db = await openStore(d);
    d.fail = true;
    await expect(db.doc('tasks/1').set({ title: 'أ' })).rejects.toMatchObject({ code: 'quota_exceeded' });
    expect(read(db, 'tasks')).toEqual({});
    d.fail = false;
    await db.batch([{ collection: 'tasks', id: '2', data: { title: 'ب' } }, { collection: 'habits', id: 'am', data: { name: 'ج' } }]);
    expect(d.writes).toBe(2);
    expect(read(db, 'habits')).toEqual({ am: { name: 'ج' } });
  });
});
