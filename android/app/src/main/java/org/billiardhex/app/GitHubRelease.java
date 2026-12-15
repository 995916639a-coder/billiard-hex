package org.billiardhex.app;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.util.function.IntConsumer;

import javax.net.ssl.HttpsURLConnection;

final class GitHubRelease {
    private static final String LATEST = "https://api.github.com/repos/" + ReleaseAsset.REPOSITORY + "/releases/latest";
    final String version;
    final String notes;
    final ReleaseAsset apk;

    private GitHubRelease(String version, String notes, ReleaseAsset apk) {
        this.version = version;
        this.notes = notes;
        this.apk = apk;
    }

    static GitHubRelease check(String current) throws IOException, JSONException {
        HttpsURLConnection connection = open(new URL(LATEST), false);
        try (InputStream input = connection.getInputStream()) {
            ByteArrayOutputStream body = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            for (int n; (n = input.read(buffer)) != -1;) {
                if (body.size() + n > 1024 * 1024) throw new IOException("Oversized release");
                body.write(buffer, 0, n);
            }
            return parse(new JSONObject(body.toString("UTF-8")), current);
        } finally {
            connection.disconnect();
        }
    }

    static GitHubRelease parse(JSONObject data, String current) throws IOException, JSONException {
        if (data.getBoolean("draft") || data.getBoolean("prerelease")) throw new IOException("Not stable");
        String version = ReleaseAsset.newerVersion(data.getString("tag_name"), current);
        if (version == null) return null;
        String notes = data.isNull("body") ? "" : data.getString("body");
        notes = notes.substring(0, Math.min(12000, notes.length()));
        JSONArray assets = data.getJSONArray("assets");
        for (int i = 0; i < assets.length(); i++) {
            JSONObject item = assets.getJSONObject(i);
            if (!ReleaseAsset.fileName(version).equals(item.optString("name"))
                    || !"uploaded".equals(item.optString("state"))) continue;
            try {
                ReleaseAsset apk = new ReleaseAsset(version, item.optString("browser_download_url"),
                        item.optLong("size"), item.optString("digest"));
                return new GitHubRelease(version, notes, apk);
            } catch (IOException invalidMetadata) {
                // Show the release notes and a manual link, never install an unverifiable asset.
                break;
            }
        }
        return new GitHubRelease(version, notes, null);
    }

    void download(File file, IntConsumer progress) throws IOException {
        HttpsURLConnection connection = open(new URL(apk.url), true);
        try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(file)) {
            apk.copyVerified(input, output, progress);
        } finally {
            connection.disconnect();
        }
    }

    private static HttpsURLConnection open(URL url, boolean allowCdn) throws IOException {
        for (int hop = 0; hop <= 4; hop++) {
            HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(20000);
            connection.setUseCaches(false);
            connection.setRequestProperty("User-Agent", "BilliardHex-Android");
            connection.setRequestProperty("Accept", allowCdn ? "application/octet-stream" : "application/vnd.github+json");
            try {
                int code = connection.getResponseCode();
                if (code == 200) return connection;
                String location = connection.getHeaderField("Location");
                if (!allowCdn || code < 300 || code >= 400 || location == null) throw new IOException("HTTP " + code);
                url = new URL(url, location);
                if (!ReleaseAsset.allowedRedirect(url)) throw new IOException("Unexpected download host");
            } catch (IOException e) {
                connection.disconnect();
                throw e;
            }
            connection.disconnect();
        }
        throw new IOException("Too many redirects");
    }
}
