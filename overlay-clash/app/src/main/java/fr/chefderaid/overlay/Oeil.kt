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
import android.util.Log
import android.view.WindowManager
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Regarde l'écran par la capture officielle d'Android, deux fois par seconde.
 * Les images restent en mémoire le temps d'être lues : rien n'est enregistré ni envoyé.
 */
class Oeil(private val c: Context, private val projection: MediaProjection, private val sorties: Sorties) {
    interface Sorties {
        fun lu(a: Affichage)
        /** [carte] est null si aucun village entier n'est visible. [armee] est null si la barre n'a pas été lue. */
        fun analyse(carte: Carte?, armee: List<Carton>?, hauteur: Int)
        /** La carte a été déplacée, zoomée ou quittée depuis la dernière analyse. */
        fun bouge()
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
    private var empreinte: Empreinte? = null
    private var ageEmpreinte = 0
    private var demande = false
    private var posee = false
    private var suivante: Empreinte? = null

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
        lecteur = r; trame = null; empreinte = null
        val e = ecran
        // Un seul écran virtuel par autorisation (Android 14) : on le redimensionne au lieu d'en créer un autre.
        if (e == null) ecran = projection.createVirtualDisplay("chef", l, ht, 160, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, r.surface, null, h)
        else { e.resize(l, ht, 160); e.surface = r.surface }
        ancien?.close()
    }

    /** Demande une analyse du village dès que l'image est stable, avec la barre d'armée si [armee]. */
    fun analyser(armee: Boolean) { h.post { demande = true; avecBarre = armee; suivante = null; empreinte = null } }
    /** Nos fenêtres vont changer : ne pas prendre ce changement pour un mouvement du village. */
    fun attendre() { h.post { posee = false; ageEmpreinte = 0 } }
    /** La carte et les repères sont dessinés : on peut surveiller les mouvements du village. */
    fun posee() { h.post { posee = true } }
    fun oublier() { h.post { demande = false; empreinte = null } }

    private val tic = object : Runnable {
        override fun run() {
            if (fini) return
            try { if (!pause) regarder() } catch (e: Exception) { Log.w("ChefDeRaid", "image ignorée", e) }
            h.postDelayed(this, 500)
        }
    }

    private fun regarder() {
        // Écran immobile : Android n'envoie pas de nouvelle image, la précédente reste valable.
        lecteur?.acquireLatestImage()?.use { trame = convertir(it) }
        val t = trame ?: return
        if (t.l < t.h) { main.post { sorties.lu(RIEN) }; return }
        val a = lecture.lire(t)
        main.post { if (!fini) sorties.lu(a) }
        empreinte?.let { e ->
            if (!posee) return@let
            val n = Empreinte(t)
            // Nos repères viennent d'apparaître à l'image : ils font partie de la nouvelle référence, sauf si tout a changé.
            val seuil = if (ageEmpreinte++ < 2) .7f else .3f
            if (e.ecart(n) > seuil) { empreinte = null; main.post { sorties.bouge() } } else if (ageEmpreinte == 2) empreinte = n
        }
        if (demande) {
            val n = Empreinte(t); val stable = suivante?.let { it.ecart(n) < .12f } == true
            suivante = n
            if (!stable) return
            demande = false
            val d = detecteur ?: Detecteur(c.assets.open("village.onnx").use { it.readBytes() }).also { detecteur = it }
            val carte = Carte.de(d.voir(t))
            val armee = if (avecBarre && carte != null) {
                // La taille des cartes ne change pas d'une partie à l'autre : elle est retenue pour aller plus vite.
                val b = barre ?: Barre(c.assets.open("barre.bin").use { it.readBytes() }, memoire.carte).also { barre = it }
                b.lire(t, lecture.nombresBarre(t)).also { if (b.echelle != memoire.carte) memoire.carte = b.echelle }
            } else null
            empreinte = n; ageEmpreinte = 0; posee = false
            main.post { if (!fini) sorties.analyse(carte, armee, t.h) }
        }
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
