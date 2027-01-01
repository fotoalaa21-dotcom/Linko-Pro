package com.linkinpro.nfcprototype.nfc;

import org.junit.Before;
import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

public class ShareSessionStateTest {

    @Before
    public void setUp() {
        ShareSessionState.resetAllForTests();
    }

    @Test
    public void startsInactiveAndDeactivateClearsUrlAndFile() {
        assertFalse(ShareSessionState.isActive());
        assertNull(ShareSessionState.getActiveUrl());
        assertNull(ShareSessionState.getActiveNdefFileCopy());

        ShareSessionState.activate("https://example.com");
        assertTrue(ShareSessionState.isActive());
        assertEquals("https://example.com", ShareSessionState.getActiveUrl());
        assertNotNull(ShareSessionState.getActiveNdefFileCopy());

        ShareSessionState.deactivate();
        assertFalse(ShareSessionState.isActive());
        assertNull(ShareSessionState.getActiveUrl());
        assertNull(ShareSessionState.getActiveNdefFileCopy());
    }

    @Test
    public void rejectsInsecureUrlOnActivate() {
        assertThrows(IllegalArgumentException.class,
                () -> ShareSessionState.activate("http://example.com"));
        assertFalse(ShareSessionState.isActive());
    }

    @Test
    public void tracksAndResetsReadCountAcrossSessions() {
        ShareSessionState.activate("https://example.com/a");
        assertEquals(0, ShareSessionState.getReadCount());
        assertEquals(1, ShareSessionState.incrementReadCount());
        assertEquals(2, ShareSessionState.incrementReadCount());

        ShareSessionState.activate("https://example.com/b");
        assertEquals(0, ShareSessionState.getReadCount());
    }

    @Test
    public void notifiesReadListenerOnIncrement() {
        final int[] observed = new int[]{0};
        ShareSessionState.setReadListener(count -> observed[0] = count);
        ShareSessionState.activate("https://example.com");
        assertEquals(1, ShareSessionState.incrementReadCount());
        assertEquals(1, observed[0]);
        assertEquals(2, ShareSessionState.incrementReadCount());
        assertEquals(2, observed[0]);
    }
}
