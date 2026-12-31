package io.github.yoannjapan.hanaso;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;
import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import java.util.Map;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class) @Config(sdk = {24, 28, 34})
public class AccueilTest {
  static class Demande extends PermissionRequest {
    String avis = ""; final String hote, quoi;
    Demande(String h, String q) { hote = h; quoi = q; }
    @Override public Uri getOrigin() { return Uri.parse("https://" + hote + "/"); }
    @Override public String[] getResources() { return new String[] {quoi}; }
    @Override public void grant(String[] r) { avis = "oui " + r.length; }
    @Override public void deny() { avis = "non"; }
  }
  static WebResourceRequest lien(String u) { return new WebResourceRequest() {
    public Uri getUrl() { return Uri.parse(u); } public boolean isForMainFrame() { return true; } public boolean isRedirect() { return false; }
    public boolean hasGesture() { return true; } public String getMethod() { return "GET"; } public Map<String, String> getRequestHeaders() { return null; } }; }

  @Test public void ouvreLeSitePuisVitSaVie() {
    ActivityController<Accueil> c = Robolectric.buildActivity(Accueil.class).setup(); Accueil a = c.get();
    assertEquals(Accueil.ADRESSE, shadowOf(a.page).getLastLoadedUrl());
    assertTrue(a.page.getSettings().getUserAgentString().endsWith("HanasoAPK/1"));
    a.onConfigurationChanged(a.getResources().getConfiguration());
    c.pause().resume().saveInstanceState(new Bundle()).pause().stop().destroy();
  }
  @Test public void liens() {
    Accueil a = Robolectric.buildActivity(Accueil.class).setup().get(); var w = shadowOf(a.page).getWebViewClient();
    assertFalse(w.shouldOverrideUrlLoading(a.page, lien(Accueil.ADRESSE)));
    assertTrue(w.shouldOverrideUrlLoading(a.page, lien("https://www.instagram.com/yoannjapan")));
    Intent i = shadowOf(a).getNextStartedActivity(); assertEquals("www.instagram.com", i.getData().getHost());
    assertTrue(w.shouldOverrideUrlLoading(a.page, lien("intent://x"))); assertNull(shadowOf(a).getNextStartedActivity());
    w.onReceivedError(a.page, lien(Accueil.ADRESSE), null); assertEquals(Accueil.ATTENTE, shadowOf(a.page).getLastLoadedUrl());
  }
  @Test public void micro() {
    Accueil a = Robolectric.buildActivity(Accueil.class).setup().get(); var w = shadowOf(a.page).getWebChromeClient(); String M = PermissionRequest.RESOURCE_AUDIO_CAPTURE;
    Demande autre = new Demande("exemple.com", M), cam = new Demande(Accueil.HOTE, PermissionRequest.RESOURCE_VIDEO_CAPTURE); w.onPermissionRequest(autre); w.onPermissionRequest(cam); assertEquals("non", autre.avis); assertEquals("non", cam.avis);
    Demande d = new Demande(Accueil.HOTE, M); w.onPermissionRequest(d); assertEquals("", d.avis); a.onRequestPermissionsResult(1, new String[] {Manifest.permission.RECORD_AUDIO}, new int[] {-1}); assertEquals("non", d.avis);
    a = Robolectric.buildActivity(Accueil.class).setup().get(); w = shadowOf(a.page).getWebChromeClient();
    Demande un = new Demande(Accueil.HOTE, M), e = new Demande(Accueil.HOTE, M); w.onPermissionRequest(un); w.onPermissionRequest(e); assertEquals("non", un.avis); assertEquals("", e.avis); a.onRequestPermissionsResult(1, new String[] {Manifest.permission.RECORD_AUDIO}, new int[] {0}); assertEquals("oui 1", e.avis);
    shadowOf(RuntimeEnvironment.getApplication()).grantPermissions(Manifest.permission.RECORD_AUDIO); Demande f = new Demande(Accueil.HOTE, M); w.onPermissionRequest(f); assertEquals("oui 1", f.avis);
  }
}
