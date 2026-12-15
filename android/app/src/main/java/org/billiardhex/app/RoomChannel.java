package org.billiardhex.app;

import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;

import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/** A fresh key per connection, with separate counters for each direction. */
final class RoomChannel {
    private final SecretKeySpec key;
    private final int direction;
    private long sent, received;

    static byte[] randomBytes() {
        byte[] bytes = new byte[16];
        new SecureRandom().nextBytes(bytes);
        return bytes;
    }

    RoomChannel(boolean host, String room, String password, byte[] server, byte[] client)
            throws GeneralSecurityException {
        byte[] salt = ByteBuffer.allocate(38).put(server).put(client)
                .put(room.getBytes(StandardCharsets.US_ASCII)).array();
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, 100000, 128);
        try {
            key = new SecretKeySpec(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                    .generateSecret(spec).getEncoded(), "AES");
        } finally {
            spec.clearPassword();
        }
        direction = host ? 1 : 0;
    }

    private byte[] transform(int mode, int side, long counter, byte[] bytes)
            throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        byte[] iv = ByteBuffer.allocate(12).putInt(side).putLong(counter).array();
        cipher.init(mode, key, new GCMParameterSpec(128, iv));
        return cipher.doFinal(bytes);
    }

    void write(DataOutputStream out, String value) throws IOException, GeneralSecurityException {
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > 2048) throw new IOException("Room message too long");
        byte[] frame = transform(Cipher.ENCRYPT_MODE, direction, sent++, bytes);
        out.writeShort(frame.length);
        out.write(frame);
        out.flush();
    }

    String read(DataInputStream in) throws IOException, GeneralSecurityException {
        int length = in.readUnsignedShort();
        if (length < 16 || length > 2064) throw new IOException("Invalid room message");
        byte[] bytes = new byte[length];
        in.readFully(bytes);
        return new String(transform(Cipher.DECRYPT_MODE, 1 - direction, received++, bytes),
                StandardCharsets.UTF_8);
    }
}
