package fr.chefderaid.overlay

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.hardware.input.InputManager
import android.media.projection.MediaProjectionManager
import android.os.Build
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

/**
 * Affiche une seule fenêtre à la fois au-dessus du jeu : la bulle, le panneau de choix, la carte du village repéré ou le guide.
 * Si le joueur l'autorise, [Oeil] regarde le jeu et remplit tout seul ce que l'on demandait à la main.
 */
class OverlayService : Service(), Oeil.Sorties {
    private enum class Vue { BULLE, LISTE, DETAIL, ARMEE, DIRECT, COMBAT }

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

    private var oeil: Oeil? = null
    private var suivi = Suivi()
    private var carte: Carte? = null
    private var attaque: Attaque? = null
    private var marques: Marques? = null
    private var position = Recalage(1f, 0f, 0f) // où est passé le village depuis le repérage
    private var inconnues = 0 // cartes de la barre dont la troupe n'a pas été reconnue
    private var essais = 0 // lectures de la barre restées vides pour ce village

    private lateinit var stratege: Stratege
    private var lue = emptyList<Carton>() // armée lue dans la barre du jeu
    private var armee = emptyList<Carton>() // la même, avec les corrections du joueur
    private var plans = emptyList<Strategie>()
    private var numero = 0
    private var hauteur = 720
    private var pliee = false // carte réduite à son titre et ses boutons
    private var catalogue = false // le joueur suit une armée de la liste au lieu de la sienne
    private val plan get() = if (catalogue) null else plans.getOrNull(numero)
    private var manuelle = false // analyse demandée par le joueur, par exemple sur une carte de guerre
    private var refuse = false // carte fermée par le joueur pour ce village
    private var alerte = false
    private var daDebout: Int? = null
    private var derniereAnalyse = 0L
    private var etat: TextView? = null

    override fun onBind(i: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        wm = getSystemService(WindowManager::class.java)
        memoire = Memoire(this); moteur = Memoire.moteur(this); stratege = Stratege(moteur); village = memoire.village
        posBulle = 0 to dp(90)
        notifier()
        actif = true
        if (Settings.canDrawOverlays(this)) montrer(Vue.BULLE) else stopSelf()
    }

    override fun onStartCommand(i: Intent?, f: Int, id: Int): Int {
        when (i?.action) {
            VOIR -> voir(i)
            ARRETER -> stopSelf()
            RAFRAICHIR -> { village = memoire.village; choix = null; if (vue != Vue.BULLE) montrer(Vue.BULLE) }
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        actif = false
        main.removeCallbacksAndMessages(null)
        oeil?.fermer(); oeil = null; effacer()
        fenetre?.let { wm.removeView(it) }; fenetre = null
        tts?.shutdown()
        super.onDestroy()
    }

    // Les dimensions dépendent de l'orientation : on reconstruit la fenêtre.
    override fun onConfigurationChanged(c: Configuration) {
        super.onConfigurationChanged(c); posCarte = null; effacer(); oeil?.tourne(); montrer(vue)
    }

    private fun notifier() {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("bulle", "Bulle de conseils", NotificationManager.IMPORTANCE_LOW))
        val drapeaux = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        val ouvrir = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), drapeaux)
        val arret = PendingIntent.getService(this, 1, Intent(this, OverlayService::class.java).setAction(ARRETER), drapeaux)
        val n = Notification.Builder(this, "bulle").setSmallIcon(R.drawable.ic_notif)
            .setContentTitle("Chef de Raid est affiché").setContentText(if (oeil != null) "Il regarde le jeu en direct. Rien n'est enregistré ni envoyé." else "Touche la bulle pour voir tes armées.")
            .setContentIntent(ouvrir).addAction(Notification.Action.Builder(null, "Arrêter", arret).build()).setOngoing(true).build()
        // Android 14 exige d'annoncer la capture une fois l'accord donné, et jamais avant.
        val capture = if (accord) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION else 0
        when {
            Build.VERSION.SDK_INT >= 34 -> startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE or capture)
            Build.VERSION.SDK_INT >= 29 && accord -> startForeground(1, n, capture)
            else -> startForeground(1, n)
        }
    }

    // ---- Vision en direct

    private var accord = false

    private fun voir(i: Intent) {
        @Suppress("DEPRECATION") val donnees = i.getParcelableExtra<Intent>("donnees") ?: return
        oeil?.fermer(); oeil = null
        accord = true
        try {
            notifier()
            val p = getSystemService(MediaProjectionManager::class.java).getMediaProjection(i.getIntExtra("code", 0), donnees) ?: return ferme()
            suivi = Suivi(); oeil = Oeil(this, p, this)
        } catch (e: SecurityException) { return ferme() }
        notifier(); montrer(vue)
    }

    override fun ferme() {
        val avant = oeil != null
        oeil = null; accord = false; suivi = Suivi(); effacer()
        notifier()
        if (avant) Toast.makeText(this, "Le direct est arrêté. Touche la bulle pour le relancer.", Toast.LENGTH_LONG).show()
        montrer(if (vue == Vue.DIRECT) Vue.BULLE else vue)
    }

    override fun lu(a: Affichage) {
        if (suivi.avancer(a)) when (suivi.phase) {
            Phase.REPERAGE -> { carte = null; attaque = null; plans = emptyList(); numero = 0; catalogue = false; refuse = false; manuelle = false; essais = 0; effacer(); if (vue == Vue.COMBAT) { etape = 0; montrer(vue) }; analyser(true) }
            Phase.COMBAT -> {
                effacer(); alerte = false; daDebout = carte?.nombre(Batiment.DA); derniereAnalyse = SystemClock.elapsedRealtime()
                if ((choix != null || plan != null) && (vue == Vue.BULLE && !refuse || vue == Vue.DIRECT)) guider() else if (vue == Vue.DIRECT) montrer(Vue.BULLE)
            }
            Phase.AUCUNE -> { effacer(); oeil?.oublier(); fin = 0; if (vue == Vue.DIRECT || vue == Vue.COMBAT) montrer(Vue.BULLE) }
        }
        if (suivi.phase == Phase.COMBAT) {
            val t = SystemClock.elapsedRealtime(); val f = t + suivi.secondes * 1000L
            if (kotlin.math.abs(f - fin) > 1500) { fin = f; tic() }
            if (t - derniereAnalyse > 4000) { derniereAnalyse = t; analyser() }
            if (!alerte && suivi.secondes in 5..40 && suivi.restes.sum() > 0) { alerte = true; dire("Plus que ${suivi.secondes} secondes. Pose tout ce qui te reste.") }
        }
        afficherEtat()
    }

    private fun analyser(neuf: Boolean = false) { oeil?.analyser(suivi.phase != Phase.COMBAT, neuf) }

    override fun analyse(a: Analyse) {
        a.position?.let(::suit)
        if (suivi.phase == Phase.COMBAT) {
            a.carte?.let { daDebout = it.nombre(Batiment.DA) }; afficherEtat()
            // Repères cachés parce que le village était perdu de vue : le revoilà, ou on réessaie bientôt.
            if (a.position == null) derniereAnalyse = SystemClock.elapsedRealtime() - 2500 else if (marques == null) { marquer(); surveiller() }
            return
        }
        if (suivi.phase == Phase.AUCUNE && !manuelle) return
        val avant = armee
        a.armee?.let { recevoir(it, a.inconnues) }
        if (a.nouveau && a.carte != null) {
            carte = a.carte; hauteur = a.hauteur; numero = 0
            contexte = contexte.copy(base = contexte.base.filter { it == "compacte" || it == "etalee" }.toSet() + a.carte.base)
        }
        // La barre glisse à l'écran au début du repérage : une lecture vide est retentée.
        if (a.armee != null && armee.isEmpty() && essais++ < 4) main.postDelayed({ if (suivi.phase == Phase.REPERAGE && armee.isEmpty()) analyser() }, 1500)
        if (carte == null) {
            if (manuelle) { manuelle = false; Toast.makeText(this, "Je ne vois pas de village entier. Dézoome au maximum et réessaie.", Toast.LENGTH_LONG).show() }
            else main.postDelayed({ if (suivi.phase == Phase.REPERAGE && this.carte == null) analyser() }, 1500)
            return
        }
        if (a.position == null) return main.postDelayed({ if (suivi.phase == Phase.REPERAGE && marques == null && !refuse) analyser() }, 1500).let {}
        val change = a.nouveau || armee != avant
        if (change) planifier() else if (marques != null) return
        if (refuse || vue == Vue.LISTE || vue == Vue.DETAIL || vue == Vue.ARMEE) return
        marquer()
        if (vue == Vue.BULLE || vue == Vue.DIRECT) montrer(Vue.DIRECT) else montrer(vue)
    }

    override fun suit(position: Recalage) { this.position = position; marques?.vue = position }

    /** Dit à l'œil où est notre carte, une fois placée : elle ne bouge pas avec le village. */
    private fun surveiller() {
        val f = fenetre ?: return
        f.postOnAnimation { f.postOnAnimation {
            val (l, _) = plein(); val p = IntArray(2); f.getLocationOnScreen(p); val k = 1280f / l
            if (f === fenetre) oeil?.cache = intArrayOf((p[0] * k).toInt() - 4, (p[1] * k).toInt() - 4, ((p[0] + f.width) * k).toInt() + 4, ((p[1] + f.height) * k).toInt() + 4)
        } }
    }

    /** Garde les corrections du joueur tant que la barre montre la même armée. */
    private fun recevoir(l: List<Carton>, inconnues: Int) {
        val n = l.regrouper()
        if (n.isEmpty() || n == lue) return
        lue = n; armee = n; this.inconnues = inconnues
    }

    private fun planifier() {
        val c = carte ?: return
        plans = stratege.proposer(c, armee, memoire.hdv.coerceAtLeast(1), village); numero = numero.coerceIn(0, plans.lastIndex.coerceAtLeast(0))
        attaque = c.attaque(if (armee.isEmpty()) armeeDirecte().plan.aerien else stratege.aerien(armee))
    }

    /** Autre village ou autre écran : les repères n'ont plus de sens, on regarde à nouveau. */
    override fun perdu() {
        effacer()
        if (suivi.phase == Phase.COMBAT) { derniereAnalyse = SystemClock.elapsedRealtime(); return analyser() }
        if (suivi.phase != Phase.REPERAGE) return
        // La carte cacherait des bâtiments à la nouvelle analyse : elle se replie en attendant.
        if (vue == Vue.DIRECT) montrer(Vue.BULLE)
        analyser()
    }

    private fun armeeDirecte(): Armee {
        choix?.let { return it }
        val hdv = memoire.hdv.coerceAtLeast(1); val v = village?.takeIf { it.hdv == hdv }
        return (moteur.conseiller(hdv, v, contexte).ifEmpty { moteur.conseiller(hdv, v, contexte.copy(mode = 'b')) }).first().armee
    }

    /** Tout l'écran, barres du système comprises. */
    private fun plein(): Pair<Int, Int> = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds.let { it.width() to it.height() }
        else android.graphics.Point().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealSize(it) }.let { it.x to it.y }

    private fun marquer() {
        effacer()
        val c = carte ?: return; val a = attaque ?: return
        // Pendant le combat, seul un plan tracé pour ce village a des repères à montrer.
        if (vue == Vue.COMBAT && plan == null || suivi.phase == Phase.COMBAT && vue != Vue.COMBAT) return
        val (l, h) = plein()
        val p = LayoutParams(l, h, LayoutParams.TYPE_APPLICATION_OVERLAY,
            LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_NOT_TOUCHABLE or LayoutParams.FLAG_LAYOUT_IN_SCREEN or LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT)
        p.gravity = Gravity.TOP or Gravity.START
        // Au-delà de cette opacité, Android bloque les touches destinées au jeu.
        p.alpha = if (Build.VERSION.SDK_INT >= 31) getSystemService(InputManager::class.java).maximumObscuringOpacityForTouch - .01f else .8f
        if (Build.VERSION.SDK_INT >= 30) { p.layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS; p.fitInsetsTypes = 0 }
        else if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        marques = Marques(this, c, a, plan, if (vue == Vue.COMBAT) etape else null, position).also { wm.addView(it, p) }
        // La dernière fenêtre ajoutée est devant : la carte repasse au-dessus des repères.
        fenetre?.let { f -> val q = f.layoutParams; wm.removeViewImmediate(f); wm.addView(f, q) }
    }

    private fun effacer() { marques?.let { wm.removeView(it) }; marques = null }

    private fun guider() { etape = 0; montrer(Vue.COMBAT); marquer(); surveiller(); if (memoire.voix) parler() }

    /** Ligne d'état du guide : ce que l'œil voit en ce moment. */
    private fun afficherEtat() {
        val v = etat ?: return
        val s = when {
            oeil == null -> ""
            suivi.phase == Phase.COMBAT -> buildList {
                add("${suivi.pourcent} % de dégâts")
                daDebout?.let { add(if (it == 0) "aucune déf. aérienne visible" else "$it déf. aérienne${if (it > 1) "s visibles" else " visible"}") }
                if (suivi.secondes <= 40 && suivi.restes.sum() > 0) add("il te reste " + suivi.restes.joinToString(", ") { "x$it" })
            }.joinToString(" · ")
            plan != null -> "Plan ${numero + 1} : par ${plan!!.cote}"
            attaque != null -> "Attaque par ${attaque!!.cote.nom}"
            else -> "En attente d'un village"
        }
        if (v.text.toString() != s) v.text = s
        v.visibility = if (s.isEmpty()) View.GONE else View.VISIBLE
    }

    /** Carte affichée dès qu'un village est repéré. */
    private fun direct(p: LayoutParams): View {
        plan?.let { return strategie(it, p) }
        val at = attaque ?: return View(this); val c = carte ?: return View(this); val a = armeeDirecte()
        val titre = texte("Attaque par ${at.cote.nom}", 17f, OR, titre = true).apply { minHeight = dp(40); gravity = Gravity.CENTER_VERTICAL }
        deplacable(titre, p, { x, y -> posCarte = x to y }, null)
        return colonne(titre, texte(at.raison, 14f, TEXTE_JEU),
            texte("Vu : ${c.resume}.", 13f, DISCRET).plein(3),
            texte("Je n'ai pas reconnu ton armée dans la barre du jeu.", 13f, DISCRET).plein(3),
            texte((if (choix != null) "Armée choisie : " else "Armée conseillée : ") + a.plan.nom, 13f, DISCRET).plein(3),
            ligne(
                bouton("Guide", true) { choix = a; catalogue = true; effacer(); guider() }.marges(poids = 1f),
                bouton("Mon armée") { montrer(Vue.ARMEE) }.marges(g = 6),
                bouton("✕") { refuse = true; effacer(); montrer(Vue.BULLE) }.apply { contentDescription = "Fermer" }.marges(g = 6),
            ).plein(8),
        ).apply { background = forme(FOND and 0x00FFFFFF or (0xE6 shl 24), 14); setPadding(dp(12), dp(6), dp(12), dp(10)) }
    }

    /** Un des plans construits avec l'armée du joueur pour le village à l'écran. */
    private fun strategie(s: Strategie, p: LayoutParams): View {
        val titre = texte("${numero + 1}/${plans.size}  ${s.nom}  ${if (pliee) "▾" else "▴"}", 16f, OR, titre = true).apply {
            minHeight = dp(40); gravity = Gravity.CENTER_VERTICAL; accessibilityDelegate = CommeBouton; contentDescription = "${s.nom}. ${if (pliee) "Déplier" else "Replier"} la carte"
        }
        deplacable(titre, p, { x, y -> posCarte = x to y }) { pliee = !pliee; montrer(Vue.DIRECT); surveiller() }
        val textes = colonne(texte("Attaque par ${s.cote}. ${s.raison}", 13f, TEXTE_JEU),
            texte("Ton armée : " + armee.joinToString(", ") { decrire(it) } + ".", 13f, DISCRET).apply { maxLines = 3; ellipsize = android.text.TextUtils.TruncateAt.END }.plein(3))
        manque()?.let { textes.addView(texte(it, 13f, ROUGE).plein(3)) }
        textes.visibility = if (pliee) View.GONE else View.VISIBLE
        return colonne(titre, textes,
            ligne(
                bouton("Guide", true) { guider() }.marges(poids = 1f),
                bouton("Autre") { numero = (numero + 1) % plans.size; marquer(); montrer(Vue.DIRECT); surveiller() }.apply { contentDescription = "Voir un autre plan"; visibility = if (plans.size > 1) View.VISIBLE else View.GONE }.marges(g = 6),
                bouton("Armée") { montrer(Vue.ARMEE) }.apply { contentDescription = "Corriger mon armée" }.marges(g = 6),
                bouton("✕") { refuse = true; effacer(); montrer(Vue.BULLE) }.apply { contentDescription = "Fermer" }.marges(g = 6),
            ).plein(8),
        ).apply { background = forme(FOND and 0x00FFFFFF or (0xE6 shl 24), 14); setPadding(dp(12), dp(6), dp(12), dp(10)) }
    }

    /** Prévient quand la barre montre des cartes que l'appli ne sait pas nommer. */
    private fun manque() = when (inconnues) {
        0 -> null
        1 -> "Une carte de ta barre n'est pas reconnue. Ajoute-la avec « Armée »."
        else -> "$inconnues cartes de ta barre ne sont pas reconnues. Ajoute-les avec « Armée »."
    }

    private fun decrire(c: Carton) = if (c.id >= Barre.HEROS || c.id in Barre.SIEGES) moteur.nom(c.id) else "${c.n ?: "?"} ${moteur.nom(c.id)}"

    // ---- Fenêtres

    private fun ecran(): Pair<Int, Int> = resources.displayMetrics.let { it.widthPixels to it.heightPixels }

    private fun montrer(v: Vue) {
        fenetre?.let { f -> (f.findViewWithTag<ScrollView>("defile"))?.let { if (vue == Vue.LISTE || vue == Vue.ARMEE) defilement = it.scrollY }; wm.removeView(f) }
        fenetre = null; chrono = null; etat = null
        // On ne lit pas le jeu à travers un panneau, et les repères gêneraient la lecture du panneau.
        val panneau = v == Vue.LISTE || v == Vue.DETAIL || v == Vue.ARMEE
        if (v == Vue.ARMEE && vue != Vue.ARMEE) defilement = 0
        oeil?.pause = panneau; if (panneau) effacer()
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
            Vue.ARMEE -> panneau(::monArmee)
            Vue.DIRECT -> direct(p)
            Vue.COMBAT -> combat(p)
        }
        when (v) {
            Vue.BULLE -> { p.x = posBulle.first.coerceIn(0, l - dp(56)); p.y = sousChrono(p.x, posBulle.second.coerceIn(0, h - dp(56)), dp(56), l, h) }
            Vue.COMBAT, Vue.DIRECT -> {
                p.width = dp(300).coerceAtMost(l)
                val (x, y) = posCarte ?: ((if (attaqueAGauche()) l - p.width else 0) to dp(8)); p.x = x; p.y = sousChrono(x, y, p.width, l, h)
            }
            else -> { // panneau latéral en paysage, feuille en bas en portrait
                if (l > h) { p.width = dp(380).coerceAtMost(l * 6 / 10); p.height = h; p.gravity = Gravity.TOP or Gravity.END }
                else { p.width = l; p.height = h * 7 / 10; p.gravity = Gravity.BOTTOM or Gravity.START }
            }
        }
        wm.addView(contenu, p); fenetre = contenu
        if (!panneau) surveiller()
    }

    /** La carte se place du côté opposé, pour laisser voir où poser les troupes. */
    private fun attaqueAGauche(): Boolean {
        val f = plan?.etapes?.flatMap { it.dessins }?.firstNotNullOfOrNull { it as? Front } ?: return false
        return f.points[f.points.size / 2].first < 600
    }

    /** L'œil lit le chrono en haut au centre : nos fenêtres ne se posent jamais dessus. */
    private fun sousChrono(x: Int, y: Int, largeur: Int, l: Int, h: Int) =
        if (oeil != null && l > h && x < l * .64f && x + largeur > l * .36f) y.coerceAtLeast((h * .15f).toInt()) else y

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
                        p.y = sousChrono(p.x, (py + (e.rawY - y0).toInt()).coerceIn(0, (h - f.height).coerceAtLeast(0)), f.width, l, h)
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
        deplacable(this, p, { x, y -> posBulle = x to y }) { refuse = false; if (fin > 0 && (choix != null || plan != null)) { montrer(Vue.COMBAT); marquer() } else montrer(if (suivi.phase == Phase.REPERAGE && attaque != null) { marquer(); Vue.DIRECT } else if (choix != null) Vue.DETAIL else Vue.LISTE) }
    }

    private fun panneau(remplir: (LinearLayout, LinearLayout) -> Unit): View {
        val entete = ligne().apply { setPadding(dp(14), dp(8), dp(8), dp(8)) }
        val corps = colonne().apply { setPadding(dp(14), 0, dp(14), dp(20)) }
        remplir(entete, corps)
        val s = ScrollView(this).apply { tag = "defile"; addView(corps) }
        if ((vue == Vue.LISTE || vue == Vue.ARMEE) && defilement > 0) s.post { s.scrollTo(0, defilement) }
        return colonne(entete, s).apply {
            setBackgroundColor(FOND)
            s.layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
        }
    }

    private fun relire() { carte = null; attaque = null; plans = emptyList(); numero = 0; catalogue = false; refuse = false; manuelle = suivi.phase == Phase.AUCUNE; essais = 0; effacer(); montrer(Vue.BULLE); analyser(true) }

    // ---- Mon armée : ce qui a été lu, que le joueur peut corriger

    private fun monArmee(entete: LinearLayout, corps: LinearLayout) {
        entete.addView(texte("Mon armée", 20f, OR, titre = true).marges(poids = 1f))
        entete.addView(bouton("Terminé") {
            catalogue = false; inconnues = 0; planifier()
            if (carte != null && suivi.phase != Phase.COMBAT) { marquer(); montrer(Vue.DIRECT); surveiller() } else montrer(Vue.BULLE)
        })
        corps.addView(texte(if (armee.isEmpty()) "Rien de reconnu dans la barre du jeu. Ajoute tes troupes ci-dessous." else "Lue dans la barre du jeu. Corrige si besoin, les plans s'adaptent. Ajoute les cartes cachées quand la barre défile.", 14f, DISCRET))
        fun changer(l: List<Carton>) { armee = l; montrer(Vue.ARMEE) }
        for (c in armee) {
            val unique = c.id >= Barre.HEROS || c.id in Barre.SIEGES; val nom = moteur.nom(c.id)
            fun mettre(n: Int) = changer(if (n < 1) armee - c else armee.map { if (it.id == c.id) it.copy(n = n) else it })
            corps.addView(ligne(
                texte(nom, 15f).marges(poids = 1f),
                bouton("−") { mettre((c.n ?: 1) - 1) }.apply { contentDescription = "Retirer $nom" },
                texte(if (unique) "1" else "${c.n ?: "?"}", 16f, OR, titre = true).apply { gravity = Gravity.CENTER; minWidth = dp(40) },
                bouton("+") { mettre((c.n ?: 0) + 1) }.apply { contentDescription = "Ajouter $nom"; visibility = if (unique) View.INVISIBLE else View.VISIBLE },
            ).plein(6))
        }
        if (oeil != null) corps.addView(bouton("Relire la barre du jeu") { lue = emptyList(); armee = emptyList(); relire() }.plein(14))
        val ids = moteur.unites.keys.filter { it < 30_000_000 && armee.none { c -> c.id == it } }
        for ((titre, l) in listOf("Troupes" to ids.filter { it < 26_000_000 && it !in Barre.SIEGES }, "Sorts" to ids.filter { it in 26_000_000 until Barre.HEROS },
            "Héros" to ids.filter { it >= Barre.HEROS }, "Engins de siège" to ids.filter { it in Barre.SIEGES })) {
            if (l.isEmpty()) continue
            corps.addView(texte("Ajouter : ${titre.lowercase()}", 16f, titre = true).plein(18))
            val f = Flux(this)
            for (id in l.sortedBy { moteur.nom(it) }) f.addView(pastille(moteur.nom(id), false) { changer(armee + Carton(id, 1)) })
            corps.addView(f.plein(6))
        }
    }

    // ---- Liste des armées

    private fun liste(entete: LinearLayout, corps: LinearLayout) {
        val hdv = memoire.hdv.coerceAtLeast(1)
        entete.addView(texte("Armées HDV $hdv", 20f, OR, titre = true).marges(poids = 1f))
        entete.addView(bouton("Réduire") { montrer(Vue.BULLE) })

        if (oeil != null) corps.addView(bouton("Analyser le village à l'écran") {
            // Le panneau se ferme d'abord, pour ne pas cacher le village.
            relire()
        }.plein())
        else corps.addView(bouton("Voir le jeu en direct") {
            startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("voir", true)); montrer(Vue.BULLE)
        }.plein())
        val modes = Flux(this)
        for ((c, n) in listOf('g' to "Guerre", 'c' to "Classé", 'b' to "Butin"))
            modes.addView(pastille(n, contexte.mode == c) { filtrer(contexte.copy(mode = c)) })
        corps.addView(modes.plein(10))

        if (contexte.mode != 'b') {
            corps.addView(texte(carte?.let { "Vu à l'écran : ${it.resume}. Corrige si besoin." } ?: "Décris le village que tu attaques", 14f, DISCRET).plein(12))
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
        corps.addView(bouton("Attaquer avec le guide", fort = true) { if (suivi.phase != Phase.COMBAT) fin = 0; catalogue = true; guider() }.plein(12))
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
        val etapes = etapes(); if (etapes.isEmpty()) return View(this)
        etape = etape.coerceIn(0, etapes.lastIndex)
        val (t, x) = etapes[etape]
        val temps = texte("", 16f, OR, titre = true).apply {
            gravity = Gravity.CENTER; minHeight = dp(44); minWidth = dp(72); accessibilityDelegate = CommeBouton
            touche(SURFACE_HAUTE) { fin = if (fin > 0) 0 else SystemClock.elapsedRealtime() + DUREE; tic() }
        }
        chrono = temps
        val poignee = texte("${etape + 1}/${etapes.size}  $t", 17f, TEXTE_JEU, titre = true).apply { minHeight = dp(44); gravity = Gravity.CENTER_VERTICAL }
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
        // Ces textes évitent le blanc pur, que la lecture du jeu recherche.
        val e = texte("", 13f, OR, titre = true); etat = e; afficherEtat()
        main.post { tic() }
        return colonne(ligne(poignee.marges(poids = 1f), temps), e, texte(x, 14f, TEXTE_JEU).plein(2), barre.plein(8)).apply {
            background = forme(FOND and 0x00FFFFFF or (0xE6 shl 24), 14); setPadding(dp(12), dp(6), dp(12), dp(10))
        }
    }

    /** Étapes du plan tracé sur ce village, sinon celles de l'armée choisie dans la liste. */
    private fun etapes(): List<Pair<String, String>> = plan?.etapes?.map { it.titre to it.texte }
        ?: choix?.let { a -> moteur.etapes(a, village?.takeIf { it.hdv == a.hdv }) }.orEmpty()

    private fun aller(d: Int) { etape += d; val la = marques != null; montrer(Vue.COMBAT); if (la) { marquer(); surveiller() }; if (memoire.voix) parler() }

    private fun terminer() {
        fin = 0; effacer()
        if (plan == null) return montrer(if (choix != null) Vue.DETAIL else Vue.BULLE)
        if (suivi.phase == Phase.REPERAGE) { montrer(Vue.DIRECT); marquer(); surveiller() } else montrer(Vue.BULLE)
    }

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
        etapes().getOrNull(etape)?.let { (t, x) -> dire("$t. $x") }
    }

    private fun dire(s: String) {
        if (!memoire.voix) return
        val dire = { tts?.speak(s, TextToSpeech.QUEUE_FLUSH, null, "etape"); Unit }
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
        const val VOIR = "voir"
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
