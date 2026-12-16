package org.billiardhex.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public final class UpdateController {
    private final Activity activity;
    private final WebView web;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final File directory;
    private final SharedPreferences preferences;
    private final UpdateReminder reminder;
    private final Runnable automaticCheck = this::checkIfDue;
    private GitHubRelease release;
    private File verified;
    private Future<?> task;
    // Ignore callbacks already queued on the UI thread when a task is cancelled.
    private int generation;
    private boolean awaitingPermission;
    private boolean resumed;
    private volatile String snapshot;

    UpdateController(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        preferences = activity.getSharedPreferences("updates", Activity.MODE_PRIVATE);
        reminder = new UpdateReminder(installedVersion(), preferences.getString("newer", null));
        snapshot = stateJson("idle", 0);
        directory = new File(activity.getCacheDir(), "updates");
        worker.execute(() -> {
            File[] files = directory.listFiles();
            if (files != null) {
                for (File file : files) {
                    if (file.getName().endsWith(".apk") && file.lastModified() < System.currentTimeMillis() - 86400000L) {
                        file.delete();
                    }
                }
            }
        });
    }

    // The packaged page can request fixed actions only. URLs and file paths stay native.
    @JavascriptInterface
    public String state() {
        return snapshot;
    }

    @JavascriptInterface
    public void request(String action) {
        web.post(() -> {
            if (worker.isShutdown() || !onUpdatesPage() || action == null) return;
            if ("cancel".equals(action) && task != null) {
                generation++;
                task.cancel(true);
                task = null;
                publish(releasePhase(), 0);
            } else if (task == null) {
                switch (action) {
                    case "check": check(false); break;
                    case "download": download(); break;
                    case "install": install(); break;
                    case "github": openReleases(); break;
                }
            }
        });
    }

    private boolean onUpdatesPage() {
        return resumed && (PackagedWebClient.HOME_URL + "#updates").equals(web.getUrl());
    }

    private String installedVersion() {
        try {
            return activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            throw new IllegalStateException(e);
        }
    }

    private String releasePhase() {
        return release == null ? "idle" : release.apk == null ? "manual" : "available";
    }

    private String stateJson(String phase, int percent) {
        Map<String, Object> state = new HashMap<>();
        state.put("phase", phase);
        state.put("hasUpdate", reminder.visible());
        state.put("percent", percent);
        if (release != null) {
            state.put("version", release.version);
            state.put("notes", release.notes);
            if (release.apk != null) state.put("bytes", release.apk.size);
        }
        return new JSONObject(state).toString();
    }

    private void publish(String phase, int percent) {
        snapshot = stateJson(phase, percent);
        web.evaluateJavascript("window.dispatchEvent(new Event('billiard-update'))", null);
    }

    private void checkIfDue() {
        if (!resumed || worker.isShutdown()) return;
        web.removeCallbacks(automaticCheck);
        long delay = reminder.delay(SystemClock.elapsedRealtime());
        if (delay == 0 && task == null && verified == null && !onUpdatesPage()) {
            check(true);
        }
        web.postDelayed(automaticCheck, delay == 0 ? UpdateReminder.RETRY : delay);
    }

    private void check(boolean automatic) {
        reminder.started(SystemClock.elapsedRealtime());
        if (!automatic) {
            release = null;
            if (verified != null) verified.delete();
            verified = null;
        }
        publish("checking", 0);
        int id = ++generation;
        task = worker.submit(() -> {
            try {
                GitHubRelease found = GitHubRelease.check(installedVersion());
                web.post(() -> {
                    if (id != generation) return;
                    task = null;
                    release = found;
                    String version = found == null ? null : found.version;
                    reminder.checked(SystemClock.elapsedRealtime(), version);
                    preferences.edit().putString("newer", version).apply();
                    publish(found == null ? "current" : releasePhase(), 0);
                });
            } catch (Exception e) {
                web.post(() -> {
                    if (id != generation) return;
                    task = null;
                    publish(automatic ? releasePhase() : "checkFailed", 0);
                });
            }
        });
    }

    private void fail(int id, String phase) {
        web.post(() -> {
            if (id != generation) return;
            task = null;
            publish(phase, 0);
        });
    }

    private void download() {
        GitHubRelease selected = release;
        if (selected == null || selected.apk == null || verified != null) return;
        int id = ++generation;
        publish("downloading", 0);
        task = worker.submit(() -> {
            File file = null;
            try {
                if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("No update cache");
                file = File.createTempFile("release-", ".apk", directory);
                selected.download(file, percent -> web.post(() -> {
                    if (id == generation) publish(percent == 100 ? "verifying" : "downloading", percent);
                }));
                File apk = file;
                boolean matches = matchesInstallation(apk, selected.version);
                web.post(() -> {
                    if (id != generation || !matches) apk.delete();
                    if (id != generation) return;
                    task = null;
                    if (!matches) {
                        publish("incompatible", 0);
                        return;
                    }
                    verified = apk;
                    publish("ready", 100);
                    if (onUpdatesPage()) install();
                });
            } catch (Exception e) {
                if (file != null) file.delete();
                fail(id, "downloadFailed");
            }
        });
    }

    @SuppressWarnings("deprecation")
    private boolean matchesInstallation(File file, String version) throws PackageManager.NameNotFoundException {
        PackageManager pm = activity.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo installed = pm.getPackageInfo(activity.getPackageName(), flags);
        PackageInfo candidate = pm.getPackageArchiveInfo(file.getAbsolutePath(), flags);
        if (candidate == null || !installed.packageName.equals(candidate.packageName)
                || !version.equals(candidate.versionName)) return false;

        Signature[] local;
        Signature[] remote;
        if (Build.VERSION.SDK_INT >= 28) {
            if (candidate.getLongVersionCode() <= installed.getLongVersionCode()
                    || installed.signingInfo == null || candidate.signingInfo == null) return false;
            local = installed.signingInfo.getApkContentsSigners();
            remote = candidate.signingInfo.getApkContentsSigners();
        } else {
            if (candidate.versionCode <= installed.versionCode) return false;
            local = installed.signatures;
            remote = candidate.signatures;
        }
        return local != null && local.length > 0 && Arrays.equals(local, remote);
    }

    private void install() {
        if (verified == null) return;
        if (!verified.isFile()) {
            verified = null;
            publish("downloadFailed", 0);
            return;
        }
        try {
            if (!activity.getPackageManager().canRequestPackageInstalls()) {
                publish("permission", 100);
                awaitingPermission = true;
                activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + activity.getPackageName())));
                return;
            }
            Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".updates", verified);
            Intent installer = new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            publish("ready", 100);
            activity.startActivity(installer);
        } catch (RuntimeException e) {
            awaitingPermission = false;
            publish("installFailed", 100);
        }
    }

    private void openReleases() {
        String url = ReleaseAsset.RELEASES + (release == null ? "" : "/tag/v" + release.version);
        try {
            activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(activity, "未找到可打开 GitHub 的浏览器", Toast.LENGTH_SHORT).show();
        }
    }

    void onResume() {
        resumed = true;
        checkIfDue();
        if (!awaitingPermission) return;
        awaitingPermission = false;
        if (onUpdatesPage() && activity.getPackageManager().canRequestPackageInstalls()) install();
    }

    void onPause() {
        resumed = false;
        web.removeCallbacks(automaticCheck);
    }

    void close() {
        web.removeCallbacks(automaticCheck);
        generation++;
        worker.shutdownNow();
    }
}
