package com.linkinpro.nfcprototype.nfc;

import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Pure-Java validator enforcing strict public HTTPS-only URLs before NFC NDEF encoding.
 */
public final class HttpsUrlValidator {

    public static final String DEFAULT_TEST_URL = "https://example.com";
    public static final int MAX_URL_UTF8_BYTES = 1900;

    private static final Set<String> SENSITIVE_QUERY_KEYS = new HashSet<>(Arrays.asList(
            "token", "access_token", "id_token", "auth", "code", "password",
            "pass", "secret", "apikey", "api_key", "session", "sid", "email", "phone"
    ));

    private HttpsUrlValidator() {
    }

    public static final class ValidationResult {
        private final boolean valid;
        private final String normalizedUrl;
        private final String errorMessage;

        private ValidationResult(boolean valid, String normalizedUrl, String errorMessage) {
            this.valid = valid;
            this.normalizedUrl = normalizedUrl;
            this.errorMessage = errorMessage;
        }

        public static ValidationResult ok(String normalizedUrl) {
            return new ValidationResult(true, normalizedUrl, null);
        }

        public static ValidationResult fail(String errorMessage) {
            return new ValidationResult(false, null, errorMessage);
        }

        public boolean isValid() {
            return valid;
        }

        public String getNormalizedUrl() {
            return normalizedUrl;
        }

        public String getErrorMessage() {
            return errorMessage;
        }
    }

    public static ValidationResult validate(String rawInput) {
        if (rawInput == null) {
            return ValidationResult.fail("يرجى إدخال رابط HTTPS صالح.");
        }
        String trimmed = rawInput.trim();
        if (trimmed.isEmpty()) {
            return ValidationResult.fail("الرابط فارغ.");
        }
        for (int i = 0; i < trimmed.length(); i++) {
            char c = trimmed.charAt(i);
            if (c <= 0x20 || c == 0x7F || Character.isWhitespace(c)) {
                return ValidationResult.fail("الرابط يحتوي على مسافات أو محارف غير مسموح بها.");
            }
        }
        if (trimmed.length() < 10 || !trimmed.regionMatches(true, 0, "https://", 0, 8)) {
            return ValidationResult.fail("يُسمح فقط بروابط HTTPS الآمنة (تبدأ بـ https://).");
        }

        String candidate = "https://" + trimmed.substring(8);
        byte[] utf8 = candidate.getBytes(StandardCharsets.UTF_8);
        if (utf8.length > MAX_URL_UTF8_BYTES) {
            return ValidationResult.fail("الرابط طويل جداً لملف NFC Type 4 التجريبي.");
        }

        URI uri;
        try {
            uri = new URI(candidate);
        } catch (URISyntaxException e) {
            return ValidationResult.fail("صيغة الرابط غير صحيحة.");
        }

        if (!"https".equalsIgnoreCase(uri.getScheme())) {
            return ValidationResult.fail("يُسمح فقط بمخطط https.");
        }
        if (uri.getRawUserInfo() != null && !uri.getRawUserInfo().isEmpty()) {
            return ValidationResult.fail("لا يُسمح بتضمين بيانات دخول داخل الرابط.");
        }
        String host = uri.getHost();
        if (host == null || host.trim().isEmpty()) {
            return ValidationResult.fail("النطاق (Domain) مفقود في الرابط.");
        }

        String lowerHost = host.toLowerCase(Locale.ROOT);
        if (isDisallowedHost(lowerHost)) {
            return ValidationResult.fail("لا يُسمح بمشاركة نطاقات محلية أو خاصة عبر NFC.");
        }

        String query = uri.getRawQuery();
        if (query != null && !query.isEmpty() && hasSensitiveQueryParam(query)) {
            return ValidationResult.fail("لا يُسمح بمشاركة معاملات حساسة (مثل token أو email) عبر NFC.");
        }

        // Normalize scheme and host to lowercase while preserving path/query casing.
        String rebuilt = uri.toString();
        if (!rebuilt.startsWith("https://")) {
            rebuilt = "https://" + rebuilt.substring(rebuilt.indexOf("://") + 3);
        }
        return ValidationResult.ok(rebuilt);
    }

    private static boolean hasSensitiveQueryParam(String rawQuery) {
        String[] pairs = rawQuery.split("&");
        for (String pair : pairs) {
            if (pair.isEmpty()) {
                continue;
            }
            int eq = pair.indexOf('=');
            String key = (eq >= 0 ? pair.substring(0, eq) : pair).toLowerCase(Locale.ROOT);
            if (SENSITIVE_QUERY_KEYS.contains(key)) {
                return true;
            }
        }
        return false;
    }

    private static boolean isDisallowedHost(String host) {
        if (host.equals("localhost")
                || host.endsWith(".localhost")
                || host.endsWith(".local")
                || host.endsWith(".internal")
                || host.equals("::1")
                || host.equals("[::1]")
                || host.equals("0.0.0.0")) {
            return true;
        }
        if (isPrivateOrLoopbackIpv4(host)) {
            return true;
        }
        return !host.contains(".") && !isIpv4Literal(host);
    }

    private static boolean isPrivateOrLoopbackIpv4(String host) {
        int[] octets = parseIpv4(host);
        if (octets == null) {
            return false;
        }
        int a = octets[0];
        int b = octets[1];
        return a == 10
                || a == 127
                || a == 0
                || (a == 169 && b == 254)
                || (a == 192 && b == 168)
                || (a == 172 && b >= 16 && b <= 31);
    }

    private static boolean isIpv4Literal(String host) {
        return parseIpv4(host) != null;
    }

    private static int[] parseIpv4(String host) {
        String[] parts = host.split("\\.", -1);
        if (parts.length != 4) {
            return null;
        }
        int[] octets = new int[4];
        for (int i = 0; i < 4; i++) {
            if (parts[i].isEmpty() || parts[i].length() > 3) {
                return null;
            }
            int value = 0;
            for (int j = 0; j < parts[i].length(); j++) {
                char c = parts[i].charAt(j);
                if (c < '0' || c > '9') {
                    return null;
                }
                value = value * 10 + (c - '0');
            }
            if (value > 255) {
                return null;
            }
            octets[i] = value;
        }
        return octets;
    }
}
