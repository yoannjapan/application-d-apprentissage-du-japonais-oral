package io.github.yoannjapan.hanaso;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Hanasō dans une application Android. La page vient du site : elle se met donc à jour toute seule, et reste disponible sans connexion. */
public class Accueil extends Activity {
  static final String HOTE = "yoannjapan.github.io", ADRESSE = "https://" + HOTE + "/application-d-apprentissage-du-japonais-oral/", ATTENTE = "file:///android_asset/attente.html";
  private static final int MICRO = 1;
  private FrameLayout cadre;
  WebView page;
  private PermissionRequest demande;
  private boolean question; /* la question d'Android est à l'écran */

  @Override protected void onCreate(Bundle etat) {
    super.onCreate(etat);
    cadre = new FrameLayout(this);
    setContentView(cadre);
    /* La page ne passe jamais sous la barre d'état, la barre du bas ou le clavier */
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      cadre.setOnApplyWindowInsetsListener((v, i) -> {
        Insets b = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        v.setPadding(b.left, b.top, b.right, b.bottom);
        return WindowInsets.CONSUMED;
      });
    }
    couleurs();
    ouvre(etat);
  }

  private void ouvre(Bundle etat) {
    page = new WebView(this);
    page.setBackgroundColor(getColor(R.color.fond));
    page.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings r = page.getSettings();
    r.setJavaScriptEnabled(true);
    r.setDomStorageEnabled(true);
    r.setMediaPlaybackRequiresUserGesture(false);
    r.setAllowFileAccess(false);
    r.setAllowContentAccess(false);
    r.setTextZoom(100); /* la taille du texte se règle dans Hanasō */
    r.setUserAgentString(r.getUserAgentString() + " HanasoAPK/1");
    page.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
        Uri u = q.getUrl();
        if (HOTE.equals(u.getHost()) && "https".equals(u.getScheme())) return false;
        String s = u.getScheme();
        if ("https".equals(s) || "http".equals(s) || "mailto".equals(s)) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* rien pour l'ouvrir */ }
        return true;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest q, WebResourceError e) { if (q.isForMainFrame()) v.loadUrl(ATTENTE); }
      /* Android a fermé la page pour libérer de la mémoire : on la rouvre */
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { cadre.removeView(v); v.destroy(); demande = null; ouvre(null); return true; }
    });
    page.setWebChromeClient(new WebChromeClient() {
      /* Le micro, et rien d'autre, seulement pour Hanasō */
      @Override public void onPermissionRequest(PermissionRequest q) {
        boolean micro = false;
        for (String x : q.getResources()) micro |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x);
        if (!micro || !HOTE.equals(q.getOrigin().getHost())) { q.deny(); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { accorde(q); return; }
        if (demande != null) demande.deny();
        demande = q;
        if (question) return;
        question = true;
        requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, MICRO);
      }
      @Override public void onPermissionRequestCanceled(PermissionRequest q) { if (q == demande) demande = null; }
    });
    cadre.addView(page, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    if (etat == null || page.restoreState(etat) == null) page.loadUrl(ADRESSE);
  }

  private static void accorde(PermissionRequest q) { q.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE}); }

  @Override public void onRequestPermissionsResult(int code, String[] noms, int[] ok) {
    super.onRequestPermissionsResult(code, noms, ok);
    question = false;
    PermissionRequest q = demande;
    demande = null;
    if (code != MICRO || q == null) return;
    if (ok.length > 0 && ok[0] == PackageManager.PERMISSION_GRANTED) accorde(q); else q.deny();
  }

  /* Les couleurs autour de la page suivent le mode clair ou sombre du téléphone */
  private void couleurs() {
    int f = getColor(R.color.fond);
    cadre.setBackgroundColor(f);
    if (page != null) page.setBackgroundColor(f);
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController c = getWindow().getInsetsController();
      int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
      if (c != null) c.setSystemBarsAppearance(getResources().getBoolean(R.bool.clair) ? m : 0, m);
      if (Build.VERSION.SDK_INT < 35) { getWindow().setStatusBarColor(f); getWindow().setNavigationBarColor(f); }
    }
  }

  @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); couleurs(); }
  @Override protected void onSaveInstanceState(Bundle e) { super.onSaveInstanceState(e); page.saveState(e); }
  @Override protected void onPause() { page.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); page.onResume(); }
  @Override protected void onDestroy() { cadre.removeAllViews(); page.destroy(); super.onDestroy(); }
  @SuppressWarnings("deprecation") @Override public void onBackPressed() { moveTaskToBack(true); }
}
