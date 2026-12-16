package org.billiardhex.app;

import org.junit.Test;

import static org.junit.Assert.*;

public class UpdateReminderTest {
    @Test public void restoresOnlyAReleaseNewerThanTheInstallation() {
        assertFalse(new UpdateReminder("1.3.2", null).visible());
        assertFalse(new UpdateReminder("1.3.2", "bad").visible());
        assertFalse(new UpdateReminder("1.3.2", "1.3.1").visible());
        assertFalse(new UpdateReminder("1.3.2", "1.3.2").visible());
        assertTrue(new UpdateReminder("1.9.9", "1.10.0").visible());
    }

    @Test public void onlySuccessfulChecksReplaceTheReminder() {
        UpdateReminder badge = new UpdateReminder("1.3.2", null);
        badge.started(100);
        assertFalse(badge.visible());
        badge.checked(200, "1.3.3");
        assertTrue(badge.visible());
        badge.started(300);
        assertTrue(badge.visible());
        badge.checked(400, null);
        assertFalse(badge.visible());
    }

    @Test public void checksAtLaunchAndThrottlesForegroundResumesAndRetries() {
        UpdateReminder badge = new UpdateReminder("1.3.2", "1.3.3");
        assertEquals(0, badge.delay(100));
        badge.started(100);
        assertEquals(UpdateReminder.RETRY - 100, badge.delay(200));
        assertEquals(0, badge.delay(100 + UpdateReminder.RETRY));
        badge.checked(400000, null);
        assertEquals(UpdateReminder.INTERVAL - 1, badge.delay(400001));
        assertEquals(0, badge.delay(400000 + UpdateReminder.INTERVAL));
    }
}
