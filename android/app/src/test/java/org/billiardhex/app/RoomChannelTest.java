package org.billiardhex.app;

import static org.junit.Assert.*;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.security.GeneralSecurityException;

import org.junit.Test;

public class RoomChannelTest {
    private final byte[] host = RoomChannel.randomBytes(), guest = RoomChannel.randomBytes();

    @Test public void numberedRoomAndManualAddress() throws Exception {
        Inet4Address address = (Inet4Address) InetAddress.getByName("192.168.3.6");
        assertTrue(LanRoom.number(address).matches("[1-9][0-9]{2}006"));
        assertEquals("192.168.3.10", LanRoom.target(address, "102010", "").getHostAddress());
        assertEquals("192.168.2.10", LanRoom.target(address, "102010", "192.168.2.10").getHostAddress());
        assertThrows(IOException.class, () -> LanRoom.target(address, "102999", ""));
        assertThrows(IOException.class, () -> LanRoom.target(address, "102010", "invalid"));
    }

    private RoomChannel channel(boolean server, String room, String password) throws Exception {
        return new RoomChannel(server, room, password, host, guest);
    }

    @Test public void exchangedFramesKeepTheirOrderInBothDirections() throws Exception {
        RoomChannel a = channel(true, "320001", "123456");
        RoomChannel b = channel(false, "320001", "123456");
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        DataOutputStream out = new DataOutputStream(bytes);
        a.write(out, "共享城邦");
        a.write(out, "");
        b.write(out, "hold");
        DataInputStream in = new DataInputStream(new ByteArrayInputStream(bytes.toByteArray()));
        assertEquals("共享城邦", b.read(in));
        assertEquals("", b.read(in));
        assertEquals("hold", a.read(in));
    }

    @Test public void wrongPasswordAndOtherRoomAreRejected() throws Exception {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        channel(false, "320001", "123456").write(new DataOutputStream(bytes), "join");
        for (RoomChannel receiver : new RoomChannel[]{
                channel(true, "320001", "123457"), channel(true, "320002", "123456")}) {
            DataInputStream in = new DataInputStream(new ByteArrayInputStream(bytes.toByteArray()));
            assertThrows(GeneralSecurityException.class, () -> receiver.read(in));
        }
    }
}
