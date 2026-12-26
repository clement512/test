package fr.chefderaid.overlay

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.view.WindowInsets
import android.widget.ScrollView
import android.widget.Toast

/** Écran de préparation : autorisation, HDV, import du village, lancement de la bulle. */
class MainActivity : Activity() {
    private lateinit var memoire: Memoire
    private lateinit var racine: ScrollView

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        memoire = Memoire(this)
        racine = ScrollView(this).apply { isFillViewport = true; clipToPadding = false }
        racine.setOnApplyWindowInsetsListener { v, i ->
            if (Build.VERSION.SDK_INT >= 30) {
                val s = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                v.setPadding(s.left, s.top, s.right, s.bottom)
            } else @Suppress("DEPRECATION") v.setPadding(i.systemWindowInsetLeft, i.systemWindowInsetTop, i.systemWindowInsetRight, i.systemWindowInsetBottom)
            i
        }
        setContentView(racine)
    }

    override fun onResume() {
        super.onResume(); afficher()
        // Demande venue de la bulle : relancer le direct.
        if (intent?.getBooleanExtra("voir", false) == true) { intent = Intent(this, MainActivity::class.java); demanderVision() }
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); intent = i }

    @Suppress("DEPRECATION") // l'équivalent récent demande une bibliothèque de plus
    private fun demanderVision() = startActivityForResult(getSystemService(MediaProjectionManager::class.java).createScreenCaptureIntent(), 2)

    @Deprecated("Voir demanderVision")
    override fun onActivityResult(code: Int, r: Int, d: Intent?) {
        if (code != 2) return
        val i = Intent(this, OverlayService::class.java)
        if (r == RESULT_OK && d != null) i.setAction(OverlayService.VOIR).putExtra("code", r).putExtra("donnees", d)
        else Toast.makeText(this, "Sans ton accord, la bulle marche mais ne voit pas le jeu.", Toast.LENGTH_LONG).show()
        demarrer(i)
    }

    private fun afficher() {
        val autorise = Settings.canDrawOverlays(this)
        val village = memoire.village
        val hdv = memoire.hdv
        val col = colonne().apply { setPadding(dp(20), dp(20), dp(20), dp(28)) }
        fun carte(vararg v: View) = colonne(*v).apply { background = forme(SURFACE, 14); setPadding(dp(16), dp(14), dp(16), dp(16)) }.plein(14)

        col.addView(texte("Chef de Raid", 30f, OR, titre = true))
        col.addView(texte("Tes conseils d'attaque, par-dessus Clash of Clans.", 15f, DISCRET))

        // 1. Village
        val flux = Flux(this)
        for (h in 1..19) flux.addView(pastille("$h", h == hdv) {
            if (village != null && village.hdv != h) memoire.oublier()
            memoire.hdv = h; rafraichir(); afficher()
        }.apply { minWidth = dp(40); contentDescription = "HDV $h" })
        col.addView(carte(
            texte("Ton hôtel de ville", 18f, titre = true),
            flux.plein(10),
        ))
        col.addView(if (village != null) carte(
            texte("Village importé", 18f, VERT, titre = true),
            texte("HDV ${village.hdv}. Les armées sont classées selon tes vrais niveaux. Réimporte après tes améliorations.", 14f, DISCRET).plein(4),
            bouton("Réimporter depuis le presse-papiers") { importer() }.plein(12),
        ) else carte(
            texte("Importer tes vrais niveaux", 18f, titre = true),
            texte("1. Dans le jeu : Paramètres, puis Plus de paramètres.\n2. Tout en bas, exporte les données du village (JSON) et copie-les.\n3. Reviens ici et appuie sur le bouton.", 14f, DISCRET).plein(4),
            bouton("Importer depuis le presse-papiers") { importer() }.plein(12),
        ))

        val choixVision = Flux(this)
        for ((v, n) in listOf(true to "Oui", false to "Non")) choixVision.addView(pastille(n, memoire.vision == v) { memoire.vision = v; afficher() })
        col.addView(carte(
            texte("Voir le jeu en direct", 18f, titre = true),
            texte("L'appli regarde l'écran pendant tes attaques : elle repère l'HDV et les défenses, montre par où attaquer et suit le chrono et les dégâts. Au lancement, Android te demande ton accord : choisis Clash of Clans, ou tout l'écran.", 14f, DISCRET).plein(4),
            choixVision.plein(10),
            texte("Les images restent sur le téléphone et ne sont pas enregistrées. L'appli ne touche pas au jeu, mais Supercell ne l'a pas approuvée : un risque pour ton compte ne peut pas être exclu.", 13f, DISCRET).plein(10),
        ))

        // 2. Lancement
        if (!autorise) col.addView(carte(
            texte("Autoriser l'affichage par-dessus le jeu", 18f, titre = true),
            texte("Active « Chef de Raid » dans l'écran qui s'ouvre. Si l'option est grisée : Infos de l'appli, menu ⋮, « Autoriser les paramètres restreints ».", 14f, DISCRET).plein(4),
            bouton("Ouvrir l'autorisation", fort = true) {
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            }.plein(12),
        )) else {
            col.addView(bouton(if (hdv == 0) "Choisis ton HDV pour commencer" else "Lancer la bulle et ouvrir le jeu", fort = hdv != 0) { if (hdv != 0) lancer() }.plein(18))
            if (OverlayService.actif) col.addView(bouton("Arrêter la bulle") {
                stopService(Intent(this, OverlayService::class.java)); racine.postDelayed({ afficher() }, 300)
            }.plein(8))
        }

        col.addView(texte("L'appli ne joue pas à ta place et n'a pas accès à internet. Compositions de décembre 2026.\n\nCe contenu n'est ni affilié, ni approuvé, ni sponsorisé par Supercell, qui n'en est pas responsable.", 12f, DISCRET).plein(20))
        racine.removeAllViews(); racine.addView(col)
    }

    private fun importer() {
        val v = memoire.importer()
        Toast.makeText(this, if (v != null) "Village HDV ${v.hdv} importé" else "Aucun export de village dans le presse-papiers. Copie-le d'abord depuis le jeu.", Toast.LENGTH_LONG).show()
        if (v != null) { rafraichir(); afficher() }
    }

    private fun rafraichir() {
        if (OverlayService.actif) startService(Intent(this, OverlayService::class.java).setAction(OverlayService.RAFRAICHIR))
    }

    private fun lancer() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED && !demande) {
            demande = true
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            return
        }
        if (memoire.vision) demanderVision() else demarrer(Intent(this, OverlayService::class.java))
    }

    private fun demarrer(i: Intent) {
        startForegroundService(i)
        if (!Memoire.ouvrirJeu(this)) Toast.makeText(this, "Clash of Clans n'est pas installé. La bulle reste affichée.", Toast.LENGTH_LONG).show()
    }

    private var demande = false

    // La bulle démarre même si les notifications sont refusées.
    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) { if (code == 1) lancer() }
}
