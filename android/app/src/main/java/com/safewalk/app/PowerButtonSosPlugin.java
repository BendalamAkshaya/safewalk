package com.safewalk.app;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

/**
 * Plugin to manage power button SOS settings and emergency contact storage
 * for background access by PowerButtonAccessibilityService
 */
@CapacitorPlugin(name = "PowerButtonSos")
public class PowerButtonSosPlugin extends Plugin {
    private static final String PREFS_NAME = "SafeWalkPrefs";
    private static final String KEY_SOS_ENABLED = "power_button_sos_enabled";
    private static final String KEY_EMERGENCY_CONTACTS = "emergency_contacts";
    private static final String KEY_USER_NAME = "user_name";
    private static final String KEY_USER_LOCATION = "last_known_location";

    @PluginMethod
    public void setEmergencyContacts(PluginCall call) {
        JSArray contactsArray = call.getArray("contacts");

        if (contactsArray == null) {
            call.reject("Missing contacts array");
            return;
        }

        try {
            // Convert JSArray to JSON string for storage
            String contactsJson = contactsArray.toString();

            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                    .putString(KEY_EMERGENCY_CONTACTS, contactsJson)
                    .apply();

            JSObject result = new JSObject();
            result.put("success", true);
            result.put("count", contactsArray.length());
            call.resolve(result);

        } catch (Exception e) {
            call.reject("Failed to store emergency contacts", e);
        }
    }

    @PluginMethod
    public void getEmergencyContacts(PluginCall call) {
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String contactsJson = prefs.getString(KEY_EMERGENCY_CONTACTS, null);

            JSObject result = new JSObject();
            if (contactsJson != null) {
                result.put("contacts", new JSArray(contactsJson));
            } else {
                result.put("contacts", new JSArray());
            }

            call.resolve(result);

        } catch (JSONException e) {
            call.reject("Failed to retrieve emergency contacts", e);
        }
    }

    @PluginMethod
    public void setPowerButtonSosEnabled(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled", true);

        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putBoolean(KEY_SOS_ENABLED, enabled)
                .apply();

        JSObject result = new JSObject();
        result.put("enabled", enabled);
        call.resolve(result);
    }

    @PluginMethod
    public void isPowerButtonSosEnabled(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_SOS_ENABLED, true);

        JSObject result = new JSObject();
        result.put("enabled", enabled);
        call.resolve(result);
    }

    @PluginMethod
    public void setUserName(PluginCall call) {
        String userName = call.getString("name");

        if (userName == null) {
            call.reject("Missing user name");
            return;
        }

        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putString(KEY_USER_NAME, userName)
                .apply();

        JSObject result = new JSObject();
        result.put("success", true);
        call.resolve(result);
    }

    @PluginMethod
    public void updateLocation(PluginCall call) {
        Double latitude = call.getDouble("latitude");
        Double longitude = call.getDouble("longitude");

        if (latitude == null || longitude == null) {
            call.reject("Missing latitude or longitude");
            return;
        }

        String locationJson = String.format("{\"latitude\":%f,\"longitude\":%f,\"timestamp\":%d}",
                latitude, longitude, System.currentTimeMillis());

        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putString(KEY_USER_LOCATION, locationJson)
                .apply();

        JSObject result = new JSObject();
        result.put("success", true);
        call.resolve(result);
    }
}
