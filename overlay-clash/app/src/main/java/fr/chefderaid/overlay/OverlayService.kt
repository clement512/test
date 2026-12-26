package fr.chefderaid.overlay

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.util.Locale
import kotlin.math.hypot

/** Affiche une seule fenêtre à la fois au-dessus du jeu : la bulle, le panneau de choix ou la carte de combat. */
class OverlayService : Service() {
    private enum class Vue { BULLE, LISTE, DETAIL, COMBAT }

    private lateinit var wm: WindowManager
    private lateinit var memoire: Memoire
    private lateinit var moteur: Moteur
    private val main = Handler(Looper.getMainLooper())
    private var fenetre: View? = null
    private var vue = Vue.BULLE

    private var contexte = Contexte()
    private var choix: Armee? = null
    private var village: Village? = null
    private var defilement = 0
    private var posBulle = 0 to 0
    private var posCarte: Pair<Int, Int>? = null

    private var etape = 0
    private var fin = 0L // heure de fin du combat, 0 si le chrono est arrêté
    private var chrono: TextView? = null
    private var tts: TextToSpeech? = null
    private var ttsPret = false

    override fun onBind(i: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        wm = getSystemService(WindowManager::class.java)
        memoire = Memoire(this); moteur = Memoire.moteur(this); village = memoire.village
        posBulle = 0 to dp(90)
        notifier()
        actif = true
        if (Settings.canDrawOverlays(this)) montrer(Vue.BULLE) else stopSelf()
    }

    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        when (i?.action) {
            ARRETER -> stopSelf()
            RAFRAICHIR -> { village = memoire.village; choix = null; if (vue != Vue.BULLE) montrer(Vue.BULLE) }
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        actif = false
        main.removeCallbacksAndMessages(null)
        fenetre?.let { wm.removeView(it) }; fenetre = null
        tts?.shutdown()
        super.onDestroy()
    }

    // Les dimensions dépendent de l'orientation : on reconstruit la fenêtre.
    override fun onConfigurationChanged(c: Configuration) {
        super.onConfigurationChanged(c); posCarte = null; montrer(vue)
    }

    private fun notifier() {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("bulle", "Bulle de conseils", NotificationManager.IMPORTANCE_LOW))
        val drapeaux = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        val ouvrir = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), drapeaux)
        val arret = PendingIntent.getService(this, 1, Intent(this, OverlayService::class.java).setAction(ARRETER), drapeaux)
        startForeground(1, Notification.Builder(this, "bulle").setSmallIcon(R.drawable.ic_notif)
            .setContentTitle("Chef de Raid est affiché").setContentText("Touche la bulle pour voir tes armées.")
            .setContentIntent(ouvrir).addAction(Notification.Action.Builder(null, "Arrêter", arret).build()).setOngoing(true).build())
    }

    // ---- Fenêtres

    private fun ecran(): Pair<Int, Int> = resources.displayMetrics.let { it.widthPixels to it.heightPixels }

    private fun montrer(v: Vue) {
        fenetre?.let { f -> (f.findViewWithTag<ScrollView>("defile"))?.let { if (vue == Vue.LISTE) defilement = it.scrollY }; wm.removeView(f) }
        fenetre = null; chrono = null
        if (vue == Vue.COMBAT && v != Vue.COMBAT) tts?.stop()
        vue = v
        val (l, h) = ecran()
        val p = LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT, LayoutParams.TYPE_APPLICATION_OVERLAY,
            LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT)
        p.gravity = Gravity.TOP or Gravity.START
        val contenu = when (v) {
            Vue.BULLE -> bulle(p)
            Vue.LISTE -> panneau(::liste)
            Vue.DETAIL -> panneau(::detail)
            Vue.COMBAT -> combat(p)
        }
        when (v) {
            Vue.BULLE -> { p.x = posBulle.first.coerceIn(0, l - dp(56)); p.y = posBulle.second.coerceIn(0, h - dp(56)) }
            Vue.COMBAT -> {
                p.width = dp(300).coerceAtMost(l)
                val (x, y) = posCarte ?: (0 to dp(8)); p.x = x; p.y = y
            }
            else -> { // panneau latéral en paysage, feuille en bas en portrait
                if (l > h) { p.width = dp(380).coerceAtMost(l * 6 / 10); p.height = h; p.gravity = Gravity.TOP or Gravity.END }
                else { p.width = l; p.height = h * 7 / 10; p.gravity = Gravity.BOTTOM or Gravity.START }
            }
        }
        wm.addView(contenu, p); fenetre = contenu
    }

    /** Permet de déplacer la fenêtre depuis [poignee]. Un appui sans déplacement déclenche [appui]. */
    @SuppressLint("ClickableViewAccessibility") // performClick est appelé dans ACTION_UP
    private fun deplacable(poignee: View, p: LayoutParams, bouge: (Int, Int) -> Unit, appui: (() -> Unit)?) {
        var x0 = 0f; var y0 = 0f; var px = 0; var py = 0; var glisse = false
        val seuil = ViewConfiguration.get(this).scaledTouchSlop
        if (appui != null) poignee.setOnClickListener { appui() }
        poignee.setOnTouchListener { v, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> { x0 = e.rawX; y0 = e.rawY; px = p.x; py = p.y; glisse = false }
                MotionEvent.ACTION_MOVE -> {
                    if (hypot(e.rawX - x0, e.rawY - y0) > seuil) glisse = true
                    val f = fenetre
                    if (glisse && f != null) {
                        val (l, h) = ecran()
                        p.x = (px + (e.rawX - x0).toInt()).coerceIn(0, (l - f.width).coerceAtLeast(0))
                        p.y = (py + (e.rawY - y0).toInt()).coerceIn(0, (h - f.height).coerceAtLeast(0))
                        wm.updateViewLayout(f, p); bouge(p.x, p.y)
                    }
                }
                MotionEvent.ACTION_UP -> if (!glisse && appui != null) v.performClick()
            }
            true
        }
    }

    private fun bulle(p: LayoutParams): View = ImageView(this).apply {
        setImageResource(R.drawable.ic_notif); setColorFilter(FOND)
        background = forme(OR, 28); setPadding(dp(14), dp(14), dp(14), dp(14)); elevation = dp(6).toFloat()
        contentDescription = "Ouvrir les conseils d'attaque"
        minimumWidth = dp(56); minimumHeight = dp(56)
        deplacable(this, p, { x, y -> posBulle = x to y }) { montrer(if (fin > 0) Vue.COMBAT else if (choix != null) Vue.DETAIL else Vue.LISTE) }
    }

    private fun panneau(remplir: (LinearLayout, LinearLayout) -> Unit): View {
        val entete = ligne().apply { setPadding(dp(14), dp(8), dp(8), dp(8)) }
        val corps = colonne().apply { setPadding(dp(14), 0, dp(14), dp(20)) }
        remplir(entete, corps)
        val s = ScrollView(this).apply { tag = "defile"; addView(corps) }
        if (vue == Vue.LISTE && defilement > 0) s.post { s.scrollTo(0, defilement) }
        return colonne(entete, s).apply {
            setBackgroundColor(FOND)
            s.layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
        }
    }

    // ---- Liste des armées

    private fun liste(entete: LinearLayout, corps: LinearLayout) {
        val hdv = memoire.hdv.coerceAtLeast(1)
        entete.addView(texte("Armées HDV $hdv", 20f, OR, titre = true).marges(poids = 1f))
        entete.addView(bouton("Réduire") { montrer(Vue.BULLE) })

        val modes = Flux(this)
        for ((c, n) in listOf('g' to "Guerre", 'c' to "Classé", 'b' to "Butin"))
            modes.addView(pastille(n, contexte.mode == c) { filtrer(contexte.copy(mode = c)) })
        corps.addView(modes.plein())

        if (contexte.mode != 'b') {
            corps.addView(texte("Décris le village que tu attaques", 14f, DISCRET).plein(12))
            val q = Flux(this)
            for ((a, b) in QUESTIONS) for ((cle, nom) in listOf(a, b)) q.addView(pastille(nom, cle in contexte.base) {
                val autre = if (cle == a.first) b.first else a.first
                filtrer(contexte.copy(base = if (cle in contexte.base) contexte.base - cle else contexte.base - autre + cle))
            })
            corps.addView(q.plein(6))
        }

        val v = village?.takeIf { it.hdv == hdv }
        val conseils = moteur.conseiller(hdv, v, contexte)
        if (conseils.isEmpty()) corps.addView(texte("Pas encore d'armée pour ce mode à l'HDV $hdv. Essaie « Butin ».", 14f, DISCRET).plein(16))
        conseils.forEachIndexed { i, c -> corps.addView(carteArmee(c, i == 0)) }

        if (v == null) {
            corps.addView(texte("Classement pour un village au maximum de l'HDV $hdv. Importe tes niveaux pour un classement à ta mesure.", 13f, DISCRET).plein(14))
            corps.addView(bouton("Importer mes niveaux") { ouvrirAppli() }.plein(8))
        } else {
            val a = moteur.ameliorations(conseils, v)
            corps.addView(texte("À améliorer en premier", 18f, titre = true).plein(20))
            if (a.isEmpty()) corps.addView(texte("Tout est au maximum pour tes meilleures armées.", 14f, VERT).plein(4))
            for ((id, n, max) in a) corps.addView(ligne(
                texte(moteur.nom(id)).marges(poids = 1f), texte(if (n == 0) "à débloquer" else "niv. $n sur $max", 14f, OR),
            ).plein(6))
        }
    }

    private fun filtrer(c: Contexte) { contexte = c; montrer(Vue.LISTE) }

    private fun carteArmee(c: Conseil, premiere: Boolean): View {
        val a = c.armee
        val infos = ligne(
            texte(if (a.plan.aerien) "Air" else "Sol", 13f, if (a.plan.aerien) CIEL else TERRE, titre = true),
            texte(DIFFICULTES[a.plan.difficulte - 1], 13f, DISCRET).marges(g = 10),
        )
        val col = colonne(texte(a.plan.nom, 17f, titre = true), infos.plein(2))
        when {
            c.manques.isNotEmpty() -> col.addView(texte("Il te manque : ${c.manques.joinToString()}", 13f, ROUGE).plein(4))
            premiere -> col.addView(texte(a.plan.quand, 13f, DISCRET).plein(4))
            c.niveauTroupes != null && c.niveauTroupes < 75 -> col.addView(texte("Troupes en retard pour ton HDV", 13f, ROUGE).plein(4))
        }
        val score = texte("${c.score}", 24f, if (c.score >= 75) VERT else if (c.score >= 55) OR else ROUGE, titre = true)
        score.contentDescription = "Score ${c.score} sur 100"
        return ligne(col.marges(poids = 1f), score.marges(g = 10)).apply {
            setPadding(dp(14), dp(12), dp(14), dp(12))
            touche(if (premiere) SURFACE_HAUTE else SURFACE, 12) { choix = a; montrer(Vue.DETAIL) }
        }.plein(10)
    }

    // ---- Détail d'une armée

    private fun detail(entete: LinearLayout, corps: LinearLayout) {
        val a = choix ?: return
        val v = village?.takeIf { it.hdv == a.hdv }
        val c = moteur.noter(a, v, contexte)
        entete.addView(bouton("Retour") { choix = null; montrer(Vue.LISTE) })
        entete.addView(texte("").marges(poids = 1f)) // une View nue prendrait toute la hauteur
        entete.addView(bouton("Réduire") { montrer(Vue.BULLE) })

        corps.addView(texte(a.plan.nom, 22f, OR, titre = true))
        corps.addView(texte(a.plan.quand, 14f, DISCRET).plein(2))
        if (c.manques.isNotEmpty()) corps.addView(texte("Il te manque : ${c.manques.joinToString()}", 14f, ROUGE).plein(6))
        corps.addView(bouton("Attaquer avec le guide", fort = true) { etape = 0; fin = 0; montrer(Vue.COMBAT); if (memoire.voix) parler() }.plein(12))
        corps.addView(bouton("Copier l'armée dans le jeu") { copier(a, true) }.plein(8))

        fun titre(t: String) = corps.addView(texte(t, 16f, titre = true).plein(18))
        fun unite(n: Int, id: Int) {
            val niveau = moteur.niveau(id, v); val max = moteur.max(moteur.reference(id), a.hdv)
            val l = ligne(texte("$n", 15f, OR, titre = true).apply { minWidth = dp(30) }, texte(moteur.nom(id), 15f).marges(poids = 1f))
            if (niveau != null && moteur.unites[id]?.escouade?.isEmpty() == true)
                l.addView(texte(if (niveau == 0) "non débloqué" else "niv. $niveau/$max", 13f, if (niveau == 0) ROUGE else if (niveau >= max) VERT else DISCRET))
            corps.addView(l.plein(5))
        }
        titre("Troupes"); a.troupes.forEach { (n, id) -> unite(n, id) }
        if (a.sorts.isNotEmpty()) { titre("Sorts"); a.sorts.forEach { (n, id) -> unite(n, id) } }
        if (a.heros.isNotEmpty()) {
            titre("Héros")
            for (h in a.heros) {
                val n = moteur.niveau(h.id, v)
                corps.addView(ligne(texte(moteur.nom(h.id), 15f).marges(poids = 1f),
                    texte(if (n == null) "" else if (n == 0) "non débloqué" else "niv. $n/${moteur.max(h.id, a.hdv)}", 13f, if (n == 0) ROUGE else DISCRET)).plein(8))
                val pris = HashSet<Int>()
                val eq = h.equipements.map { e ->
                    val r = if (v != null && e in c.equipementsManquants) moteur.remplacement(h, v, pris) else null
                    if (r != null) { pris += r; "${moteur.nom(r)} (à la place de ${moteur.nom(e)})" } else moteur.nom(e)
                } + listOfNotNull(h.familier.takeIf { it != 0 }?.let { "familier : ${moteur.nom(it)}" })
                if (eq.isNotEmpty()) corps.addView(texte(eq.joinToString(", "), 13f, DISCRET).plein(1))
            }
        }
        if (a.siege != 0 || a.chateau.isNotEmpty() || a.conseilChateau.isNotEmpty()) {
            titre("Château de clan et siège")
            if (a.siege != 0) corps.addView(texte(moteur.nom(a.siege) + if (a.siegeDonne) " (à demander à ton clan)" else "", 15f).plein(5))
            (a.chateau + a.sortsChateau).forEach { (n, id) -> corps.addView(ligne(texte("$n", 15f, OR, titre = true).apply { minWidth = dp(30) }, texte(moteur.nom(id), 15f)).plein(5)) }
            if (a.conseilChateau.isNotEmpty()) corps.addView(texte(a.conseilChateau, 15f).plein(5))
        }
        titre("Déroulé")
        moteur.etapes(a, v).forEachIndexed { i, (t, x) ->
            corps.addView(texte("${i + 1}. $t", 15f, OR, titre = true).plein(8)); corps.addView(texte(x, 14f).plein(1))
        }
        titre("À éviter"); corps.addView(texte(a.plan.eviter, 14f).plein(4))
        if (a.adaptee) corps.addView(texte("Composition adaptée à la taille de ton armée à partir d'une stratégie connue. Teste-la en défi amical avant une guerre.", 13f, DISCRET).plein(16))
        corps.addView(texte("Le jeu refuse la copie ? Copier seulement les troupes et sorts", 13f, CIEL).apply {
            minHeight = dp(48); gravity = Gravity.CENTER_VERTICAL; accessibilityDelegate = CommeBouton; touche(FOND) { copier(a, false) }
        }.plein(10))
    }

    private fun copier(a: Armee, complet: Boolean) {
        if (Memoire.ouvrirLien(this, moteur.lien(a, complet))) montrer(Vue.BULLE)
        else Toast.makeText(this, "Clash of Clans n'est pas installé sur ce téléphone.", Toast.LENGTH_LONG).show()
    }

    private fun ouvrirAppli() {
        startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); montrer(Vue.BULLE)
    }

    // ---- Carte de combat : une étape à la fois, petite et déplaçable

    private fun combat(p: LayoutParams): View {
        val a = choix ?: return View(this)
        val etapes = moteur.etapes(a, village?.takeIf { it.hdv == a.hdv })
        etape = etape.coerceIn(0, etapes.lastIndex)
        val (t, x) = etapes[etape]
        val temps = texte("", 16f, OR, titre = true).apply {
            gravity = Gravity.CENTER; minHeight = dp(44); minWidth = dp(72); accessibilityDelegate = CommeBouton
            touche(SURFACE_HAUTE) { fin = if (fin > 0) 0 else SystemClock.elapsedRealtime() + DUREE; tic() }
        }
        chrono = temps
        val poignee = texte("${etape + 1}/${etapes.size}  $t", 17f, TEXTE, titre = true).apply { minHeight = dp(44); gravity = Gravity.CENTER_VERTICAL }
        deplacable(poignee, p, { px, py -> posCarte = px to py }, null)
        fun petit(s: String, desc: String, f: Boolean = false, act: () -> Unit) = bouton(s, f, act).apply { minHeight = dp(44); contentDescription = desc }
        val barre = ligne(
            petit("‹", "Étape précédente") { aller(-1) }.apply { isEnabled = etape > 0; alpha = if (etape > 0) 1f else .4f },
            petit(if (etape == etapes.lastIndex) "Terminer" else "Suivant", "Étape suivante", true) { if (etape == etapes.lastIndex) terminer() else aller(1) }.marges(g = 6, poids = 1f),
            petit(if (memoire.voix) "Voix oui" else "Voix non", if (memoire.voix) "Couper la voix" else "Lire les étapes à voix haute") {
                memoire.voix = !memoire.voix; if (memoire.voix) parler() else tts?.stop(); montrer(Vue.COMBAT)
            }.marges(g = 6),
            petit("✕", "Quitter le guide") { terminer() }.marges(g = 6),
        )
        main.post { tic() }
        return colonne(ligne(poignee.marges(poids = 1f), temps), texte(x, 14f).plein(2), barre.plein(8)).apply {
            background = forme(FOND and 0x00FFFFFF or (0xE6 shl 24), 14); setPadding(dp(12), dp(6), dp(12), dp(10))
        }
    }

    private fun aller(d: Int) { etape += d; montrer(Vue.COMBAT); if (memoire.voix) parler() }

    private fun terminer() { fin = 0; montrer(Vue.DETAIL) }

    private fun tic() {
        main.removeCallbacks(rappel)
        val v = chrono ?: return
        if (fin == 0L) { v.text = "3:00 ▶"; v.setTextColor(OR); v.contentDescription = "Démarrer le chrono"; return }
        val r = ((fin - SystemClock.elapsedRealtime() + 999) / 1000).coerceAtLeast(0).toInt()
        v.text = String.format(Locale.FRANCE, "%d:%02d", r / 60, r % 60)
        v.setTextColor(if (r <= 30) ROUGE else OR); v.contentDescription = "Temps restant, toucher pour arrêter"
        if (r > 0) main.postDelayed(rappel, 500)
    }

    private val rappel = Runnable { tic() }

    private fun parler() {
        val a = choix ?: return
        val dire = { moteur.etapes(a, village?.takeIf { it.hdv == a.hdv }).getOrNull(etape)?.let { (t, x) -> tts?.speak("$t. $x", TextToSpeech.QUEUE_FLUSH, null, "etape") }; Unit }
        if (ttsPret) return dire()
        if (tts != null) return
        // Sans moteur vocal, Android répond pendant la construction : on attend que tts soit affecté.
        tts = TextToSpeech(this) { s -> main.post { voixPrete(s, dire) } }
    }

    private fun voixPrete(statut: Int, dire: () -> Unit) {
        if (statut == TextToSpeech.SUCCESS && (tts?.setLanguage(Locale.FRENCH) ?: -2) >= TextToSpeech.LANG_AVAILABLE) {
            ttsPret = true
            if (memoire.voix && vue == Vue.COMBAT) dire()
            return
        }
        memoire.voix = false; tts?.shutdown(); tts = null
        Toast.makeText(this, "Aucune voix française installée sur ce téléphone.", Toast.LENGTH_LONG).show()
        if (vue == Vue.COMBAT) montrer(Vue.COMBAT)
    }

    companion object {
        const val ARRETER = "arreter"
        const val RAFRAICHIR = "rafraichir"
        private const val DUREE = 180_000L
        @Volatile var actif = false
        private val DIFFICULTES = listOf("Facile", "Moyen", "Difficile")
        private val QUESTIONS = listOf(
            ("compacte" to "Compact") to ("etalee" to "Étalé"),
            ("da_bord" to "Déf. aériennes au bord") to ("da_centre" to "Déf. aériennes au centre"),
            ("hdv_bord" to "HDV au bord") to ("hdv_centre" to "HDV au centre"),
        )
    }
}
