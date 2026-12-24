/*
 * طبقة التخزين الوحيدة في التطبيق. واجهتها: doc(path) وcollection(name) وbatch(writes).
 * كل كتابة تصل إلى القرص أولًا، ثم تُحدَّث الذاكرة ويُبلَّغ المستمعون.
 * backend = { readAll(): [[collection, id, json]], write(rows) }
 * كل صف: collection, id, data, updated_at, deleted_at، ويضيف الجانب الأصلي device_id.
 */
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

export const merge = (a, b) => {
  const o = { ...a };
  for (const k of Object.keys(b)) o[k] = isObj(b[k]) ? merge(isObj(o[k]) ? o[k] : {}, b[k]) : b[k];
  return o;
};

export async function openStore(backend, now = Date.now) {
  const mem = new Map(), listeners = new Map();
  const coll = c => mem.get(c) || mem.set(c, new Map()).get(c);
  for (const [c, id, json] of await backend.readAll()) coll(c).set(id, JSON.parse(json));

  const snap = c => ({ docs: [...coll(c)].map(([id, v]) => ({ id, data: () => v })), metadata: { fromCache: false } });
  const emit = c => listeners.get(c)?.forEach(f => f(snap(c)));

  let tail = Promise.resolve(), clock = 0;
  /** make() تُستدعى عند دور الكتابة، فترى آخر قيمة محفوظة */
  function commit(make) {
    const run = tail.then(async () => {
      const writes = make();
      if (!writes.length) return;
      clock = Math.max(clock + 1, now());
      await backend.write(writes.map(w => ({
        collection: w.collection, id: w.id,
        data: JSON.stringify(w.deleted ? coll(w.collection).get(w.id) || {} : w.data),
        updated_at: clock, deleted_at: w.deleted ? clock : null
      })));
      const touched = new Set();
      for (const w of writes) {
        if (w.deleted) coll(w.collection).delete(w.id);
        else coll(w.collection).set(w.id, JSON.parse(JSON.stringify(w.data)));
        touched.add(w.collection);
      }
      touched.forEach(emit);
    });
    tail = run.catch(() => {});
    return run;
  }

  return {
    doc(path) {
      const [collection, id] = path.split('/');
      return {
        id,
        get: async () => ({ id, exists: coll(collection).has(id), data: () => coll(collection).get(id) }),
        set: data => commit(() => [{ collection, id, data }]),
        update: data => commit(() => {
          const old = coll(collection).get(id);
          if (!old) throw Object.assign(new Error('no document'), { code: 'invalid_argument' });
          return [{ collection, id, data: merge(old, data) }];
        }),
        delete: () => commit(() => coll(collection).has(id) ? [{ collection, id, deleted: true }] : [])
      };
    },
    collection: c => ({
      onSnapshot(next) {
        if (!listeners.has(c)) listeners.set(c, new Set());
        listeners.get(c).add(next);
        next(snap(c));
        return () => listeners.get(c).delete(next);
      }
    }),
    /** عدة كتابات تنجح كلها أو تفشل كلها: [{collection, id, data}] أو [{collection, id, deleted: true}] */
    batch: writes => commit(() => writes)
  };
}
