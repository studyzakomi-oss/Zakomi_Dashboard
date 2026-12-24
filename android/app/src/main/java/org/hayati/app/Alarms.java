package org.hayati.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * تُحفظ قائمة التنبيهات القادمة، ويُجدول منها تنبيه واحد فقط في كل مرة.
 * عند انطلاقه، أو بعد إعادة التشغيل أو تغيير الساعة أو الصلاحية، يُجدول التالي.
 */
final class Alarms {

    static final String FIRE = "org.hayati.app.FIRE";
    private static final String CHANNEL = "prayer";
    private static final String EVENTS = "events";

    private Alarms() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("alarms", Context.MODE_PRIVATE);
    }

    static void replace(Context c, JSONArray items, String channelName, String eventsName) {
        run(c); // لا يضيع تنبيه حان وقته لحظة التحديث
        prefs(c).edit().putString("items", items.toString()).putString("channel", channelName).putString("events", eventsName).commit();
        run(c);
    }

    static JSONArray items(Context c) {
        try {
            return new JSONArray(prefs(c).getString("items", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static synchronized void run(Context c) {
        JSONArray items = items(c);
        long now = System.currentTimeMillis();
        long[] at = new long[items.length()];
        for (int i = 0; i < at.length; i++) at[i] = items.optJSONObject(i).optLong("at");

        long last = Math.min(prefs(c).getLong("last", now), now);
        prefs(c).edit().putLong("last", now).commit();
        for (int i = 0; i < at.length; i++) if (AlarmPlan.due(at[i], last, now)) show(c, items.optJSONObject(i));

        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent pi = PendingIntent.getBroadcast(
            c,
            1,
            new Intent(c, AlarmReceiver.class).setAction(FIRE),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        int next = AlarmPlan.next(at, now);
        if (next < 0) am.cancel(pi);
        else if (canExact(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at[next], pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at[next], pi);
    }

    static boolean canExact(Context c) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    private static void show(Context c, JSONObject item) {
        NotificationManagerCompat nm = NotificationManagerCompat.from(c);
        if (!nm.areNotificationsEnabled()) return;
        boolean event = item.optBoolean("event");
        String channel = event ? EVENTS : CHANNEL;
        c
            .getSystemService(NotificationManager.class)
            .createNotificationChannel(
                new NotificationChannel(
                    channel,
                    event ? prefs(c).getString("events", "Events") : prefs(c).getString("channel", "Prayer"),
                    NotificationManager.IMPORTANCE_HIGH
                )
            );
        PendingIntent open = PendingIntent.getActivity(
            c,
            2,
            new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        try {
            nm.notify(
                item.optInt("id", 1),
                new NotificationCompat.Builder(c, channel)
                    .setSmallIcon(R.drawable.ic_notify)
                    .setColor(0xFF001F55)
                    .setContentTitle(item.optString("title"))
                    .setContentText(item.optString("body"))
                    .setCategory(NotificationCompat.CATEGORY_REMINDER)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setWhen(item.optLong("at"))
                    .setShowWhen(true)
                    .setAutoCancel(true)
                    .setContentIntent(open)
                    .build()
            );
        } catch (SecurityException ignored) {
            // سُحبت الصلاحية بين الفحص والعرض
        }
    }
}
