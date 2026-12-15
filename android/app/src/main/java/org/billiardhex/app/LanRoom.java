package org.billiardhex.app;

import java.io.Closeable;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

final class LanRoom implements Closeable {
    interface Listener {
        void event(String type, String data);
    }

    private final Listener listener;
    private final ArrayBlockingQueue<String> queue = new ArrayBlockingQueue<>(32);
    private volatile boolean stopped;
    private volatile ServerSocket server;
    private volatile Socket peer;

    LanRoom(Listener listener) {
        this.listener = listener;
    }

    // The final three digits identify a phone on a typical /24 Wi-Fi network.
    static String number(Inet4Address address) {
        return Integer.toString((100 + new SecureRandom().nextInt(900)) * 1000
                + (address.getAddress()[3] & 255));
    }

    static InetAddress target(Inet4Address local, String room, String override) throws IOException {
        byte[] ip = local.getAddress();
        if (override.isEmpty()) {
            int last = Integer.parseInt(room.substring(3));
            if (last > 255) throw new IOException();
            ip[3] = (byte) last;
        } else {
            if (!override.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}")) throw new IOException();
            String[] parts = override.split("\\.");
            for (int i = 0; i < 4; i++) {
                int value = Integer.parseInt(parts[i]);
                if (value > 255) throw new IOException();
                ip[i] = (byte) value;
            }
        }
        InetAddress remote = InetAddress.getByAddress(ip);
        if (!remote.isSiteLocalAddress()) throw new IOException();
        return remote;
    }

    void run(Inet4Address local, String room, String password, String override) {
        if (local == null || !local.isSiteLocalAddress()) {
            listener.event("error", "请先连接同一 Wi-Fi，再进入房间");
            return;
        }
        boolean host = room.isEmpty();
        if (host) room = number(local);
        int port = 42000 + Integer.parseInt(room.substring(0, 3));
        try {
            if (host) {
                try (ServerSocket socket = new ServerSocket()) {
                    server = socket;
                    if (stopped) return;
                    socket.setReuseAddress(true);
                    socket.bind(new InetSocketAddress(local, port), 2);
                    listener.event("waiting", room + "|" + local.getHostAddress());
                    while (!stopped) {
                        Socket next = socket.accept();
                        connect(next, true, room, password);
                    }
                }
            } else {
                try (Socket socket = new Socket()) {
                    peer = socket;
                    if (stopped) return;
                    socket.bind(new InetSocketAddress(local, 0));
                    socket.connect(new InetSocketAddress(target(local, room, override), port), 5000);
                    connect(socket, false, room, password);
                }
            }
        } catch (IOException e) {
            if (!stopped) listener.event("error", host ? "无法创建房间，请重新创建" : "未找到房间，请核对房号和 Wi-Fi");
        }
    }

    private void connect(Socket socket, boolean host, String room, String password) {
        boolean connected = false;
        Thread writer = null;
        try (Socket connection = socket) {
            peer = connection;
            if (stopped || !connection.getInetAddress().isSiteLocalAddress()) return;
            connection.setSoTimeout(7000);
            connection.setTcpNoDelay(true);
            DataInputStream in = new DataInputStream(connection.getInputStream());
            DataOutputStream out = new DataOutputStream(connection.getOutputStream());
            byte[] own = RoomChannel.randomBytes(), other = new byte[16];
            out.writeUTF("HEX/1/" + room);
            out.write(own);
            out.flush();
            if (!in.readUTF().equals("HEX/1/" + room)) throw new IOException();
            in.readFully(other);
            RoomChannel channel = new RoomChannel(host, room, password,
                    host ? own : other, host ? other : own);
            if (!host) channel.write(out, "join");
            if (!channel.read(in).equals(host ? "join" : "ready")) throw new IOException();
            if (host) channel.write(out, "ready");
            queue.clear();
            connected = true;
            writer = new Thread(() -> {
                try {
                    while (!stopped && !connection.isClosed()) {
                        String text = queue.poll(3, TimeUnit.SECONDS);
                        channel.write(out, text == null ? "" : text);
                    }
                } catch (IOException | GeneralSecurityException | InterruptedException e) {
                    dispose(connection);
                }
            }, "room-send");
            writer.start();
            connection.setSoTimeout(13000);
            listener.event("connected", "");
            while (!stopped) {
                String data = channel.read(in);
                if (!data.isEmpty()) listener.event("message", data);
            }
        } catch (IOException | GeneralSecurityException e) {
            if (!connected && !host && !stopped)
                listener.event("error", "无法加入，请核对房号、密码和房间是否已满");
        } finally {
            if (writer != null) writer.interrupt();
            if (connected && !stopped) listener.event("lost", "");
        }
    }

    void send(String data) {
        if (!stopped && !queue.offer(data)) dispose(peer);
    }

    private static void dispose(Closeable object) {
        try {
            if (object != null) object.close();
        } catch (IOException ignored) { }
    }

    @Override public void close() {
        stopped = true;
        dispose(server);
        dispose(peer);
    }
}
