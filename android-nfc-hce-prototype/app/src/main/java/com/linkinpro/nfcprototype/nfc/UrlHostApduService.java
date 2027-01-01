package com.linkinpro.nfcprototype.nfc;

import android.app.KeyguardManager;
import android.content.Context;
import android.nfc.cardemulation.HostApduService;
import android.os.Bundle;

/**
 * Android Host Card Emulation service exposing a read-only NFC Forum Type 4 Tag
 * containing the active validated HTTPS URL.
 *
 * Defense in depth:
 * - Android manifest declares android:requireDeviceUnlock="true" and category="other".
 * - Service also checks KeyguardManager.isKeyguardLocked() and ShareSessionState.isActive().
 * - Notifies the UI strictly in-process only after a reader fetches NDEF payload bytes.
 */
public final class UrlHostApduService extends HostApduService {

    private final NdefType4Tag tag = new NdefType4Tag();
    private boolean readReportedForCurrentTap = false;

    @Override
    public byte[] processCommandApdu(byte[] commandApdu, Bundle extras) {
        if (!ShareSessionState.isActive() || isDeviceLocked()) {
            tag.reset();
            readReportedForCurrentTap = false;
            return NdefType4Tag.SW_FILE_NOT_FOUND.clone();
        }

        byte[] ndefFile = ShareSessionState.getActiveNdefFileCopy();
        if (ndefFile == null) {
            tag.reset();
            readReportedForCurrentTap = false;
            return NdefType4Tag.SW_FILE_NOT_FOUND.clone();
        }

        NdefType4Tag.ProcessResult result;
        boolean shouldReport = false;
        synchronized (this) {
            result = tag.process(commandApdu, ndefFile);
            if (result.isNdefPayloadRead() && !readReportedForCurrentTap) {
                readReportedForCurrentTap = true;
                shouldReport = true;
            }
        }
        if (shouldReport) {
            ShareSessionState.incrementReadCount();
        }
        return result.getResponseApdu();
    }

    @Override
    public void onDeactivated(int reason) {
        synchronized (this) {
            tag.reset();
            readReportedForCurrentTap = false;
        }
    }

    private boolean isDeviceLocked() {
        KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        return km != null && km.isKeyguardLocked();
    }
}
