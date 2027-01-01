package com.linkinpro.nfcprototype.nfc;

/**
 * In-memory, thread-safe sharing state. Intentionally NOT persisted to disk so stale
 * links can never remain active after process restart or device reboot.
 */
public final class ShareSessionState {

    private static boolean active = false;
    private static String activeUrl = null;
    private static byte[] activeNdefFile = null;
    private static int readCount = 0;

    private ShareSessionState() {
    }

    public static synchronized void activate(String rawUrl) {
        HttpsUrlValidator.ValidationResult result = HttpsUrlValidator.validate(rawUrl);
        if (!result.isValid()) {
            throw new IllegalArgumentException(result.getErrorMessage());
        }
        String normalized = result.getNormalizedUrl();
        byte[] ndefFile = NdefUriEncoder.buildNdefFile(normalized);
        active = true;
        activeUrl = normalized;
        activeNdefFile = ndefFile;
        readCount = 0;
    }

    public static synchronized void deactivate() {
        active = false;
        activeUrl = null;
        activeNdefFile = null;
    }

    public static synchronized boolean isActive() {
        return active && activeNdefFile != null;
    }

    public static synchronized String getActiveUrl() {
        return activeUrl;
    }

    public static synchronized byte[] getActiveNdefFileCopy() {
        if (!active || activeNdefFile == null) {
            return null;
        }
        return activeNdefFile.clone();
    }

    public interface ReadListener {
        void onNdefRead(int newReadCount);
    }

    private static ReadListener readListener = null;

    public static synchronized void setReadListener(ReadListener listener) {
        readListener = listener;
    }

    public static int incrementReadCount() {
        int next;
        ReadListener listener;
        synchronized (ShareSessionState.class) {
            readCount += 1;
            next = readCount;
            listener = readListener;
        }
        if (listener != null) {
            listener.onNdefRead(next);
        }
        return next;
    }

    public static synchronized int getReadCount() {
        return readCount;
    }

    public static synchronized void resetAllForTests() {
        active = false;
        activeUrl = null;
        activeNdefFile = null;
        readCount = 0;
        readListener = null;
    }
}
