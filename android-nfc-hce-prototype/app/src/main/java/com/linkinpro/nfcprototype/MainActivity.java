package com.linkinpro.nfcprototype;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.nfc.NfcAdapter;
import android.nfc.cardemulation.CardEmulation;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;

import com.linkinpro.nfcprototype.nfc.HttpsUrlValidator;
import com.linkinpro.nfcprototype.nfc.ShareSessionState;
import com.linkinpro.nfcprototype.nfc.UrlHostApduService;

/**
 * Standalone Android NFC HCE prototype screen.
 * - Performs real NFC & HCE hardware/settings checks.
 * - Stops sharing automatically on Stop, onPause, onStop, screen lock, or destroy.
 * - Requests foreground preferred service ONLY for category="other" NDEF AID while active,
 *   and immediately releases it so Google Wallet / default routing remain unaffected.
 * - Uses Android 15 (API 35+) listen-only discovery technology while active to prevent
 *   sender-side reader collisions.
 * - Receives read notifications strictly in-process (zero unprotected custom broadcasts).
 */
public final class MainActivity extends Activity {

    private TextView statusBanner;
    private TextView diagDetails;
    private Button btnOpenSettings;
    private EditText inputUrl;
    private TextView urlError;
    private Button btnResetUrl;
    private Button btnToggleShare;
    private TextView activeStateLabel;
    private TextView readStatusText;

    private NfcAdapter nfcAdapter;
    private CardEmulation cardEmulation;
    private ComponentName hceComponent;
    private boolean screenReceiverRegistered = false;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private final ShareSessionState.ReadListener readListener = count ->
            mainHandler.post(() -> updateReadStatus(count));

    private final BroadcastReceiver screenOffReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent != null && Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                stopSharingSession("توقفت المشاركة تلقائياً بسبب قفل الشاشة.");
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        bindViews();
        hceComponent = new ComponentName(this, UrlHostApduService.class);
        initNfcObjects();

        inputUrl.setText(HttpsUrlValidator.DEFAULT_TEST_URL);
        configureActions();
        ShareSessionState.setReadListener(readListener);
        registerScreenOffReceiver();
        refreshDiagnostics();
        updateToggleUi(null);
        updateReadStatus(0);
    }

    @Override
    protected void onResume() {
        super.onResume();
        initNfcObjects();
        refreshDiagnostics();
        if (ShareSessionState.isActive() && !canShareRightNow()) {
            stopSharingSession("توقفت المشاركة لأن NFC غير متاح أو الجهاز مقفل.");
        }
    }

    @Override
    protected void onPause() {
        if (ShareSessionState.isActive()) {
            stopSharingSession("توقفت المشاركة تلقائياً عند مغادرة الشاشة.");
        } else {
            releaseForegroundNfcRouting();
        }
        super.onPause();
    }

    @Override
    protected void onStop() {
        if (ShareSessionState.isActive()) {
            stopSharingSession("توقفت المشاركة تلقائياً عند انتقال التطبيق للخلفية.");
        }
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        ShareSessionState.setReadListener(null);
        mainHandler.removeCallbacksAndMessages(null);
        stopSharingSession(null);
        if (screenReceiverRegistered) {
            try {
                unregisterReceiver(screenOffReceiver);
            } catch (IllegalArgumentException ignored) {
            }
            screenReceiverRegistered = false;
        }
        super.onDestroy();
    }

    private void bindViews() {
        statusBanner = findViewById(R.id.status_banner);
        diagDetails = findViewById(R.id.diag_details);
        btnOpenSettings = findViewById(R.id.btn_open_settings);
        inputUrl = findViewById(R.id.input_url);
        urlError = findViewById(R.id.url_error);
        btnResetUrl = findViewById(R.id.btn_reset_url);
        btnToggleShare = findViewById(R.id.btn_toggle_share);
        activeStateLabel = findViewById(R.id.active_state_label);
        readStatusText = findViewById(R.id.read_status_text);
    }

    private void initNfcObjects() {
        nfcAdapter = NfcAdapter.getDefaultAdapter(this);
        if (nfcAdapter != null) {
            try {
                cardEmulation = CardEmulation.getInstance(nfcAdapter);
            } catch (RuntimeException ignored) {
                cardEmulation = null;
            }
        } else {
            cardEmulation = null;
        }
    }

    private void configureActions() {
        btnOpenSettings.setOnClickListener(v -> {
            try {
                startActivity(new Intent(Settings.ACTION_NFC_SETTINGS));
            } catch (RuntimeException e) {
                try {
                    startActivity(new Intent(Settings.ACTION_WIRELESS_SETTINGS));
                } catch (RuntimeException ignored) {
                }
            }
        });

        btnResetUrl.setOnClickListener(v -> {
            inputUrl.setText(HttpsUrlValidator.DEFAULT_TEST_URL);
            urlError.setVisibility(View.GONE);
            if (ShareSessionState.isActive()) {
                stopSharingSession("تم إيقاف المشاركة لتحديث الرابط؛ اضغط بدء المشاركة مجدداً.");
            }
        });

        btnToggleShare.setOnClickListener(v -> {
            if (ShareSessionState.isActive()) {
                stopSharingSession("تم إيقاف المشاركة يدوياً.");
            } else {
                startSharingSession();
            }
        });
    }

    private void registerScreenOffReceiver() {
        if (screenReceiverRegistered) {
            return;
        }
        IntentFilter screenFilter = new IntentFilter(Intent.ACTION_SCREEN_OFF);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(screenOffReceiver, screenFilter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(screenOffReceiver, screenFilter);
        }
        screenReceiverRegistered = true;
    }

    private void startSharingSession() {
        refreshDiagnostics();
        if (!canShareRightNow()) {
            updateToggleUi("لا يمكن بدء المشاركة قبل تفعيل NFC وفتح القفل على جهاز يدعم HCE.");
            return;
        }

        String rawUrl = inputUrl.getText() != null ? inputUrl.getText().toString() : "";
        HttpsUrlValidator.ValidationResult validation = HttpsUrlValidator.validate(rawUrl);
        if (!validation.isValid()) {
            urlError.setText(validation.getErrorMessage());
            urlError.setVisibility(View.VISIBLE);
            return;
        }

        urlError.setVisibility(View.GONE);
        String normalized = validation.getNormalizedUrl();
        inputUrl.setText(normalized);

        ShareSessionState.activate(normalized);
        acquireForegroundNfcRouting();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        updateReadStatus(0);
        updateToggleUi("المشاركة نشطة الآن لهذا الرابط فقط أثناء بقاء الشاشة مفتوحة: " + normalized);
    }

    private void stopSharingSession(String reason) {
        ShareSessionState.deactivate();
        releaseForegroundNfcRouting();
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        updateToggleUi(reason);
    }

    private void acquireForegroundNfcRouting() {
        if (cardEmulation != null) {
            try {
                // Only preferred for AID D2760000850101 (category="other") while actively sharing.
                cardEmulation.setPreferredService(this, hceComponent);
            } catch (RuntimeException ignored) {
            }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM && nfcAdapter != null) {
            try {
                // Android 15+: disable polling temporarily so this phone acts purely as a virtual tag.
                nfcAdapter.setDiscoveryTechnology(
                        this,
                        NfcAdapter.FLAG_READER_DISABLE,
                        NfcAdapter.FLAG_LISTEN_KEEP
                );
            } catch (RuntimeException ignored) {
            }
        }
    }

    private void releaseForegroundNfcRouting() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM && nfcAdapter != null) {
            try {
                nfcAdapter.resetDiscoveryTechnology(this);
            } catch (RuntimeException ignored) {
            }
        }
        if (cardEmulation != null) {
            try {
                cardEmulation.unsetPreferredService(this);
            } catch (RuntimeException ignored) {
            }
        }
    }

    private boolean canShareRightNow() {
        PackageManager pm = getPackageManager();
        boolean hasNfc = pm.hasSystemFeature(PackageManager.FEATURE_NFC);
        boolean hasHce = pm.hasSystemFeature(PackageManager.FEATURE_NFC_HOST_CARD_EMULATION);
        boolean adapterEnabled = nfcAdapter != null && nfcAdapter.isEnabled();
        return hasNfc && hasHce && adapterEnabled && !isDeviceLocked();
    }

    private boolean isDeviceLocked() {
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        return km != null && km.isKeyguardLocked();
    }

    private void refreshDiagnostics() {
        PackageManager pm = getPackageManager();
        boolean hasNfc = pm.hasSystemFeature(PackageManager.FEATURE_NFC);
        boolean hasHce = pm.hasSystemFeature(PackageManager.FEATURE_NFC_HOST_CARD_EMULATION);
        boolean hasAdapter = nfcAdapter != null;
        boolean enabled = hasAdapter && nfcAdapter.isEnabled();
        boolean locked = isDeviceLocked();
        boolean listenOnlySupported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM;

        if (!hasNfc || !hasAdapter) {
            applyBanner("الجهاز لا يحتوي على عتاد NFC.", R.drawable.bg_badge_err, R.color.badge_err_text);
            btnOpenSettings.setVisibility(View.GONE);
        } else if (!hasHce) {
            applyBanner("الجهاز يدعم NFC لكنه لا يدعم محاكاة البطاقة (HCE).", R.drawable.bg_badge_err, R.color.badge_err_text);
            btnOpenSettings.setVisibility(View.GONE);
        } else if (!enabled) {
            applyBanner("NFC متاح لكنه مغلق حالياً. فعّله من الإعدادات.", R.drawable.bg_badge_warn, R.color.badge_warn_text);
            btnOpenSettings.setVisibility(View.VISIBLE);
        } else if (locked) {
            applyBanner("الجهاز مقفل. يجب فتح القفل قبل المشاركة.", R.drawable.bg_badge_warn, R.color.badge_warn_text);
            btnOpenSettings.setVisibility(View.GONE);
        } else {
            applyBanner("الجهاز جاهز لمحاكاة بطاقة NFC Type 4 (HCE).", R.drawable.bg_badge_ok, R.color.badge_ok_text);
            btnOpenSettings.setVisibility(View.GONE);
        }

        String details = ""
                + "• إصدار أندرويد: Android " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")\n"
                + "• عتاد NFC: " + (hasNfc && hasAdapter ? "متوفر" : "غير متوفر") + "\n"
                + "• دعم HCE: " + (hasHce ? "مدعوم" : "غير مدعوم") + "\n"
                + "• حالة NFC: " + (enabled ? "مفعّل" : "مغلق") + "\n"
                + "• وضع Listen-Only (Android 15+): " + (listenOnlySupported ? "مدعوم" : "غير متاح بهذا الإصدار") + "\n"
                + "• AID المستخدم: D2760000850101 (category=\"other\")\n"
                + "• صلاحية الإنترنت: غير مطلوبة (تعمل أوفلاين بالكامل)";
        diagDetails.setText(details);

        btnToggleShare.setEnabled(hasNfc && hasHce && hasAdapter && enabled && !locked);
        btnToggleShare.setAlpha(btnToggleShare.isEnabled() ? 1.0f : 0.5f);
    }

    private void applyBanner(String text, int bgRes, int textColorRes) {
        statusBanner.setText(text);
        statusBanner.setBackgroundResource(bgRes);
        statusBanner.setTextColor(getResources().getColor(textColorRes, getTheme()));
    }

    private void updateToggleUi(String note) {
        boolean active = ShareSessionState.isActive();
        inputUrl.setEnabled(!active);
        btnResetUrl.setEnabled(!active);
        if (active) {
            btnToggleShare.setText(R.string.btn_stop_share);
            btnToggleShare.setBackgroundResource(R.drawable.bg_button_danger);
        } else {
            btnToggleShare.setText(R.string.btn_start_share);
            btnToggleShare.setBackgroundResource(R.drawable.bg_button_primary);
        }
        if (note != null && !note.isEmpty()) {
            activeStateLabel.setText(note);
        } else if (!active) {
            activeStateLabel.setText(R.string.share_state_stopped);
        }
    }

    private void updateReadStatus(int count) {
        if (count <= 0) {
            readStatusText.setText(R.string.read_status_idle);
            readStatusText.setBackgroundResource(R.drawable.bg_badge_warn);
            readStatusText.setTextColor(getResources().getColor(R.color.badge_warn_text, getTheme()));
        } else {
            readStatusText.setText(getString(R.string.read_status_count, count));
            readStatusText.setBackgroundResource(R.drawable.bg_badge_ok);
            readStatusText.setTextColor(getResources().getColor(R.color.badge_ok_text, getTheme()));
        }
    }
}
