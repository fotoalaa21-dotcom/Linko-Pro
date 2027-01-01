package com.linkinpro.nfcprototype.nfc;

import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class HttpsUrlValidatorTest {

    @Test
    public void acceptsDefaultPublicTestUrl() {
        HttpsUrlValidator.ValidationResult res = HttpsUrlValidator.validate(HttpsUrlValidator.DEFAULT_TEST_URL);
        assertTrue(res.isValid());
        assertEquals("https://example.com", res.getNormalizedUrl());
    }

    @Test
    public void acceptsPublicHttpsWithPathAndBenignQuery() {
        HttpsUrlValidator.ValidationResult res = HttpsUrlValidator.validate("  https://example.org/profile/card?lang=ar  ");
        assertTrue(res.isValid());
        assertEquals("https://example.org/profile/card?lang=ar", res.getNormalizedUrl());
    }

    @Test
    public void normalizesUppercaseScheme() {
        HttpsUrlValidator.ValidationResult res = HttpsUrlValidator.validate("HTTPS://example.com/demo");
        assertTrue(res.isValid());
        assertTrue(res.getNormalizedUrl().startsWith("https://"));
    }

    @Test
    public void rejectsHttpScheme() {
        assertFalse(HttpsUrlValidator.validate("http://example.com").isValid());
    }

    @Test
    public void rejectsJavascriptAndDataSchemes() {
        assertFalse(HttpsUrlValidator.validate("javascript:alert(1)").isValid());
        assertFalse(HttpsUrlValidator.validate("data:text/html,hi").isValid());
        assertFalse(HttpsUrlValidator.validate("file:///etc/passwd").isValid());
    }

    @Test
    public void rejectsCredentialsInUrl() {
        assertFalse(HttpsUrlValidator.validate("https://user:pass@example.com").isValid());
        assertFalse(HttpsUrlValidator.validate("https://admin@example.com").isValid());
    }

    @Test
    public void rejectsLocalAndPrivateHosts() {
        assertFalse(HttpsUrlValidator.validate("https://localhost/test").isValid());
        assertFalse(HttpsUrlValidator.validate("https://app.local/test").isValid());
        assertFalse(HttpsUrlValidator.validate("https://127.0.0.1/test").isValid());
        assertFalse(HttpsUrlValidator.validate("https://10.0.0.1/admin").isValid());
        assertFalse(HttpsUrlValidator.validate("https://192.168.1.1/router").isValid());
        assertFalse(HttpsUrlValidator.validate("https://172.16.0.5/internal").isValid());
        assertFalse(HttpsUrlValidator.validate("https://169.254.169.254/latest").isValid());
        assertFalse(HttpsUrlValidator.validate("https://intranet/path").isValid());
    }

    @Test
    public void rejectsSensitiveQueryParameters() {
        assertFalse(HttpsUrlValidator.validate("https://example.com/?token=abc").isValid());
        assertFalse(HttpsUrlValidator.validate("https://example.com/?EMAIL=a@b.com").isValid());
        assertFalse(HttpsUrlValidator.validate("https://example.com/?api_key=123").isValid());
        assertFalse(HttpsUrlValidator.validate("https://example.com/?session=xyz&lang=en").isValid());
        assertFalse(HttpsUrlValidator.validate("https://example.com/?phone=12345").isValid());
    }

    @Test
    public void rejectsWhitespaceControlCharsAndOversizedUrls() {
        assertFalse(HttpsUrlValidator.validate(null).isValid());
        assertFalse(HttpsUrlValidator.validate("   ").isValid());
        assertFalse(HttpsUrlValidator.validate("https://example.com/a b").isValid());
        assertFalse(HttpsUrlValidator.validate("https://example.com/a\r\nb").isValid());

        StringBuilder tooLong = new StringBuilder("https://example.com/");
        for (int i = 0; i < 2000; i++) {
            tooLong.append('a');
        }
        assertFalse(HttpsUrlValidator.validate(tooLong.toString()).isValid());
    }
}
