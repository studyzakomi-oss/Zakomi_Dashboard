package org.hayati.app;

import static org.junit.Assert.*;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import android.service.notification.StatusBarNotification;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** ما لا يُختبر إلا على نظام Android حقيقي: SQLite والتنبيهات. */
@RunWith(AndroidJUnit4.class)
public class DeviceTest {

    private final Context c = InstrumentationRegistry.getInstrumentation().getTargetContext();

    @Before
    public void clean() {
        c.deleteDatabase("test.db");
        c.getSharedPreferences("alarms", 0).edit().clear().commit();
        c.getSystemService(NotificationManager.class).cancelAll();
    }

    private static JSONObject row(String id, String data, Object deleted) throws Exception {
        return new JSONObject()
            .put("collection", "tasks")
            .put("id", id)
            .put("data", data)
            .put("updated_at", 1L)
            .put("deleted_at", deleted == null ? JSONObject.NULL : deleted);
    }

    @Test
    public void storePersistsAndHidesDeleted() throws Exception {
        String device;
        try (StoreDb db = new StoreDb(c, "test.db")) {
            db.write(new JSONArray().put(row("a", "{\"title\":\"مهمة\"}", null)).put(row("b", "{}", null)));
            db.write(new JSONArray().put(row("b", "{}", 5L)));
            device = db.deviceId();
        }
        try (StoreDb db = new StoreDb(c, "test.db")) {
            assertEquals(1, db.live().length());
            assertEquals("{\"title\":\"مهمة\"}", db.live().getJSONArray(0).getString(2));
            assertEquals(device, db.deviceId());
        }
    }

    @Test
    public void failedBatchChangesNothing() throws Exception {
        try (StoreDb db = new StoreDb(c, "test.db")) {
            try {
                db.write(new JSONArray().put(row("a", "{}", null)).put(new JSONObject()));
                fail();
            } catch (org.json.JSONException expected) {}
            assertEquals(0, db.live().length());
        }
    }

    private static JSONObject item(long at, String title) throws Exception {
        return new JSONObject().put("at", at).put("title", title).put("body", "x");
    }

    private String shown() {
        for (StatusBarNotification n : c.getSystemService(NotificationManager.class).getActiveNotifications()) {
            if (n.getNotification().getChannelId().equals("prayer")) return n.getNotification().extras.getString("android.title");
        }
        return null;
    }

    @Test
    public void alarmFiresThroughTheSystem() throws Exception {
        long now = System.currentTimeMillis();
        Alarms.replace(c, new JSONArray().put(item(now + 3000, "soon")).put(item(now + 86400000L, "later")), "Prayer", "Events");
        assertNull(shown());
        for (int i = 0; i < 120 && shown() == null; i++) SystemClock.sleep(500);
        assertEquals("soon", shown());
    }

    @Test
    public void afterRebootStaleTimesStaySilent() throws Exception {
        long now = System.currentTimeMillis();
        c
            .getSharedPreferences("alarms", 0)
            .edit()
            .putString("items", new JSONArray().put(item(now - 5 * 3600000L, "old")).put(item(now + 3600000L, "next")).toString())
            .putLong("last", now - 6 * 3600000L)
            .commit();
        new AlarmReceiver().onReceive(c, new Intent(Intent.ACTION_BOOT_COMPLETED));
        SystemClock.sleep(500);
        assertNull(shown());
    }
}
