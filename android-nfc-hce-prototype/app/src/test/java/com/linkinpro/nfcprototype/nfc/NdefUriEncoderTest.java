package com.linkinpro.nfcprototype.nfc;

import org.junit.Test;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

public class NdefUriEncoderTest {

    @Test
    public void encodesDefaultExampleUrlWithHttpsPrefixShortRecord() {
        byte[] file = NdefUriEncoder.buildNdefFile("https://example.com");
        // Remainder "example.com" = 11 bytes + 1 prefix byte = 12 payload bytes
        // Header (4) + Payload (12) = 16 message bytes -> total file = 18 bytes
        assertEquals(18, file.length);

        int nlen = ((file[0] & 0xFF) << 8) | (file[1] & 0xFF);
        assertEquals(16, nlen);
        assertEquals((byte) 0xD1, file[2]); // MB=1, ME=1, SR=1, TNF=0x01
        assertEquals((byte) 0x01, file[3]); // TYPE_LENGTH = 1
        assertEquals((byte) 12, file[4]);   // PAYLOAD_LENGTH = 12
        assertEquals((byte) 'U', file[5]);  // TYPE = "U"
        assertEquals(NdefUriEncoder.URI_PREFIX_HTTPS, file[6]); // 0x04 = "https://"

        String decoded = new String(Arrays.copyOfRange(file, 7, file.length), StandardCharsets.UTF_8);
        assertEquals("example.com", decoded);
    }

    @Test
    public void encodesLongUrlUsingNormalRecordFormat() {
        StringBuilder sb = new StringBuilder("https://example.com/");
        for (int i = 0; i < 300; i++) {
            sb.append('x');
        }
        String longUrl = sb.toString();
        byte[] msg = NdefUriEncoder.buildNdefMessage(longUrl);

        assertEquals((byte) 0xC1, msg[0]); // MB=1, ME=1, SR=0, TNF=0x01
        assertEquals((byte) 0x01, msg[1]);
        int payloadLen = ((msg[2] & 0xFF) << 24)
                | ((msg[3] & 0xFF) << 16)
                | ((msg[4] & 0xFF) << 8)
                | (msg[5] & 0xFF);
        assertEquals(1 + longUrl.substring("https://".length()).length(), payloadLen);
        assertEquals((byte) 'U', msg[6]);
        assertEquals(NdefUriEncoder.URI_PREFIX_HTTPS, msg[7]);
        assertTrue(msg.length + 2 <= NdefUriEncoder.MAX_NDEF_FILE_BYTES);
    }

    @Test
    public void rejectsInsecureHttpUrl() {
        assertThrows(IllegalArgumentException.class,
                () -> NdefUriEncoder.buildNdefFile("http://example.com"));
    }

    @Test
    public void rejectsUrlExceedingMaxNdefSize() {
        StringBuilder sb = new StringBuilder("https://example.com/");
        for (int i = 0; i < 2100; i++) {
            sb.append('z');
        }
        assertThrows(IllegalArgumentException.class,
                () -> NdefUriEncoder.buildNdefFile(sb.toString()));
    }
}
