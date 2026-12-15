package org.billiardhex.app;

import java.io.IOException;
import java.io.InputStream;
import java.io.InterruptedIOException;
import java.io.OutputStream;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.function.IntConsumer;
import java.util.regex.Pattern;

final class ReleaseAsset {
    static final String REPOSITORY = "995916639a-coder/billiard-hex";
    static final String RELEASES = "https://github.com/" + REPOSITORY + "/releases";
    private static final Pattern VERSION = Pattern.compile("(?:0|[1-9][0-9]{0,8})(?:\\.(?:0|[1-9][0-9]{0,8})){2}");

    final String version;
    final String url;
    final long size;
    private final String digest;

    static String newerVersion(String tag, String current) throws IOException {
        if (!tag.startsWith("v") || !VERSION.matcher(tag.substring(1)).matches()
                || !VERSION.matcher(current).matches()) throw new IOException("Invalid release version");
        String version = tag.substring(1);
        String[] latest = version.split("\\.");
        String[] installed = current.split("\\.");
        for (int i = 0; i < latest.length; i++) {
            int diff = Integer.parseInt(latest[i]) - Integer.parseInt(installed[i]);
            if (diff != 0) return diff > 0 ? version : null;
        }
        return null;
    }

    static String fileName(String version) {
        return "billiard-hex_" + version + ".apk";
    }

    ReleaseAsset(String version, String url, long size, String digest) throws IOException {
        if (!VERSION.matcher(version).matches()
                || !url.equals(RELEASES + "/download/v" + version + "/" + fileName(version))
                || size <= 0 || size > 128L * 1024 * 1024 || !digest.matches("sha256:[0-9a-f]{64}")) {
            throw new IOException("Invalid APK metadata");
        }
        this.version = version;
        this.url = url;
        this.size = size;
        this.digest = digest.substring(7);
    }

    static boolean allowedRedirect(URL url) {
        String host = url.getHost();
        return "https".equals(url.getProtocol()) && url.getUserInfo() == null
                && (url.getPort() == -1 || url.getPort() == 443)
                && ("release-assets.githubusercontent.com".equals(host)
                || "objects.githubusercontent.com".equals(host) || "github.com".equals(host));
    }

    void copyVerified(InputStream input, OutputStream output, IntConsumer progress) throws IOException {
        MessageDigest sha;
        try {
            sha = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new AssertionError(e);
        }
        long count = 0;
        int last = 0;
        byte[] buffer = new byte[32768];
        for (int length; (length = input.read(buffer)) != -1;) {
            if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
            count += length;
            if (count > size) throw new IOException("Unexpected response length");
            sha.update(buffer, 0, length);
            output.write(buffer, 0, length);
            int percent = (int) (count * 100 / size);
            if (percent > last) {
                last = percent;
                progress.accept(percent);
            }
        }
        if (count != size) throw new IOException("Incomplete download");
        StringBuilder actual = new StringBuilder(64);
        for (byte b : sha.digest()) {
            actual.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
        }
        if (!digest.contentEquals(actual)) throw new IOException("APK digest mismatch");
    }
}
