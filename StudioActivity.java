package com.soratelier.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import org.json.JSONObject;

/** This WebView hosts only the local, compiled drawing studio. */
public final class StudioActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String PAGE = ORIGIN + "/studio/index.html";
    private FrameLayout root;
    private WebView web;
    private Documents documents;
    private boolean ready, dead;
    private long lastCrash;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        startStudio();
    }

    private WebResourceResponse denied() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found", null,
                new ByteArrayInputStream(new byte[0]));
    }

    @android.annotation.SuppressLint("SetJavaScriptEnabled")
    private void startStudio() {
        ready = false;
        // Only the separate development manifest opts in to inspection.
        boolean inspect = (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        WebView.setWebContentsDebuggingEnabled(inspect);
        web = new WebView(this);
        documents = new Documents(this);
        Documents files = documents;
        web.setBackgroundColor(Color.rgb(248,249,253));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setSaveEnabled(false);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setBlockNetworkLoads(true);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setUseWideViewPort(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return true; }
            @Override public boolean shouldOverrideUrlLoading(WebView w, String url) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                String url = r.getUrl().toString();
                if (!"GET".equals(r.getMethod())) return denied();
                if (r.isForMainFrame() && PAGE.equals(url)) {
                    try {
                        HashMap<String,String> h = new HashMap<>();
                        h.put("Cache-Control","no-store");
                        h.put("X-Content-Type-Options","nosniff");
                        return new WebResourceResponse("text/html","UTF-8",200,"OK",h,
                                getAssets().open("index.html"));
                    } catch (IOException ex) { return denied(); }
                }
                if (!r.isForMainFrame() && url.startsWith(ORIGIN+"/read/")) {
                    WebResourceResponse response=files.readOnce(url.substring((ORIGIN+"/read/").length()));
                    if (response!=null) return response;
                }
                return denied();
            }
            @Override public void onPageFinished(WebView w, String url) {
                ready = w==web && PAGE.equals(url);
            }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail detail) {
                if (web!=w || dead) return true;
                ready=false;
                files.shutdown();
                root.removeView(w);
                w.destroy();web=null;
                long now=android.os.SystemClock.elapsedRealtime();
                boolean retry=lastCrash==0 || now-lastCrash>30000;
                lastCrash=now;
                if (retry) startStudio();
                new AlertDialog.Builder(StudioActivity.this).setTitle("Drawing view closed")
                    .setMessage("Android stopped the drawing view. Reopen your painting from the gallery to continue from its last autosave.")
                    .setCancelable(false)
                    .setPositiveButton(retry?"Gallery":"Close",(d,i)->{if(!retry)finish();}).show();
                return true;
            }
        });
        web.addJavascriptInterface(files, "SoraFiles");
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        web.loadUrl(PAGE);
    }

    void answer(Documents source,String key,String value,String error,boolean canceled) {
        runOnUiThread(()->{
            if (dead || web==null || documents!=source) return;
            String js="window.SoraMobile&&SoraMobile.result("+JSONObject.quote(key)+","
                +JSONObject.quote(value==null?"":value)+","+JSONObject.quote(error==null?"":error)+","+canceled+")";
            web.evaluateJavascript(js,null);
        });
    }
    @Override protected void onActivityResult(int request, int code, Intent data) {
        super.onActivityResult(request,code,data);
        if (documents!=null) documents.result(request,code,data);
    }
    private void handleBack() {
        if (!ready || web==null) { moveTaskToBack(true);return; }
        web.evaluateJavascript("window.SoraMobile?SoraMobile.back():false",
            r->{ if(!dead && "false".equals(r)) moveTaskToBack(true); });
    }
    @Override public void onBackPressed(){ handleBack(); }
    @Override protected void onPause(){
        if (ready && web!=null) web.evaluateJavascript("window.SoraMobile&&SoraMobile.pause()",null);
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();
        if (web!=null) web.onResume();
    }
    @Override protected void onDestroy(){
        dead=true;ready=false;
        if(documents!=null) documents.shutdown();
        if(web!=null){
            root.removeView(web);
            web.removeJavascriptInterface("SoraFiles");
            web.destroy();web=null;
        }
        super.onDestroy();
    }
}
