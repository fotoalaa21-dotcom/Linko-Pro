package com.linkinpro.nfcprototype.nfc;

import java.util.Arrays;

/**
 * Pure-Java read-only NFC Forum Type 4 Tag v2.0 APDU state machine.
 * Serves AID D2760000850101, Capability Container E103, and NDEF File E104.
 *
 * Informed by leeauf-dev/nfcpocket (Apache-2.0) and arussin/url-nfc-tap (MIT).
 */
public final class NdefType4Tag {

    public static final byte[] NDEF_APPLICATION_AID = hex("D2760000850101");
    public static final byte[] CC_FILE_ID = hex("E103");
    public static final byte[] NDEF_FILE_ID = hex("E104");

    // Capability Container (15 bytes): Mapping v2.0, MLe=0x003B, MLc=0x0034, max NDEF=0x0800 (2048 bytes),
    // Read access=0x00 (granted), Write access=0xFF (denied / strictly read-only).
    private static final byte[] CAPABILITY_CONTAINER = hex(
            "000F" + // CCLEN (15 bytes)
            "20" +   // Mapping Version 2.0
            "003B" + // MLe: Maximum R-APDU data size (59 bytes)
            "0034" + // MLc: Maximum C-APDU data size (52 bytes)
            "04" +   // T: NDEF File Control TLV
            "06" +   // L: Length
            "E104" + // NDEF File Identifier
            "0800" + // Maximum NDEF file size: 2048 bytes
            "00" +   // Read access: free
            "FF"     // Write access: permanently denied (read-only)
    );

    public static final byte[] SW_SUCCESS = hex("9000");
    public static final byte[] SW_WRONG_LENGTH = hex("6700");
    public static final byte[] SW_CONDITIONS_NOT_SATISFIED = hex("6985");
    public static final byte[] SW_COMMAND_NOT_ALLOWED = hex("6986");
    public static final byte[] SW_FILE_NOT_FOUND = hex("6A82");
    public static final byte[] SW_WRONG_PARAMETERS = hex("6B00");
    public static final byte[] SW_INS_NOT_SUPPORTED = hex("6D00");
    public static final byte[] SW_CLA_NOT_SUPPORTED = hex("6E00");

    private enum SelectedFile {
        NONE,
        CAPABILITY_CONTAINER,
        NDEF
    }

    public static final class ProcessResult {
        private final byte[] responseApdu;
        private final boolean ndefPayloadRead;

        ProcessResult(byte[] responseApdu, boolean ndefPayloadRead) {
            this.responseApdu = responseApdu;
            this.ndefPayloadRead = ndefPayloadRead;
        }

        public byte[] getResponseApdu() {
            return responseApdu;
        }

        /**
         * True only when the reader fetched at least one byte beyond the 2-byte NLEN header
         * from the active NDEF file. Does NOT prove the receiving user opened the link.
         */
        public boolean isNdefPayloadRead() {
            return ndefPayloadRead;
        }
    }

    private boolean applicationSelected = false;
    private SelectedFile selectedFile = SelectedFile.NONE;

    public ProcessResult process(byte[] command, byte[] ndefFile) {
        if (command == null || command.length < 4) {
            return result(SW_WRONG_LENGTH, false);
        }
        if (command[0] != 0x00) {
            return result(SW_CLA_NOT_SUPPORTED, false);
        }
        if (ndefFile == null || ndefFile.length < 2) {
            return result(SW_FILE_NOT_FOUND, false);
        }

        int ins = command[1] & 0xFF;
        if (ins == 0xA4) {
            return processSelect(command);
        }
        if (!applicationSelected) {
            return result(SW_CONDITIONS_NOT_SATISFIED, false);
        }
        if (ins == 0xB0) {
            return processReadBinary(command, ndefFile);
        }
        if (ins == 0xD6 || ins == 0xD0) {
            // Read-only virtual tag: reject UPDATE BINARY / WRITE BINARY.
            return result(SW_COMMAND_NOT_ALLOWED, false);
        }
        return result(SW_INS_NOT_SUPPORTED, false);
    }

    public void reset() {
        applicationSelected = false;
        selectedFile = SelectedFile.NONE;
    }

    public boolean isApplicationSelected() {
        return applicationSelected;
    }

    private ProcessResult processSelect(byte[] command) {
        if (command.length < 5) {
            return result(SW_WRONG_LENGTH, false);
        }
        int p1 = command[2] & 0xFF;
        int p2 = command[3] & 0xFF;
        int dataLen = command[4] & 0xFF;
        if (command.length < 5 + dataLen) {
            return result(SW_WRONG_LENGTH, false);
        }

        byte[] data = Arrays.copyOfRange(command, 5, 5 + dataLen);
        if (p1 == 0x04) {
            if (p2 != 0x00 && p2 != 0x0C) {
                return result(SW_WRONG_PARAMETERS, false);
            }
            if (Arrays.equals(data, NDEF_APPLICATION_AID)) {
                applicationSelected = true;
                selectedFile = SelectedFile.NONE;
                return result(SW_SUCCESS, false);
            }
            applicationSelected = false;
            selectedFile = SelectedFile.NONE;
            return result(SW_FILE_NOT_FOUND, false);
        }

        if (!applicationSelected) {
            return result(SW_CONDITIONS_NOT_SATISFIED, false);
        }

        if (p1 == 0x00) {
            if (p2 != 0x00 && p2 != 0x0C) {
                return result(SW_WRONG_PARAMETERS, false);
            }
            if (Arrays.equals(data, CC_FILE_ID)) {
                selectedFile = SelectedFile.CAPABILITY_CONTAINER;
                return result(SW_SUCCESS, false);
            }
            if (Arrays.equals(data, NDEF_FILE_ID)) {
                selectedFile = SelectedFile.NDEF;
                return result(SW_SUCCESS, false);
            }
            return result(SW_FILE_NOT_FOUND, false);
        }

        return result(SW_WRONG_PARAMETERS, false);
    }

    private ProcessResult processReadBinary(byte[] command, byte[] ndefFile) {
        if (command.length < 5) {
            return result(SW_WRONG_LENGTH, false);
        }
        if (selectedFile == SelectedFile.NONE) {
            return result(SW_CONDITIONS_NOT_SATISFIED, false);
        }

        byte[] file = selectedFile == SelectedFile.CAPABILITY_CONTAINER
                ? CAPABILITY_CONTAINER
                : ndefFile;

        int offset = ((command[2] & 0x7F) << 8) | (command[3] & 0xFF);
        int requested = command[4] & 0xFF;
        if (requested == 0) {
            requested = 256;
        }
        if (offset > file.length) {
            return result(SW_WRONG_PARAMETERS, false);
        }

        int responseLen = Math.min(requested, file.length - offset);
        int end = offset + responseLen;
        byte[] response = new byte[responseLen + SW_SUCCESS.length];
        System.arraycopy(file, offset, response, 0, responseLen);
        System.arraycopy(SW_SUCCESS, 0, response, responseLen, SW_SUCCESS.length);

        boolean payloadRead = (selectedFile == SelectedFile.NDEF && end > 2 && responseLen > 0);
        return new ProcessResult(response, payloadRead);
    }

    private static ProcessResult result(byte[] statusWord, boolean payloadRead) {
        return new ProcessResult(statusWord.clone(), payloadRead);
    }

    public static byte[] getCapabilityContainerCopy() {
        return CAPABILITY_CONTAINER.clone();
    }

    public static byte[] hex(String value) {
        if (value == null || (value.length() % 2) != 0) {
            throw new IllegalArgumentException("Invalid hex string");
        }
        int length = value.length();
        byte[] result = new byte[length / 2];
        for (int i = 0; i < length; i += 2) {
            result[i / 2] = (byte) Integer.parseInt(value.substring(i, i + 2), 16);
        }
        return result;
    }
}
