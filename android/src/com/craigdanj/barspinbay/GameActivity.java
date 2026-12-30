// The Android app. It shows the game in ../game full screen, and adds vibration, saving and the back button.
package com.craigdanj.barspinbay;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;

public final class GameActivity extends Activity {
    /** Not a real site: every request to it is answered from the app's own files. */
    private static final String HOST = "bmx.invalid", START = "https://" + HOST + "/index.html";
    private static final int OLDEST_WEBVIEW = 105; // the first version with everything the page uses

    private WebView web;
    private SharedPreferences store;
    private volatile String insets = "0,0,0,0";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        store = getSharedPreferences("game", MODE_PRIVATE);
        if (webViewTooOld()) {
            new AlertDialog.Builder(this).setTitle("One update needed").setMessage("Barspin Bay needs a newer Android System WebView. Update it in the Play Store, then open the game again.")
                    .setPositiveButton("Close", (d, w) -> finish()).setOnCancelListener(d -> finish()).show();
            return;
        }
        open();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
    }

    private static boolean webViewTooOld() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null) return p == null;
        try {
            return Integer.parseInt(p.versionName.split("\\.")[0]) < OLDEST_WEBVIEW;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    @SuppressLint("SetJavaScriptEnabled") // only the game's own files ever run here
    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.launch));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> true); // holding a thumb down should steer, not select
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Host(), "BMXHost");
        web.setWebViewClient(new Files());
        web.setOnApplyWindowInsetsListener((v, i) -> {
            DisplayCutout c = Build.VERSION.SDK_INT >= 28 ? i.getDisplayCutout() : null;
            float d = getResources().getDisplayMetrics().density;
            insets = c == null ? "0,0,0,0" : String.format(Locale.ROOT, "%.1f,%.1f,%.1f,%.1f", c.getSafeInsetLeft() / d, c.getSafeInsetTop() / d, c.getSafeInsetRight() / d, c.getSafeInsetBottom() / d);
            web.evaluateJavascript("window.bmxInsets && bmxInsets('" + insets + "')", null);
            return i;
        });
        // A thumb near the edge should steer, not go back
        if (Build.VERSION.SDK_INT >= 29) web.addOnLayoutChangeListener((v, l, t, r, b, a, e, f, g) -> v.setSystemGestureExclusionRects(Collections.singletonList(new Rect(0, 0, r - l, b - t))));
        setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        fullScreen();
        web.loadUrl(START);
    }

    @SuppressWarnings("deprecation") // the old flags are the only way before Android 11
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus && web != null) fullScreen();
    }

    /** Back pauses the ride or closes a menu. On the title screen it leaves the game. */
    private void back() {
        if (web == null) finish();
        else web.evaluateJavascript("!!(window.bmxBack && bmxBack())", used -> { if (!"true".equals(used)) moveTaskToBack(true); });
    }

    @SuppressWarnings("deprecation") // used before Android 13
    @Override
    public void onBackPressed() {
        back();
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.bmxLeave && bmxLeave()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }

    /** What the page can ask of the phone. Called off the main thread. */
    private final class Host {
        @JavascriptInterface
        public String load() {
            return store.getString("save", null);
        }

        @JavascriptInterface
        public String insets() {
            return insets;
        }

        @JavascriptInterface
        public void post(String text) {
            try {
                JSONObject m = new JSONObject(text);
                if (m.has("save")) store.edit().putString("save", m.getString("save")).apply();
                if (m.has("buzz")) buzz(m.getString("buzz"));
            } catch (JSONException e) {
                android.util.Log.w("BarspinBay", "Unreadable message from the page", e);
            }
        }

        private void buzz(String kind) {
            Vibrator v = getSystemService(Vibrator.class);
            if (v == null || !v.hasVibrator()) return;
            boolean ready = Build.VERSION.SDK_INT >= 29;
            switch (kind) {
                case "light": v.vibrate(ready ? VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK) : VibrationEffect.createOneShot(10, 80)); break;
                case "medium": v.vibrate(ready ? VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK) : VibrationEffect.createOneShot(18, 140)); break;
                case "heavy": v.vibrate(ready ? VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK) : VibrationEffect.createOneShot(40, 255)); break;
                case "success": v.vibrate(ready ? VibrationEffect.createPredefined(VibrationEffect.EFFECT_DOUBLE_CLICK) : VibrationEffect.createWaveform(new long[]{0, 14, 60, 22}, -1)); break;
                default:
            }
        }
    }

    /** Hands the game's own files to the page and refuses everything else. */
    private final class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String path = request.getUrl().getPath();
            if (HOST.equals(request.getUrl().getHost()) && path != null && !path.contains("..")) {
                try {
                    return new WebResourceResponse(type(path), "utf-8", 200, "OK", Map.of("Cache-Control", "no-store"), getAssets().open("game" + path));
                } catch (IOException e) {
                    // falls through to "not found"
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Map.of(), new ByteArrayInputStream(new byte[0]));
        }

        private String type(String path) {
            return path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".jpg") ? "image/jpeg" : "text/plain";
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !HOST.equals(request.getUrl().getHost());
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) { // Android reclaimed the memory: start again from the save
            ((ViewGroup) view.getParent()).removeView(view);
            view.destroy();
            open();
            return true;
        }
    }
}
