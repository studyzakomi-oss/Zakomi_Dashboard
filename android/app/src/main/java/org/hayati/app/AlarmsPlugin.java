package org.hayati.app;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "HayatiAlarms",
    permissions = @Permission(alias = "notify", strings = { Manifest.permission.POST_NOTIFICATIONS })
)
public class AlarmsPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        Alarms.replace(
            getContext(),
            call.getArray("items", new JSArray()),
            call.getString("channel", "Prayer"),
            call.getString("events", "Events")
        );
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject out = new JSObject();
        out.put("enabled", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        out.put("exact", Alarms.canExact(getContext()));
        call.resolve(out);
    }

    @PluginMethod
    public void ask(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notify") != PermissionState.GRANTED) {
            requestPermissionForAlias("notify", call, "asked");
        } else {
            status(call);
        }
    }

    @PermissionCallback
    private void asked(PluginCall call) {
        status(call);
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        open(call, new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()));
    }

    @PluginMethod
    public void openExactSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            open(call, new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getContext().getPackageName())));
        } else {
            call.resolve();
        }
    }

    private void open(PluginCall call, Intent intent) {
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("no settings screen", "unavailable", e);
        }
    }
}
