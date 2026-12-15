package org.billiardhex.app;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.net.Inet4Address;

public final class RoomBridge {
    private final WebView view;
    private final ConnectivityManager networks;
    private volatile LanRoom current;
    private volatile int generation;

    RoomBridge(WebView view) {
        this.view = view;
        networks = (ConnectivityManager) view.getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
    }

    private Inet4Address wifi() {
        for (Network network : networks.getAllNetworks()) {
            NetworkCapabilities caps = networks.getNetworkCapabilities(network);
            LinkProperties properties = networks.getLinkProperties(network);
            if (caps == null || properties == null || !caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) continue;
            for (LinkAddress link : properties.getLinkAddresses()) {
                if (link.getAddress() instanceof Inet4Address && link.getAddress().isSiteLocalAddress())
                    return (Inet4Address) link.getAddress();
            }
        }
        return null;
    }

    @JavascriptInterface public void open(String room, String password, String ip) {
        if (room == null || password == null || ip == null) return;
        if (!room.matches("([0-9]{6})?") || !password.matches("[0-9]{6}") || ip.length() > 15) return;
        close();
        int request = generation;
        view.post(() -> {
            if (generation != request || !(PackagedWebClient.HOME_URL + "#room").equals(view.getUrl())) return;
            LanRoom.Listener events = (type, data) -> view.post(() -> {
                if (generation != request) return;
                view.evaluateJavascript("window.dispatchEvent(new CustomEvent('billiard-room',"
                        + "{detail:[" + JSONObject.quote(type) + "," + JSONObject.quote(data) + "]}))", null);
            });
            LanRoom link = new LanRoom(events);
            current = link;
            if (generation != request) {
                link.close();
                return;
            }
            new Thread(() -> {
                try {
                    link.run(wifi(), room, password, ip);
                } catch (SecurityException e) {
                    events.event("error", "请检查局域网访问权限");
                }
            }, "room-link").start();
        });
    }

    @JavascriptInterface public void send(String message) {
        LanRoom link = current;
        if (link != null && message != null && message.length() <= 2048) link.send(message);
    }

    @JavascriptInterface public void close() {
        LanRoom link = current;
        current = null;
        generation++;
        if (link != null) link.close();
    }
}
