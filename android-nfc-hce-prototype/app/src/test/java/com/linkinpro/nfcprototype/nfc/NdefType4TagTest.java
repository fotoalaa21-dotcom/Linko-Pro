package com.linkinpro.nfcprototype.nfc;

import org.junit.Test;

import java.io.ByteArrayOutputStream;
import java.util.Arrays;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class NdefType4TagTest {

    private static final byte[] SELECT_APP = NdefType4Tag.hex("00A4040007D276000085010100");
    private static final byte[] SELECT_UNKNOWN_APP = NdefType4Tag.hex("00A4040007D276000085019900");
    private static final byte[] SELECT_CC = NdefType4Tag.hex("00A4000C02E103");
    private static final byte[] SELECT_NDEF = NdefType4Tag.hex("00A4000C02E104");
    private static final byte[] READ_CC_15 = NdefType4Tag.hex("00B000000F");
    private static final byte[] READ_NLEN = NdefType4Tag.hex("00B0000002");
    private static final byte[] UPDATE_BINARY = NdefType4Tag.hex("00D60000020001");

    @Test
    public void fullType4TagReadSequenceReassemblesExactNdefFile() {
        NdefType4Tag tag = new NdefType4Tag();
        byte[] expectedNdefFile = NdefUriEncoder.buildNdefFile("https://example.com/nfc-demo?v=1");

        // 1. Select NDEF Application
        NdefType4Tag.ProcessResult r1 = tag.process(SELECT_APP, expectedNdefFile);
        assertArrayEquals(NdefType4Tag.SW_SUCCESS, r1.getResponseApdu());
        assertFalse(r1.isNdefPayloadRead());

        // 2. Select & Read Capability Container (E103)
        assertArrayEquals(NdefType4Tag.SW_SUCCESS, tag.process(SELECT_CC, expectedNdefFile).getResponseApdu());
        NdefType4Tag.ProcessResult ccRes = tag.process(READ_CC_15, expectedNdefFile);
        assertFalse(ccRes.isNdefPayloadRead());
        byte[] ccBody = Arrays.copyOfRange(ccRes.getResponseApdu(), 0, 15);
        assertArrayEquals(NdefType4Tag.getCapabilityContainerCopy(), ccBody);
        assertEquals((byte) 0xFF, ccBody[14]); // Write access denied (read-only)

        // 3. Select NDEF File (E104)
        assertArrayEquals(NdefType4Tag.SW_SUCCESS, tag.process(SELECT_NDEF, expectedNdefFile).getResponseApdu());

        // 4. Read 2-byte NLEN header only -> must NOT flag payload read yet
        NdefType4Tag.ProcessResult nlenRes = tag.process(READ_NLEN, expectedNdefFile);
        assertFalse(nlenRes.isNdefPayloadRead());
        int nlen = ((nlenRes.getResponseApdu()[0] & 0xFF) << 8) | (nlenRes.getResponseApdu()[1] & 0xFF);
        assertEquals(expectedNdefFile.length - 2, nlen);

        // 5. Read body in small chunks (8 bytes at a time)
        ByteArrayOutputStream reconstructed = new ByteArrayOutputStream();
        reconstructed.write(expectedNdefFile[0]);
        reconstructed.write(expectedNdefFile[1]);

        boolean sawPayloadRead = false;
        int offset = 2;
        while (offset < expectedNdefFile.length) {
            int chunk = Math.min(8, expectedNdefFile.length - offset);
            byte[] cmd = new byte[]{
                    0x00, (byte) 0xB0,
                    (byte) ((offset >>> 8) & 0x7F),
                    (byte) (offset & 0xFF),
                    (byte) chunk
            };
            NdefType4Tag.ProcessResult res = tag.process(cmd, expectedNdefFile);
            byte[] raw = res.getResponseApdu();
            assertEquals(chunk + 2, raw.length);
            assertEquals((byte) 0x90, raw[raw.length - 2]);
            assertEquals((byte) 0x00, raw[raw.length - 1]);
            reconstructed.write(raw, 0, chunk);
            if (res.isNdefPayloadRead()) {
                sawPayloadRead = true;
            }
            offset += chunk;
        }

        assertTrue(sawPayloadRead);
        assertArrayEquals(expectedNdefFile, reconstructed.toByteArray());
    }

    @Test
    public void rejectsFileSelectAndReadBeforeSelectApplication() {
        NdefType4Tag tag = new NdefType4Tag();
        byte[] ndefFile = NdefUriEncoder.buildNdefFile("https://example.com");

        assertArrayEquals(NdefType4Tag.SW_CONDITIONS_NOT_SATISFIED,
                tag.process(SELECT_CC, ndefFile).getResponseApdu());
        assertArrayEquals(NdefType4Tag.SW_CONDITIONS_NOT_SATISFIED,
                tag.process(READ_NLEN, ndefFile).getResponseApdu());
    }

    @Test
    public void rejectsWriteCommandsAsReadOnly() {
        NdefType4Tag tag = new NdefType4Tag();
        byte[] ndefFile = NdefUriEncoder.buildNdefFile("https://example.com");

        tag.process(SELECT_APP, ndefFile);
        tag.process(SELECT_NDEF, ndefFile);
        assertArrayEquals(NdefType4Tag.SW_COMMAND_NOT_ALLOWED,
                tag.process(UPDATE_BINARY, ndefFile).getResponseApdu());
    }

    @Test
    public void rejectsUnknownAidAndUnsupportedClaAndIns() {
        NdefType4Tag tag = new NdefType4Tag();
        byte[] ndefFile = NdefUriEncoder.buildNdefFile("https://example.com");

        assertArrayEquals(NdefType4Tag.SW_FILE_NOT_FOUND,
                tag.process(SELECT_UNKNOWN_APP, ndefFile).getResponseApdu());
        assertArrayEquals(NdefType4Tag.SW_CLA_NOT_SUPPORTED,
                tag.process(NdefType4Tag.hex("80A4040000"), ndefFile).getResponseApdu());

        tag.process(SELECT_APP, ndefFile);
        assertArrayEquals(NdefType4Tag.SW_INS_NOT_SUPPORTED,
                tag.process(NdefType4Tag.hex("00FF000000"), ndefFile).getResponseApdu());
    }

    @Test
    public void handlesMalformedTruncatedNullAndOutOfBoundsApdusSafely() {
        NdefType4Tag tag = new NdefType4Tag();
        byte[] ndefFile = NdefUriEncoder.buildNdefFile("https://example.com");

        assertArrayEquals(NdefType4Tag.SW_WRONG_LENGTH, tag.process(null, ndefFile).getResponseApdu());
        assertArrayEquals(NdefType4Tag.SW_WRONG_LENGTH, tag.process(new byte[]{0x00, (byte) 0xA4}, ndefFile).getResponseApdu());
        assertArrayEquals(NdefType4Tag.SW_WRONG_LENGTH, tag.process(NdefType4Tag.hex("00A4040010AABB"), ndefFile).getResponseApdu());

        tag.process(SELECT_APP, ndefFile);
        tag.process(SELECT_NDEF, ndefFile);
        // Offset beyond file size -> 6B00
        assertArrayEquals(NdefType4Tag.SW_WRONG_PARAMETERS,
                tag.process(NdefType4Tag.hex("00B0050004"), ndefFile).getResponseApdu());
    }

    @Test
    public void resetClearsSelectionStateAndLeZeroReadsUpTo256() {
        NdefType4Tag tag = new NdefType4Tag();
        byte[] ndefFile = NdefUriEncoder.buildNdefFile("https://example.com");

        tag.process(SELECT_APP, ndefFile);
        tag.process(SELECT_NDEF, ndefFile);
        NdefType4Tag.ProcessResult leZero = tag.process(NdefType4Tag.hex("00B0000000"), ndefFile);
        assertEquals(ndefFile.length + 2, leZero.getResponseApdu().length);
        assertTrue(leZero.isNdefPayloadRead());

        tag.reset();
        assertFalse(tag.isApplicationSelected());
        assertArrayEquals(NdefType4Tag.SW_CONDITIONS_NOT_SATISFIED,
                tag.process(READ_NLEN, ndefFile).getResponseApdu());
    }
}
