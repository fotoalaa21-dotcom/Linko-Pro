package com.linkinpro.nfcprototype.nfc;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

/**
 * Encodes a validated HTTPS URL into an NFC Forum Type 4 Tag NDEF file (2-byte NLEN + NDEF message).
 * Uses RTD URI prefix code 0x04 ("https://") for compact, broadly compatible records.
 *
 * Architectural design informed by arussin/url-nfc-tap (MIT) and leeauf-dev/nfcpocket (Apache-2.0).
 */
public final class NdefUriEncoder {

    public static final int MAX_NDEF_FILE_BYTES = 2048; // 0x0800 in Capability Container
    public static final byte URI_PREFIX_HTTPS = 0x04;   // NFC Forum URI RTD Table 3: "https://"
    private static final byte URI_RECORD_TYPE = 'U';    // 0x55

    private NdefUriEncoder() {
    }

    public static byte[] buildNdefMessage(String rawUrl) {
        HttpsUrlValidator.ValidationResult result = HttpsUrlValidator.validate(rawUrl);
        if (!result.isValid()) {
            throw new IllegalArgumentException(result.getErrorMessage());
        }
        String normalized = result.getNormalizedUrl();
        String withoutScheme = normalized.substring("https://".length());
        byte[] uriRemainderBytes = withoutScheme.getBytes(StandardCharsets.UTF_8);

        int payloadLength = 1 + uriRemainderBytes.length;
        boolean shortRecord = payloadLength <= 255;
        int headerLength = shortRecord ? 4 : 7;
        int messageLength = headerLength + payloadLength;

        if (messageLength + 2 > MAX_NDEF_FILE_BYTES) {
            throw new IllegalArgumentException("الرابط يتجاوز السعة القصوى لملف NDEF.");
        }

        ByteBuffer buffer = ByteBuffer.allocate(messageLength);
        // MB=1, ME=1, CF=0, SR=(1 if short else 0), IL=0, TNF=0x01 (Well-Known)
        buffer.put(shortRecord ? (byte) 0xD1 : (byte) 0xC1);
        buffer.put((byte) 0x01); // TYPE_LENGTH = 1 ("U")
        if (shortRecord) {
            buffer.put((byte) payloadLength);
        } else {
            buffer.putInt(payloadLength);
        }
        buffer.put(URI_RECORD_TYPE);
        buffer.put(URI_PREFIX_HTTPS);
        buffer.put(uriRemainderBytes);
        return buffer.array();
    }

    public static byte[] buildNdefFile(String rawUrl) {
        byte[] message = buildNdefMessage(rawUrl);
        int length = message.length;
        byte[] file = new byte[length + 2];
        file[0] = (byte) ((length >>> 8) & 0xFF);
        file[1] = (byte) (length & 0xFF);
        System.arraycopy(message, 0, file, 2, length);
        return file;
    }
}
