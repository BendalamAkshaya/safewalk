package com.safewalk;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.telephony.SmsManager;
import android.util.Log;
import android.widget.Toast;
import androidx.core.app.NotificationCompat;
import com.safewalk.app.MainActivity;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;

public class SosService extends Service {
    private static final String TAG = "SosService";
    private static final String CHANNEL_ID = "sos_sms_channel";
    private static final String SENT_ACTION = "SMS_SENT";
    private static final int NOTIFICATION_ID = 9999;
    private static final String PREFS_NAME = "SafeWalkPrefs";
    private static boolean isRunning = false;

    private BroadcastReceiver smsSentReceiver;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        registerSmsReceiver();
        Log.d(TAG, "SosService created");
    }

    private void showToast(String message) {
        new Handler(Looper.getMainLooper())
                .post(() -> Toast.makeText(getApplicationContext(), "SOS: " + message, Toast.LENGTH_LONG).show());
    }

    private void registerSmsReceiver() {
        smsSentReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String phoneNumber = intent.getStringExtra("phoneNumber");
                switch (getResultCode()) {
                    case Activity.RESULT_OK:
                        Log.i(TAG, "DELIVERY SUCCESS: SMS sent to " + phoneNumber);
                        break;
                    default:
                        String errorMsg = "Failed to send SMS to " + phoneNumber;
                        if (getResultCode() == SmsManager.RESULT_ERROR_NO_SERVICE)
                            errorMsg += " (No Network Service)";
                        else if (getResultCode() == SmsManager.RESULT_ERROR_RADIO_OFF)
                            errorMsg += " (Airplane Mode?)";
                        else if (getResultCode() == SmsManager.RESULT_ERROR_GENERIC_FAILURE) {
                            errorMsg += " (Permission Blocked by Phone Security)";
                            // Detect OEM and show device-specific fix guidance
                            String manufacturer = Build.MANUFACTURER.toLowerCase();
                            String oemGuide;
                            if (manufacturer.contains("realme") || manufacturer.contains("oppo")) {
                                oemGuide = "REALME/OPPO FIX: Go to Phone Settings → Privacy/Security → Special App Access → Send SMS in background → Allow Safe Walk";
                            } else if (manufacturer.contains("xiaomi") || manufacturer.contains("redmi")
                                    || manufacturer.contains("poco")) {
                                oemGuide = "XIAOMI FIX: Go to Security Settings → Enable 'Send SMS in background' for Safe Walk";
                            } else if (manufacturer.contains("vivo") || manufacturer.contains("iqoo")) {
                                oemGuide = "VIVO FIX: Go to iManager → App Manager → Safe Walk → Permissions → Allow background SMS";
                            } else if (manufacturer.contains("huawei") || manufacturer.contains("honor")) {
                                oemGuide = "HUAWEI FIX: Go to Phone Manager → App Launch → Safe Walk → Manage Manually → Enable background activity";
                            } else {
                                oemGuide = "FIX: Go to Phone Settings → Apps → Safe Walk → Permissions → Allow SMS in background";
                            }
                            final String finalOemGuide = oemGuide;
                            new Handler(Looper.getMainLooper()).post(() -> Toast.makeText(getApplicationContext(),
                                    finalOemGuide,
                                    Toast.LENGTH_LONG).show());
                        } else {
                            errorMsg += " (Error Code: " + getResultCode() + ")";
                        }

                        Log.e(TAG, "DELIVERY FAILURE: " + errorMsg + " code: " + getResultCode());
                        showToast(errorMsg);
                        break;
                }
            }
        };

        IntentFilter filter = new IntentFilter(SENT_ACTION);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(smsSentReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(smsSentReceiver, filter);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (isRunning) {
            Log.w(TAG, "Service already running, ignoring duplicate start");
            return START_NOT_STICKY;
        }

        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }

        String triggerSource = intent.getStringExtra("trigger_source");
        String[] phoneNumbers = intent.getStringArrayExtra("phoneNumbers");
        String message = intent.getStringExtra("message");

        // If triggered from power button, fetch stored contacts and build message
        if ("power_button".equals(triggerSource)) {
            Log.i(TAG, "SOS triggered from POWER BUTTON");
            String contactsJson = intent.getStringExtra("contacts_json");

            if (contactsJson == null || contactsJson.isEmpty()) {
                Log.e(TAG, "No emergency contacts stored for power button trigger");
                showToast("⚠️ No emergency contacts configured");
                stopSelf();
                return START_NOT_STICKY;
            }

            try {
                phoneNumbers = parseContactsJson(contactsJson);
                message = buildEmergencyMessage();
            } catch (Exception e) {
                Log.e(TAG, "Failed to parse stored contacts", e);
                showToast("❌ Failed to load emergency contacts");
                stopSelf();
                return START_NOT_STICKY;
            }
        }

        if (phoneNumbers == null || message == null || phoneNumbers.length == 0) {
            Log.e(TAG, "Missing phone numbers or message");
            stopSelf();
            return START_NOT_STICKY;
        }

        isRunning = true;
        Notification notification = createNotification("Emergency SOS processing...");
        startForeground(NOTIFICATION_ID, notification);

        showToast("Sending emergency alerts to " + phoneNumbers.length + " contacts...");

        // Make variables final for lambda
        final String[] finalPhoneNumbers = phoneNumbers;
        final String finalMessage = message;

        new Thread(() -> {
            try {
                sendSmsWithDelay(finalPhoneNumbers, finalMessage);
                // Wait to capture all delivery reports (up to 10 seconds for carriers)
                Thread.sleep(10000);
            } catch (InterruptedException e) {
                Log.e(TAG, "Service thread interrupted", e);
            } finally {
                isRunning = false;
                stopForeground(true);
                stopSelf();
                Log.d(TAG, "SosService stopped");
            }
        }).start();

        return START_NOT_STICKY;
    }

    private void sendSmsWithDelay(String[] phoneNumbers, String message) {
        SmsManager smsManager;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            smsManager = getSystemService(SmsManager.class);
        } else {
            smsManager = SmsManager.getDefault();
        }

        if (smsManager == null) {
            showToast("Critical Error: SIM Manager not accessible.");
            return;
        }

        for (String phoneNumber : phoneNumbers) {
            try {
                Log.i(TAG, "Dispatching SMS to: " + phoneNumber);

                Intent sentIntent = new Intent(SENT_ACTION);
                sentIntent.putExtra("phoneNumber", phoneNumber);
                PendingIntent pendingIntent = PendingIntent.getBroadcast(
                        this,
                        phoneNumber.hashCode(),
                        sentIntent,
                        PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

                if (message.length() > 160) {
                    ArrayList<String> parts = smsManager.divideMessage(message);
                    ArrayList<PendingIntent> sentIntents = new ArrayList<>();
                    for (int i = 0; i < parts.size(); i++)
                        sentIntents.add(pendingIntent);
                    smsManager.sendMultipartTextMessage(phoneNumber, null, parts, sentIntents, null);
                } else {
                    smsManager.sendTextMessage(phoneNumber, null, message, pendingIntent, null);
                }

                // Small delay to prevent carrier spam detection and radio congestion
                Thread.sleep(1500);

            } catch (Exception e) {
                Log.e(TAG, "Failed to dispatch to " + phoneNumber, e);
                showToast("System Error for " + phoneNumber + ": " + e.getMessage());
            }
        }
    }

    @Override
    public void onDestroy() {
        if (smsSentReceiver != null) {
            try {
                unregisterReceiver(smsSentReceiver);
            } catch (Exception ignored) {
            }
        }
        super.onDestroy();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Emergency SOS Service",
                    NotificationManager.IMPORTANCE_LOW);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null)
                manager.createNotificationChannel(channel);
        }
    }

    private Notification createNotification(String contentText) {
        Intent notificationIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                this, 0, notificationIntent, PendingIntent.FLAG_IMMUTABLE);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Guardian Mode Active")
                .setContentText(contentText)
                .setSmallIcon(android.R.drawable.ic_dialog_alert)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .build();
    }

    private String[] parseContactsJson(String contactsJson) throws Exception {
        JSONArray jsonArray = new JSONArray(contactsJson);
        ArrayList<String> phoneList = new ArrayList<>();

        for (int i = 0; i < jsonArray.length(); i++) {
            JSONObject contact = jsonArray.getJSONObject(i);
            String phone = contact.optString("phone", null);
            if (phone != null && !phone.isEmpty()) {
                phoneList.add(phone);
            }
        }

        return phoneList.toArray(new String[0]);
    }

    private String buildEmergencyMessage() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String userName = prefs.getString("user_name", "User");
        String locationJson = prefs.getString("last_known_location", null);

        StringBuilder message = new StringBuilder();
        message.append("🆘 [EMERGENCY - POWER BUTTON SOS]\n\n");
        message.append(userName).append(" needs immediate help!\n\n");

        if (locationJson != null) {
            try {
                JSONObject location = new JSONObject(locationJson);
                double lat = location.getDouble("latitude");
                double lng = location.getDouble("longitude");
                String mapsLink = String.format("https://www.google.com/maps?q=%f,%f", lat, lng);
                message.append("📍 Location: ").append(mapsLink).append("\n\n");
            } catch (Exception e) {
                Log.w(TAG, "Failed to parse location", e);
                message.append("📍 Location: Unavailable\n\n");
            }
        } else {
            message.append("📍 Location: Unavailable\n\n");
        }

        message.append("🕒 Time: ")
                .append(new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.getDefault())
                        .format(new java.util.Date()))
                .append("\n\n");
        message.append("⚠️ This is an automated emergency alert triggered by power button.");

        return message.toString();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
