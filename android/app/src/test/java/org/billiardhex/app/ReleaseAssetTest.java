package org.billiardhex.app;

import static org.junit.Assert.*;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InterruptedIOException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.junit.Test;

public class ReleaseAssetTest {
    private static final String APK = "https://github.com/995916639a-coder/billiard-hex/releases/download/v1.2.0/billiard-hex_1.2.0.apk";
    private static final String DIGEST = "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

    @Test public void comparesNumericVersionsAndRejectsOtherTags() throws Exception {
        assertEquals("1.10.0", ReleaseAsset.newerVersion("v1.10.0", "1.9.9"));
        assertEquals("2.0.0", ReleaseAsset.newerVersion("v2.0.0", "1.9.9"));
        assertEquals("1.1.1", ReleaseAsset.newerVersion("v1.1.1", "1.1.0"));
        assertNull(ReleaseAsset.newerVersion("v1.1.0", "1.1.0"));
        assertNull(ReleaseAsset.newerVersion("v1.0.9", "1.1.0"));
        for (String tag : new String[]{"1.2.0", "v2", "v1.2.0-rc1", "v1.02.0", "v999999999999.0.0"}) {
            assertThrows(IOException.class, () -> ReleaseAsset.newerVersion(tag, "1.1.0"));
        }
    }

    @Test public void requiresOfficialAssetSizeAndHash() {
        assertThrows(IOException.class, () -> new ReleaseAsset("1.2.0", APK.replace("github.com", "example.com"), 3, DIGEST));
        assertThrows(IOException.class, () -> new ReleaseAsset("1.2.1", APK, 3, DIGEST));
        assertThrows(IOException.class, () -> new ReleaseAsset("1.2.0", APK, 0, DIGEST));
        assertThrows(IOException.class, () -> new ReleaseAsset("1.2.0", APK, Long.MAX_VALUE, DIGEST));
        assertThrows(IOException.class, () -> new ReleaseAsset("1.2.0", APK, 3, ""));
    }

    @Test public void allowsOnlyGitHubHttpsRedirects() throws Exception {
        assertTrue(ReleaseAsset.allowedRedirect(new URL("https://release-assets.githubusercontent.com/file?sig=123")));
        assertFalse(ReleaseAsset.allowedRedirect(new URL("http://github.com/file")));
        assertFalse(ReleaseAsset.allowedRedirect(new URL("https://github.com.example.com/file")));
        assertFalse(ReleaseAsset.allowedRedirect(new URL("https://github.com:8000/file")));
        assertFalse(ReleaseAsset.allowedRedirect(new URL("https://example.org@github.com/file")));
    }

    @Test public void checksFullDownloadEvenWhenSizeMatches() throws Exception {
        ReleaseAsset asset = new ReleaseAsset("1.2.0", APK, 3, DIGEST);
        List<Integer> progress = new ArrayList<>();
        ByteArrayOutputStream saved = new ByteArrayOutputStream();
        asset.copyVerified(input("abc"), saved, progress::add);
        assertEquals("abc", saved.toString("UTF-8"));
        assertEquals(Collections.singletonList(100), progress);
        for (String invalid : new String[]{"ab", "abcd", "abd"}) {
            assertThrows(IOException.class, () -> asset.copyVerified(input(invalid), new ByteArrayOutputStream(), p -> {}));
        }
    }

    @Test public void cancelledTransferDoesNotWrite() throws Exception {
        ReleaseAsset asset = new ReleaseAsset("1.2.0", APK, 3, DIGEST);
        ByteArrayOutputStream saved = new ByteArrayOutputStream();
        Thread.currentThread().interrupt();
        try {
            assertThrows(InterruptedIOException.class, () -> asset.copyVerified(input("abc"), saved, p -> {}));
            assertEquals(0, saved.size());
        } finally {
            Thread.interrupted();
        }
    }

    private static ByteArrayInputStream input(String data) {
        return new ByteArrayInputStream(data.getBytes(StandardCharsets.UTF_8));
    }
}
