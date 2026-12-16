package org.billiardhex.app;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

// Only a successful release lookup can replace the last known result.
final class UpdateReminder {
    static final long INTERVAL = TimeUnit.HOURS.toMillis(1);
    static final long RETRY = TimeUnit.MINUTES.toMillis(5);
    private long nextCheck;
    private String newer;

    UpdateReminder(String installed, String cached) {
        if (cached == null) return;
        try {
            newer = ReleaseAsset.newerVersion("v" + cached, installed);
        } catch (IOException ignored) {
            // Discard malformed or obsolete preferences.
        }
    }

    boolean visible() {
        return newer != null;
    }

    long delay(long now) {
        return Math.max(0, nextCheck - now);
    }

    void started(long now) {
        nextCheck = now + RETRY;
    }

    void checked(long now, String version) {
        newer = version;
        nextCheck = now + INTERVAL;
    }
}
