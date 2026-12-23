package org.hayati.app;

import android.database.sqlite.SQLiteFullException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "HayatiStore")
public class StorePlugin extends Plugin {

    private StoreDb db;

    @Override
    public void load() {
        db = new StoreDb(getContext(), "hayati.db");
    }

    @PluginMethod
    public void readAll(PluginCall call) {
        try {
            JSObject out = new JSObject();
            out.put("rows", db.live());
            call.resolve(out);
        } catch (Exception e) {
            call.reject("load failed", "load_failed", e);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        try {
            db.write(call.getArray("rows"));
            call.resolve();
        } catch (SQLiteFullException e) {
            call.reject("storage full", "quota_exceeded", e);
        } catch (Exception e) {
            call.reject("write failed", "write_failed", e);
        }
    }

    @Override
    protected void handleOnDestroy() {
        db.close();
    }
}
