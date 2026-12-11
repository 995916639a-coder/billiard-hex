package org.billiardhex.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.function.Consumer;
import java.util.regex.Pattern;

final class PackagedWebClient extends WebViewClient {
    private static final String HOST = "appassets.androidplatform.net";
    static final String HOME_URL = "https://" + HOST + "/";
    private static final Pattern ASSET_PATH = Pattern.compile("/[A-Za-z0-9._/-]*");

    private final AssetManager assets;
    private final Consumer<Boolean> onHistoryChanged;

    PackagedWebClient(AssetManager assets, Consumer<Boolean> onHistoryChanged) {
        this.assets = assets;
        this.onHistoryChanged = onHistoryChanged;
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        return !isPackagedOrigin(request.getUrl());
    }

    @Override
    public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
        onHistoryChanged.accept(view.canGoBack());
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri url = request.getUrl();
        String path = url.getPath();
        if (!isPackagedOrigin(url) || path == null || !ASSET_PATH.matcher(path).matches()
                || path.contains("/../") || path.endsWith("/..")) {
            return notFound();
        }

        if (path.endsWith("/")) path += "index.html";
        String extension = MimeTypeMap.getFileExtensionFromUrl(path);
        String mimeType = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
        if (extension.equals("js") || extension.equals("mjs")) mimeType = "text/javascript";
        if (mimeType == null) mimeType = "application/octet-stream";
        String encoding = mimeType.startsWith("text/") ? "UTF-8" : null;

        try {
            return new WebResourceResponse(mimeType, encoding, assets.open("web" + path));
        } catch (IOException e) {
            return notFound();
        }
    }

    private static boolean isPackagedOrigin(Uri url) {
        return "https".equals(url.getScheme()) && HOST.equals(url.getEncodedAuthority());
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
}
