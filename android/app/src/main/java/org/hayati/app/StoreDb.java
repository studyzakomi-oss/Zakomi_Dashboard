package org.hayati.app;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * جدول واحد لكل السجلات، بالحقول التي تحتاجها المزامنة لاحقًا.
 * الحذف علامة (deleted_at) وليس إزالة للصف، كي تعرف الأجهزة الأخرى به مستقبلًا.
 */
class StoreDb extends SQLiteOpenHelper {

    private static final int VERSION = 1;

    StoreDb(Context context, String name) {
        super(context, name, null, VERSION);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL(
            "CREATE TABLE records (" +
            "collection TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL," +
            "updated_at INTEGER NOT NULL, deleted_at INTEGER, device_id TEXT NOT NULL," +
            "PRIMARY KEY (collection, id)) WITHOUT ROWID"
        );
        db.execSQL("CREATE INDEX records_updated ON records (updated_at)");
        db.execSQL("CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
        // معرّف عشوائي لا علاقة له بعتاد الجهاز
        db.execSQL("INSERT INTO meta VALUES ('device_id', ?)", new Object[] { UUID.randomUUID().toString() });
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int from, int to) {
        // أضف هنا ترحيل كل إصدار: if (from < 2) { ... }
    }

    String deviceId() {
        try (Cursor c = getReadableDatabase().rawQuery("SELECT value FROM meta WHERE key = 'device_id'", null)) {
            c.moveToFirst();
            return c.getString(0);
        }
    }

    /** السجلات غير المحذوفة: [[collection, id, data], ...] */
    JSONArray live() {
        JSONArray rows = new JSONArray();
        try (
            Cursor c = getReadableDatabase().rawQuery("SELECT collection, id, data FROM records WHERE deleted_at IS NULL", null)
        ) {
            while (c.moveToNext()) {
                rows.put(new JSONArray().put(c.getString(0)).put(c.getString(1)).put(c.getString(2)));
            }
        }
        return rows;
    }

    /** كل الصفوف في معاملة واحدة: إما أن تُحفظ كلها أو لا يُحفظ شيء. */
    void write(JSONArray rows) throws JSONException {
        String device = deviceId();
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            for (int i = 0; i < rows.length(); i++) {
                JSONObject r = rows.getJSONObject(i);
                ContentValues v = new ContentValues();
                v.put("collection", r.getString("collection"));
                v.put("id", r.getString("id"));
                v.put("data", r.getString("data"));
                v.put("updated_at", r.getLong("updated_at"));
                if (r.isNull("deleted_at")) v.putNull("deleted_at");
                else v.put("deleted_at", r.getLong("deleted_at"));
                v.put("device_id", device);
                if (db.insertWithOnConflict("records", null, v, SQLiteDatabase.CONFLICT_REPLACE) == -1) {
                    throw new IllegalStateException("insert failed");
                }
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }
}
