# Third-Party Notices & Architectural References

This standalone Android NFC HCE prototype is an original, minimal pure-Java implementation with **zero third-party runtime dependencies**. Only JUnit 4 (`junit:junit:4.13.2`, EPL-1.0) is used for unit tests.

The design was informed by reviewing the following open-source repositories as interoperability and security references (no source code was copied verbatim, and none are bundled as dependencies):

1. **`leeauf-dev/nfcpocket`** — Licensed under **Apache License 2.0**
   - https://github.com/leeauf-dev/nfcpocket
   - Referenced for: NFC Forum Type 4 Tag AID/CC/NDEF file layout, `CardEmulation.setPreferredService` foreground scoping, Android 15 (`API 35+`) `setDiscoveryTechnology` listen-only mode, and reporting real reads only past the 2-byte `NLEN` header.

2. **`arussin/url-nfc-tap`** — Licensed under **MIT License**
   - https://github.com/arussin/url-nfc-tap
   - Referenced for: pure-Java decoupled APDU state machine design, `android:requireDeviceUnlock="true"`, omitting `android.permission.INTERNET`, isolating under `category="other"` to protect Google Wallet routing, and stopping responses when inactive/backgrounded.

3. **`MichaelsPlayground/NfcHceNdefEmulator`** — Licensed under **Apache License 2.0**
   - https://github.com/MichaelsPlayground/NfcHceNdefEmulator
   - Reviewed for historical Type 4 Tag APDU interoperability notes only; not reused due to outdated `targetSdk` and always-on service behavior.

4. **`devpato/react-NFC-sample`** — **No license detected**
   - https://github.com/devpato/react-NFC-sample
   - Reviewed conceptually only for Web NFC API limitations. **Zero code was copied or adapted** from this repository.
