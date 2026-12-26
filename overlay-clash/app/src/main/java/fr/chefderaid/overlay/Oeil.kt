package fr.chefderaid.overlay

import android.content.Context
import android.graphics.PixelFormat
import android.graphics.Point
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.WindowManager
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Ce qu'une analyse a trouvé. [carte] est null si aucun village entier n'est visible, [position] si le village suivi n'est pas retrouvé.
 * [nouveau] : un autre village vient d'être repéré. [armee] est null si la barre n'a pas été lue, [inconnues] compte ses cartes sans nom.
 */
class Analyse(val carte: Carte?, val position: Recalage?, val nouveau: Boolean, val armee: List<Carton>?, val inconnues: Int, val hauteur: Int)

/**
 * Regarde l'écran par la capture officielle d'Android : deux lectures par seconde, et un suivi continu du village quand des repères sont affichés.
 * Les images restent en mémoire le temps d'être lues : rien n'est enregistré ni envoyé.
 */
class Oeil(private val c: Context, private val projection: MediaProjection, private val sorties: Sorties) {
    interface Sorties {
        fun lu(a: Affichage)
        fun analyse(a: Analyse)
        /** Le joueur déplace ou zoome la vue : le village repéré est maintenant à cette [position]. */
        fun suit(position: Recalage)
        /** Le village suivi n'est plus à l'écran. */
        fun perdu()
        fun ferme()
    }

    private val main = Handler(Looper.getMainLooper())
    private val fil = HandlerThread("oeil").apply { start() }
    private val h = Handler(fil.looper)
    private val lecture = Lecture(c.assets.open("chiffres.txt").bufferedReader().use { it.readText() })
    private var detecteur: Detecteur? = null
    private var barre: Barre? = null
    private val memoire = Memoire(c)
    private var avecBarre = false
    private var lecteur: ImageReader? = null
    private var ecran: VirtualDisplay? = null
    private var trame: Trame? = null
    private var tampon = IntArray(0)
    private var origine: Carte? = null // le village repéré, avant tout déplacement de la vue
    private var pisteur: Pisteur? = null
    private var dernierGeste = 0L; private var arecaler = false
    private var prochaineLecture = 0L
    private var demande = false
    private var suivante: Empreinte? = null

    /** Notre carte à l'écran, en pixels de l'image analysée (x0, y0, x1, y1) : elle ne bouge pas avec le village. */
    @Volatile var cache: IntArray? = null
    /** Vrai quand un panneau cache le jeu : on ne lit pas son propre texte. */
    @Volatile var pause = false
    @Volatile private var fini = false

    private val rappel = object : MediaProjection.Callback() {
        // Déjà fermé par nous (relance du direct) : ne pas prévenir, sinon la nouvelle capture serait coupée.
        override fun onStop() { if (!fini) { fermer(); main.post { sorties.ferme() } } }
        override fun onCapturedContentResize(l: Int, ht: Int) { if (l > 0 && ht > 0) dimensionner(l, ht) }
    }

    init {
        projection.registerCallback(rappel, h)
        h.post { val p = taille(); dimensionner(p.x, p.y); h.post(tic) }
    }

    private fun taille(): Point {
        val wm = c.getSystemService(WindowManager::class.java)
        return if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds.let { Point(it.width(), it.height()) }
        else Point().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealSize(it) }
    }

    /** L'écran a tourné. Quand une seule appli est partagée, Android donne lui-même la nouvelle taille. */
    fun tourne() { if (Build.VERSION.SDK_INT < 34) h.post { val p = taille(); dimensionner(p.x, p.y) } }

    private fun dimensionner(l0: Int, h0: Int) {
        if (fini) return
        val k = LARGEUR.toFloat() / max(l0, h0)
        val l = (l0 * k).roundToInt(); val ht = (h0 * k).roundToInt()
        if (lecteur?.width == l && lecteur?.height == ht) return
        val ancien = lecteur
        val r = ImageReader.newInstance(l, ht, PixelFormat.RGBA_8888, 2)
        lecteur = r; trame = null; pisteur = null
        val e = ecran
        // Un seul écran virtuel par autorisation (Android 14) : on le redimensionne au lieu d'en créer un autre.
        if (e == null) ecran = projection.createVirtualDisplay("chef", l, ht, 160, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, r.surface, null, h)
        else { e.resize(l, ht, 160); e.surface = r.surface }
        ancien?.close()
    }

    /** Demande une analyse dès que l'image est stable, avec la barre d'armée si [armee]. [neuf] : oublie le village précédent. */
    fun analyser(armee: Boolean, neuf: Boolean = false) { h.post { demande = true; avecBarre = armee; suivante = null; if (neuf) { origine = null; pisteur = null } } }
    fun oublier() { h.post { demande = false; origine = null; pisteur = null } }

    private val tic = object : Runnable {
        override fun run() {
            if (fini) return
            try { if (!pause) regarder() } catch (e: Exception) { Log.w("ChefDeRaid", "image ignorée", e) }
            // Un geste se suit de près ; sans repères à l'écran, deux regards par seconde suffisent.
            val t = SystemClock.uptimeMillis()
            h.postDelayed(this, if (pisteur == null || pause) 500 else if (t - dernierGeste < 1200) 25 else 130)
        }
    }

    private fun regarder() {
        // Écran immobile : Android n'envoie pas de nouvelle image, la précédente reste valable.
        var neuve = false
        lecteur?.acquireLatestImage()?.use { trame = convertir(it); neuve = true }
        val t = trame ?: return
        val la = SystemClock.uptimeMillis(); val lire = la >= prochaineLecture
        if (lire) prochaineLecture = la + 480
        if (t.l < t.h) { if (lire) main.post { sorties.lu(RIEN) }; return }
        pisteur?.let { p -> if (neuve || p.hesite) pister(p, t, la, neuve) }
        if (!lire) return
        val a = lecture.lire(t)
        main.post { if (!fini) sorties.lu(a) }
        // Le geste est fini : les bâtiments confirment la position.
        if (arecaler && la - dernierGeste > 700) { arecaler = false; if (!demande) { demande = true; avecBarre = false; suivante = null } }
        if (demande) {
            val n = Empreinte(t); val stable = suivante?.let { it.ecart(n) < .12f } == true
            suivante = n
            if (!stable) return
            demande = false
            etudier(t)
        }
    }

    private fun pister(p: Pisteur, t: Trame, la: Long, neuve: Boolean) {
        if (!(if (neuve) p.suivre(t, cache) else p.patienter())) { pisteur = null; arecaler = false; main.post { if (!fini) sorties.perdu() }; return }
        if (neuve && p.bouge) { dernierGeste = la; arecaler = true; val q = p.position; main.post { if (!fini) sorties.suit(q) } }
    }

    private fun etudier(t: Trame) {
        val d = detecteur ?: Detecteur(c.assets.open("village.onnx").use { it.readBytes() }).also { detecteur = it }
        val vus = d.voir(t); val carte = Carte.de(vus)
        var q = origine?.recaler(vus); var nouveau = false
        if (q != null) {
            // Le suivi est plus fin que la détection : il n'est corrigé que s'il s'est vraiment trompé.
            val p = pisteur
            if (p == null) pisteur = Pisteur(t, cache).also { it.caler(t, q!!, cache) } else if (p.position.proche(q)) q = p.position else p.caler(t, q, cache)
        } else if (pisteur == null && carte != null) {
            origine = carte; pisteur = Pisteur(t, cache); q = Recalage(1f, 0f, 0f); nouveau = true
        } else q = pisteur?.position
        var inconnues = 0
        val armee = if (avecBarre) {
            // La taille des cartes ne change pas d'une partie à l'autre : elle est retenue pour aller plus vite.
            val b = barre ?: Barre(c.assets.open("barre.bin").use { it.readBytes() }, memoire.carte).also { barre = it }
            b.lire(t, lecture).also { inconnues = b.inconnues; if (b.echelle != memoire.carte) memoire.carte = b.echelle }
        } else null
        val r = Analyse(carte, q, nouveau, armee, inconnues, t.h)
        main.post { if (!fini) sorties.analyse(r) }
    }

    private fun convertir(i: Image): Trame {
        val p = i.planes[0]; val pas = p.rowStride / 4; val l = i.width; val ht = i.height
        val b = p.buffer.order(java.nio.ByteOrder.LITTLE_ENDIAN).asIntBuffer()
        if (tampon.size != pas) tampon = IntArray(pas)
        val o = trame?.takeIf { it.l == l && it.h == ht }?.pixels ?: IntArray(l * ht)
        for (y in 0 until ht) {
            b.position(y * pas); b.get(tampon, 0, l)
            // RVBA en mémoire se lit 0xAABBVVRR : on remet le rouge en tête.
            for (x in 0 until l) { val v = tampon[x]; o[y * l + x] = (v and 0xFF shl 16) or (v and 0xFF00) or (v shr 16 and 0xFF) }
        }
        return Trame(o, l, ht)
    }

    fun fermer() {
        if (fini) return
        fini = true
        h.post {
            projection.unregisterCallback(rappel); ecran?.release(); lecteur?.close(); detecteur?.close()
            projection.stop(); fil.quitSafely()
        }
    }

    private companion object { const val LARGEUR = 1280; val RIEN = Affichage(null, null, emptyList()) }
}
