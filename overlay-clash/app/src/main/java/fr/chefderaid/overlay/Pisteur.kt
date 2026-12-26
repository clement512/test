package fr.chefderaid.overlay

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min

/**
 * Suit le village pendant que le joueur déplace ou zoome la vue, d'une image à l'autre : x' = k·x + dx, y' = k·y + dy.
 * Compare les reliefs de l'image (la couleur moyenne locale est retirée), du plus grossier au plus fin.
 * Chaque point compte peu : les troupes, les effets et nos propres dessins ne trompent pas l'ensemble.
 */
class Pisteur(t: Trame, cache: IntArray? = null) {
    /** Une image réduite : [v] est le relief, borné. */
    private class Etage(val l: Int, val h: Int, val v: FloatArray)

    /** L'image réduite 4, 8 et 16 fois. */
    class Vue internal constructor(t: Trame, internal val cache: IntArray?) {
        private val etages: List<Etage>
        init {
            val l = t.l / 4; val h = t.h / 4
            var g = FloatArray(l * h) { i ->
                val x = i % l * 4; val y = i / l * 4; var s = 0
                for (dy in 1..3 step 2) for (dx in 0..2 step 2) { val p = t.pixels[(y + dy) * t.l + x + dx]; s += (p shr 16 and 255) + 2 * (p shr 8 and 255) + (p and 255) }
                s / 16f
            }
            var a = l; var b = h
            etages = List(3) { n ->
                if (n > 0) { val (la, ga) = a to g; a /= 2; b /= 2; g = FloatArray(a * b) { i -> val o = i / a * 2 * la + i % a * 2; (ga[o] + ga[o + 1] + ga[o + la] + ga[o + la + 1]) / 4 } }
                Etage(a, b, relief(g, a, b).let { if (n == 2) adoucir(it, a, b) else it })
            }
        }
        internal fun l(n: Int) = etages[n].l
        internal fun h(n: Int) = etages[n].h
        internal fun v(n: Int) = etages[n].v

        /** Au plus grossier, la recherche avance par grands pas : des taches plus larges évitent de sauter par-dessus la bonne place. */
        private fun adoucir(v: FloatArray, l: Int, h: Int) = FloatArray(l * h) { i ->
            val x = i % l; val y = i / l; var s = 0f; var n = 0
            for (b in max(0, y - 1)..min(h - 1, y + 1)) for (a in max(0, x - 1)..min(l - 1, x + 1)) { val w = (2 - abs(a - x)) * (2 - abs(b - y)); s += w * v[b * l + a]; n += w }
            s / n
        }

        private fun relief(g: FloatArray, l: Int, h: Int): FloatArray {
            val w = l + 1; val s = DoubleArray(w * (h + 1))
            for (y in 0 until h) { var r = 0.0; for (x in 0 until l) { r += g[y * l + x]; s[(y + 1) * w + x + 1] = s[y * w + x + 1] + r } }
            return FloatArray(l * h) { i ->
                val x = i % l; val y = i / l; val x0 = max(0, x - 3); val x1 = min(l, x + 4); val y0 = max(0, y - 3); val y1 = min(h, y + 4)
                (g[i] - ((s[y1 * w + x1] - s[y1 * w + x0] - s[y0 * w + x1] + s[y0 * w + x0]) / ((x1 - x0) * (y1 - y0))).toFloat()).coerceIn(-BORNE, BORNE)
            }
        }
    }

    private class Essai(val k: Float, val dx: Float, val dy: Float, val note: Float)

    private var cle = Vue(t, cache)
    private var cleVers = Recalage(1f, 0f, 0f)
    private var avant = Essai(1f, 0f, 0f, 1f)
    /** Du village au moment de l'analyse vers l'image actuelle. */
    var position = cleVers; private set
    /** Vrai si la vue a changé depuis l'image précédente. */
    var bouge = false; private set
    private var perdus = 0
    /** Vrai si la dernière image n'a pas permis de retrouver le village. */
    val hesite get() = perdus > 0

    /** Repart d'une position mesurée autrement, sur l'image [t]. */
    fun caler(t: Trame, q: Recalage, cache: IntArray? = null) { cle = Vue(t, cache); cleVers = q; position = q; avant = Essai(1f, 0f, 0f, 1f); perdus = 0 }

    /** Même image que la fois d'avant : inutile de chercher à nouveau. Faux quand il faut renoncer. */
    fun patienter() = !hesite || ++perdus < PATIENCE

    /** Faux si le village n'est plus reconnaissable depuis plusieurs images : autre écran, autre village. [cache] : notre carte, à ignorer (x0, y0, x1, y1). */
    fun suivre(t: Trame, cache: IntArray? = null): Boolean {
        val v = Vue(t, cache); bouge = false
        // D'abord là où le village était, puis partout : un geste rapide traverse la moitié de l'écran entre deux images.
        var m = affiner(v, avant, 1)
        if (m.note < BON) { val g = affiner(v, chercher(v), 1); if (g.note > m.note) m = g }
        m = affiner(v, m, 0)
        if (m.note < MIN) return ++perdus < PATIENCE
        perdus = 0
        bouge = abs(m.k - avant.k) > .004f || abs(m.dx - avant.dx) > 2f || abs(m.dy - avant.dy) > 2f
        avant = m
        position = cleVers.puis(m.k, m.dx, m.dy)
        // L'image de référence change seulement quand la vue s'en éloigne : les petites erreurs ne s'accumulent pas.
        // Une image douteuse ne sert jamais de référence, sinon son erreur resterait.
        if (m.note >= BON && (m.k !in .8f..1.25f || abs(m.dx + (m.k - 1) * t.l / 2) > t.l * .22f || abs(m.dy + (m.k - 1) * t.h / 2) > t.h * .22f)) { cle = v; cleVers = position; avant = Essai(1f, 0f, 0f, 1f) }
        return true
    }

    private fun chercher(v: Vue): Essai {
        val l = v.l(2); val h = v.h(2); var mieux = avant
        var n = note(v, 2, avant.k, avant.dx, avant.dy, 2)
        val zooms = List(9) { exp(ln(1.09f) * (if (it % 2 == 0) -it / 2 else it / 2 + 1)) }
        for ((rang, z) in zooms.withIndex()) {
            // Du même zoom aux plus différents : inutile de tout essayer si l'image est déjà bien reconnue.
            if (rang >= 3 && n > BON) break
            val k = avant.k * z
            for (j in -h / 2..h / 2) for (i in -l * 2 / 5..l * 2 / 5) {
                // Le geste zoome autour du centre de l'écran, plus un déplacement.
                val dx = i * 16f + (1 - k) * l * 8; val dy = j * 16f + (1 - k) * h * 8
                val s = note(v, 2, k, dx, dy, 3); if (s > n) { n = s; mieux = Essai(k, dx, dy, s) }
            }
        }
        // Précise à cette échelle avant de passer aux détails.
        return grimper(v, 2, mieux, 8f, .03f, 1)
    }

    private fun affiner(v: Vue, e: Essai, n: Int) = grimper(v, n, e, if (n == 1) 8f else 3f, if (n == 1) .02f else .006f, 2)

    /** Avance tant que ça s'améliore, avec des pas de plus en plus petits. */
    private fun grimper(v: Vue, n: Int, e: Essai, pas: Float, zoom: Float, saut: Int): Essai {
        var p = pas; var z = zoom; val cx = v.l(0) * 2f; val cy = v.h(0) * 2f
        var m = Essai(e.k, e.dx, e.dy, note(v, n, e.k, e.dx, e.dy, saut))
        repeat(3) {
            for (tour in 0 until 8) {
                val c = m
                fun voir(k: Float, x: Float, y: Float) { val s = note(v, n, k, x, y, saut); if (s > m.note) m = Essai(k, x, y, s) }
                for (j in -1..1) for (i in -1..1) if (i != 0 || j != 0) voir(c.k, c.dx + i * p, c.dy + j * p)
                // Zoom autour du centre de l'écran.
                for (f in floatArrayOf(1 - z, 1 + z)) voir(c.k * f, cx + (c.dx - cx) * f, cy + (c.dy - cy) * f)
                if (m === c) break
            }
            p /= 2; z /= 2
        }
        return m
    }

    /** Ressemblance entre l'image de référence déplacée et l'image [v], de -1 à 1. */
    private fun note(v: Vue, n: Int, k: Float, dx: Float, dy: Float, saut: Int): Float {
        val a = cle.v(n); val b = v.v(n); val l = v.l(n); val h = v.h(n); val f = 4 shl n; val ux = dx / f; val uy = dy / f
        if (cle.l(n) != l || cle.h(n) != h) return -1f
        var s = 0f; var aa = 0f; var bb = 0f; var nb = 0; var total = 0
        val c1 = cle.cache; val c2 = v.cache
        var y = (h * HAUT).toInt()
        while (y < h * BAS) {
            var x = 1
            val vy = y * f; val oy = (y - uy) / k; val iy = oy.toInt()
            while (x < l - 1) {
                total++
                val ox = (x - ux) / k; val ix = ox.toInt()
                if (ox >= 0 && oy >= h * HAUT && ix < l - 1 && iy < h * BAS && !dedans(c2, x * f, vy) && !dedans(c1, ix * f, iy * f)) {
                    val px = ox - ix; val py = oy - iy; val o = iy * l + ix
                    val p = if (iy + 1 < h) (a[o] * (1 - px) + a[o + 1] * px) * (1 - py) + (a[o + l] * (1 - px) + a[o + l + 1] * px) * py else a[o]
                    val q = b[y * l + x]; s += p * q; aa += p * p; bb += q * q; nb++
                }
                x += saut
            }
            y += saut
        }
        // Trop peu d'image en commun : un hasard suffirait.
        return if (nb < total * .22f || aa < nb || bb < nb) -1f else s / kotlin.math.sqrt(aa * bb)
    }

    private fun dedans(c: IntArray?, x: Int, y: Int) = c != null && x >= c[0] && x < c[2] && y >= c[1] && y < c[3]

    private companion object {
        const val BORNE = 24f
        /** Bandeaux du jeu, fixes à l'écran : on ne regarde que le milieu. */
        const val HAUT = .14f; const val BAS = .74f
        const val BON = .55f; const val MIN = .36f; const val PATIENCE = 6
    }
}
