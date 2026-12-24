package fr.chineur;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** Affiche les écrans embarqués dans l'APK et leur donne accès à la caméra. Aucune page externe n'est chargée. */
public class Principale extends Activity {
    // « .invalid » n'existe jamais sur internet : tout est servi depuis l'APK, en https pour que la caméra soit permise.
    private static final String HOTE = "chineur.invalid";
    private static final String ACCUEIL = "https://" + HOTE + "/index.html";
    private static final int CAMERA = 1;
    private static final int FICHIERS = 2;

    private WebView vue;
    private PermissionRequest demandeCamera;
    private ValueCallback<Uri[]> choixFichiers;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        vue = new WebView(this);
        vue.setBackgroundColor(getColor(R.color.email_fonce));
        WebSettings r = vue.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setMediaPlaybackRequiresUserGesture(false);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        r.setTextZoom(100);
        vue.addJavascriptInterface(new Pont(), "ChineurAndroid");
        vue.setWebViewClient(new Pages());
        vue.setWebChromeClient(new Autorisations());
        setContentView(vue);
        if (etat == null || vue.restoreState(etat) == null) vue.loadUrl(ACCUEIL);
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        vue.saveState(etat);
    }

    @Override
    protected void onDestroy() {
        vue.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (vue.canGoBack()) vue.goBack(); else super.onBackPressed();
    }

    private class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOTE.equals(u.getHost())) return null;
            Map<String, String> entetes = new HashMap<>();
            entetes.put("Cache-Control", "no-store");
            entetes.put("Content-Security-Policy", getString(R.string.csp));
            try {
                String chemin = u.getPath();
                return new WebResourceResponse(type(chemin), null, 200, "OK", entetes, getAssets().open("public" + chemin));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Introuvable", entetes, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOTE.equals(u.getHost())) return false;
            // Les sources de prix s'ouvrent dans le navigateur, jamais ici.
            if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException ignore) {
                    // Pas de navigateur installé.
                }
            }
            return true;
        }
    }

    private static String type(String chemin) {
        switch (chemin.substring(chemin.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            case "webmanifest": return "application/manifest+json";
            default: return "application/octet-stream";
        }
    }

    private class Autorisations extends WebChromeClient {
        @Override
        public void onPermissionRequest(PermissionRequest d) {
            boolean camera = HOTE.equals(d.getOrigin().getHost())
                    && d.getResources().length == 1
                    && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(d.getResources()[0]);
            if (!camera) {
                d.deny();
            } else if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                d.grant(d.getResources());
            } else {
                if (demandeCamera != null) demandeCamera.deny();
                demandeCamera = d;
                requestPermissions(new String[] {Manifest.permission.CAMERA}, CAMERA);
            }
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest d) {
            if (d == demandeCamera) demandeCamera = null;
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retour, FileChooserParams p) {
            if (choixFichiers != null) choixFichiers.onReceiveValue(null);
            choixFichiers = retour;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE)
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            try {
                startActivityForResult(i, FICHIERS);
                return true;
            } catch (ActivityNotFoundException e) {
                choixFichiers = null;
                return false;
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] resultats) {
        if (code != CAMERA || demandeCamera == null) return;
        PermissionRequest d = demandeCamera;
        demandeCamera = null;
        if (resultats.length > 0 && resultats[0] == PackageManager.PERMISSION_GRANTED) d.grant(d.getResources()); else d.deny();
    }

    @Override
    protected void onActivityResult(int code, int resultat, Intent donnees) {
        if (code != FICHIERS || choixFichiers == null) return;
        Uri[] choisis = null;
        if (resultat == RESULT_OK && donnees != null) {
            ClipData c = donnees.getClipData();
            if (c != null) {
                choisis = new Uri[c.getItemCount()];
                for (int i = 0; i < choisis.length; i++) choisis[i] = c.getItemAt(i).getUri();
            } else if (donnees.getData() != null) {
                choisis = new Uri[] {donnees.getData()};
            }
        }
        choixFichiers.onReceiveValue(choisis);
        choixFichiers = null;
    }

    /** Appelé depuis app.js. */
    private class Pont {
        @JavascriptInterface
        public void copier(String texte) {
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Annonce", texte));
        }

        @JavascriptInterface
        public boolean enregistrerPhoto(String base64, String nom) {
            ContentResolver r = getContentResolver();
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, nom);
            v.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Chineur");
            Uri u = r.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) return false;
            try (OutputStream s = r.openOutputStream(u)) {
                s.write(Base64.decode(base64, Base64.DEFAULT));
                return true;
            } catch (IOException | IllegalArgumentException e) {
                r.delete(u, null, null);
                return false;
            }
        }
    }
}
