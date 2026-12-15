package org.billiardhex.app;

import android.annotation.SuppressLint;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

public final class MainActivity extends ComponentActivity {
    private WebView webView;
    private UpdateController updates;
    private RoomBridge rooms;

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        int backgroundColor = getColor(R.color.app_background);
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(backgroundColor));

        FrameLayout content = new FrameLayout(this);
        content.setBackgroundColor(backgroundColor);
        ViewCompat.setOnApplyWindowInsetsListener(content, (view, insets) -> {
            Insets safeArea = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            view.setPadding(safeArea.left, safeArea.top, safeArea.right, safeArea.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        webView = new WebView(this);
        webView.setBackgroundColor(backgroundColor);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        updates = new UpdateController(this, webView);
        webView.addJavascriptInterface(updates, "BilliardUpdates");
        rooms = new RoomBridge(webView);
        webView.addJavascriptInterface(rooms, "BilliardRoom");

        OnBackPressedCallback webBack = new OnBackPressedCallback(false) {
            @Override
            public void handleOnBackPressed() {
                webView.goBack();
            }
        };
        getOnBackPressedDispatcher().addCallback(this, webBack);
        webView.setWebViewClient(new PackagedWebClient(getAssets(), webBack::setEnabled));
        content.addView(webView);
        setContentView(content);

        if (state == null || webView.restoreState(state) == null) {
            webView.loadUrl(PackagedWebClient.HOME_URL);
        }
        webBack.setEnabled(webView.canGoBack());
    }

    @Override
    protected void onResume() {
        super.onResume();
        updates.onResume();
    }

    @Override
    protected void onPause() {
        updates.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        webView.saveState(state);
    }

    @Override
    protected void onDestroy() {
        updates.close();
        rooms.close();
        webView.removeJavascriptInterface("BilliardRoom");
        webView.removeJavascriptInterface("BilliardUpdates");
        ((FrameLayout) webView.getParent()).removeView(webView);
        webView.destroy();
        super.onDestroy();
    }
}
