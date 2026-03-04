package com.safewalk;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;
import android.widget.Toast;
import androidx.core.content.ContextCompat;

/**
 * Accessibility Service to detect power button presses for emergency SOS
 * trigger.
 * This service listens for power button key events and triggers SOS when
 * the user presses the power button 3 times within 2 seconds.
 */
public class PowerButtonAccessibilityService extends AccessibilityService {
    private static final String TAG = "PowerButtonSOS";
    private static final int PRESS_COUNT_THRESHOLD = 3;
    private static final long TIME_WINDOW_MS = 2000; // 2 seconds
    private static final String PREFS_NAME = "SafeWalkPrefs";
    private static final String KEY_SOS_ENABLED = "power_button_sos_enabled";

    private int pressCount = 0;
    private long lastPressTime = 0;
    private Handler resetHandler = new Handler(Looper.getMainLooper());
    private Runnable resetRunnable;

    @Override
    public void onCreate() {
        super.onCreate();
        Log.d(TAG, "PowerButtonAccessibilityService created");

        resetRunnable = () -> {
            if (pressCount > 0) {
                Log.d(TAG, "Resetting press count (timeout)");
                pressCount = 0;
            }
        };
    }

    @Override
    protected boolean onKeyEvent(KeyEvent event) {
        // Only process power button key events
        if (event.getKeyCode() != KeyEvent.KEYCODE_POWER) {
            return super.onKeyEvent(event);
        }

        // Only process key down events to avoid double counting
        if (event.getAction() != KeyEvent.ACTION_DOWN) {
            return super.onKeyEvent(event);
        }

        // Check if power button SOS is enabled
        if (!isSosEnabled()) {
            return super.onKeyEvent(event);
        }

        handlePowerButtonPress();

        // Don't consume the event - let the system handle it normally
        return super.onKeyEvent(event);
    }

    private void handlePowerButtonPress() {
        long currentTime = System.currentTimeMillis();
        long timeSinceLastPress = currentTime - lastPressTime;

        // Reset count if too much time has passed
        if (timeSinceLastPress > TIME_WINDOW_MS) {
            pressCount = 0;
            Log.d(TAG, "Press count reset (time window exceeded)");
        }

        pressCount++;
        lastPressTime = currentTime;

        Log.d(TAG, "Power button pressed. Count: " + pressCount + "/" + PRESS_COUNT_THRESHOLD);

        // Cancel any pending reset
        resetHandler.removeCallbacks(resetRunnable);

        if (pressCount >= PRESS_COUNT_THRESHOLD) {
            Log.i(TAG, "SOS TRIGGERED by power button (3 presses detected)");
            triggerSOS();
            pressCount = 0; // Reset immediately after triggering
        } else {
            // Schedule reset after time window
            resetHandler.postDelayed(resetRunnable, TIME_WINDOW_MS);
        }
    }

    private void triggerSOS() {
        try {
            // Show immediate feedback
            showToast("🚨 Emergency SOS Activated!");

            // Get stored emergency contacts and location
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String contactsJson = prefs.getString("emergency_contacts", null);

            if (contactsJson == null || contactsJson.isEmpty()) {
                showToast("⚠️ No emergency contacts configured");
                Log.w(TAG, "SOS triggered but no emergency contacts found");
                return;
            }

            // Parse contacts and trigger SOS service
            // The SosService will handle location fetching and SMS sending
            Intent serviceIntent = new Intent(this, SosService.class);
            serviceIntent.putExtra("trigger_source", "power_button");
            serviceIntent.putExtra("contacts_json", contactsJson);

            ContextCompat.startForegroundService(this, serviceIntent);

            Log.i(TAG, "SosService started from power button trigger");

        } catch (Exception e) {
            Log.e(TAG, "Failed to trigger SOS", e);
            showToast("❌ SOS trigger failed: " + e.getMessage());
        }
    }

    private boolean isSosEnabled() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_SOS_ENABLED, true); // Enabled by default
    }

    private void showToast(String message) {
        new Handler(Looper.getMainLooper())
                .post(() -> Toast.makeText(getApplicationContext(), message, Toast.LENGTH_SHORT).show());
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        // We don't need to handle accessibility events for this use case
        // We only care about key events (power button)
    }

    @Override
    public void onInterrupt() {
        Log.d(TAG, "PowerButtonAccessibilityService interrupted");
    }

    @Override
    public void onDestroy() {
        resetHandler.removeCallbacks(resetRunnable);
        super.onDestroy();
        Log.d(TAG, "PowerButtonAccessibilityService destroyed");
    }
}
