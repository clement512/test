package fr.chefderaid.overlay

import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/** Une carte de la barre d'armée. [n] vaut 1 pour un héros ou un engin de siège, null si le nombre n'a pas pu être lu. */
data class Carton(val id: Int, val n: Int?)

/** Une seule ligne par unité : l'armée et le château de clan sont additionnés. */
fun List<Carton>.regrouper() = groupBy { it.id }.map { (id, l) -> Carton(id, if (id >= Barre.HEROS) 1 else if (l.any { it.n == null }) null else l.sumOf { it.n!! }) }

/**
 * Reconnaît les troupes, sorts et héros dans la barre du bas, en comparant chaque carte aux portraits du jeu réduits à 16 x 16.
 * La taille des cartes dépend de la forme de l'écran : on cherche la bonne échelle la première fois, puis on la retient.
 */
class Barre(modeles: ByteArray) {
    private class Modele(val id: Int, val cases: IntArray, private val t: Array<FloatArray>) {
        /** Les trois couleurs, centrées et normées sur les cases gardées (une sur [saut]). */
        private fun norme(saut: Int): Array<FloatArray> {
            val g = cases.indices step saut; var s = 0f; for (k in t) for (i in g) s += k[i]
            val moy = s / (3 * g.count()); var q = 0f; for (k in t) for (i in g) q += (k[i] - moy) * (k[i] - moy)
            return Array(3) { k -> FloatArray(cases.size) { (t[k][it] - moy) / sqrt(q) } }
        }
        private val a = norme(1); private val c = norme(4)
        val r = a[0]; val v = a[1]; val b = a[2]; val r4 = c[0]; val v4 = c[1]; val b4 = c[2]
        fun decalages(l: Int) = IntArray(cases.size) { cases[it] / G * l + cases[it] % G }
    }
    private class Prise(val x: Int, val m: Modele, val note: Float, val second: Float)

    private val modeles: List<Modele>
    private val sieges: List<Modele>
    private var echelle = 0f

    init {
        val o = ByteBuffer.wrap(modeles); val n = o.get().toInt() and 255
        this.modeles = List(n) {
            val id = o.getInt(); val p = IntArray(G * HAUT * 4) { o.get().toInt() and 255 }
            val c = (0 until G * HAUT).filter { p[it * 4 + 3] > 127 }.toIntArray()
            Modele(id, c, Array(3) { k -> FloatArray(c.size) { p[c[it] * 4 + k].toFloat() } })
        }
        sieges = this.modeles.filter { it.id in SIEGES }
    }

    /** Les cartes de gauche à droite. [nombres] : les « x15 » lus à l'écran, avec leur position. */
    fun lire(t: Trame, nombres: List<Pair<Int, Int>>): List<Carton> {
        var mieux = emptyList<Prise>(); var total = 0f; var s = 0f
        fun essayer(e: Float) { val (p, n) = passer(t, e, 1); if (n > total) { total = n; mieux = p; s = e } }
        if (echelle > 0) essayer(echelle)
        if (mieux.size < 2) {
            // Repérage rapide de l'échelle avec un point sur quatre, puis lecture précise autour de la meilleure.
            var e = .074f; var s0 = 0f; var n0 = 0f
            while (e < .145f) { val n = passer(t, e, 4).second; if (n > n0) { n0 = n; s0 = e }; e *= 1.05f }
            if (s0 > 0) for (k in listOf(0f, -.025f, .025f)) essayer(s0 * (1 + k))
        }
        if (mieux.size < 2) return emptyList()
        echelle = s
        val c = s * t.h
        return mieux.sortedBy { it.x }.map { p ->
            val x = p.x * c / G
            val n = nombres.firstOrNull { it.first > x + c * .05f && it.first < x + c }?.second
            Carton(p.m.id, n ?: if (p.m.id >= HEROS || p.m.id in SIEGES) 1 else null)
        }
    }

    private fun passer(t: Trame, s: Float, saut: Int): Pair<List<Prise>, Float> {
        val z = s * t.h / G; val y0 = (t.h * .80f).toInt()
        val l = (t.l / z).toInt(); val h = ((t.h - y0) / z).toInt()
        val r = FloatArray(l * h); val v = FloatArray(l * h); val b = FloatArray(l * h)
        for (y in 0 until h) for (x in 0 until l) {
            val xa = (x * z).toInt(); val xb = min(t.l, max(xa + 1, ((x + 1) * z).toInt())); val ya = y0 + (y * z).toInt(); val yb = min(t.h, max(ya + 1, y0 + ((y + 1) * z).toInt()))
            var i = 0; var j = 0; var k = 0
            for (v0 in ya until yb) for (u in xa until xb) { val p = t.pixels[v0 * t.l + u]; i += p shr 16 and 255; j += p shr 8 and 255; k += p and 255 }
            val n = ((xb - xa) * (yb - ya)).toFloat(); val q = y * l + x; r[q] = i / n; v[q] = j / n; b[q] = k / n
        }
        val s1 = FloatArray(l * h) { r[it] + v[it] + b[it] }; val s2 = FloatArray(l * h) { r[it] * r[it] + v[it] * v[it] + b[it] * b[it] }
        // Le bas du portrait est toujours tout près du bas de l'écran.
        val ya = max(0, ((.915f * t.h - y0) / z).toInt() - G); val yb = min(h - HAUT, ((t.h - y0) / z).toInt() - G)
        var mieux = emptyList<Prise>(); var total = 0f
        val note = FloatArray(max(0, l - G + 1)); val second = FloatArray(note.size); val qui = arrayOfNulls<Modele>(note.size)
        fun ligne(y: Int, avec: List<Modele>): ArrayList<Prise> {
            note.fill(0f); second.fill(0f)
            for (m in avec) {
                val dec = m.decalages(l); val n = 3f * ((dec.size + saut - 1) / saut)
                val mr = if (saut == 1) m.r else m.r4; val mv = if (saut == 1) m.v else m.v4; val mb = if (saut == 1) m.b else m.b4
                for (x in note.indices) {
                    val o = y * l + x; var a = 0f; var e = 0f; var c = 0f; var i = 0
                    while (i < dec.size) { val p = o + dec[i]; e += s1[p]; c += s2[p]; a += mr[i] * r[p] + mv[i] * v[p] + mb[i] * b[p]; i += saut }
                    val d = c - e * e / n
                    if (d < n * 400) continue // fond uni : rien à reconnaître
                    val f = a / sqrt(d)
                    if (f > note[x]) { if (qui[x]?.id != m.id || note[x] == 0f) second[x] = note[x]; note[x] = f; qui[x] = m } else if (f > second[x] && m.id != qui[x]?.id) second[x] = f
                }
            }
            val pris = ArrayList<Prise>()
            for (x in note.indices.filter { note[it] > .72f }.sortedByDescending { note[it] })
                if (pris.none { abs(it.x - x) < G * .85f }) pris += Prise(x, qui[x]!!, note[x], second[x])
            // Un vrai portrait colle très bien, ou bien nettement mieux que tous les autres.
            pris.removeAll { val petit = it.m.cases.size < 45; it.note < (if (petit) .9f else .84f) && (petit || it.note < .75f || it.note - it.second < .22f) }
            return pris
        }
        var haut = 0
        for (y in ya..yb) {
            val pris = ligne(y, modeles); val n = pris.sumOf { it.note - .6 }.toFloat()
            if (n > total) { total = n; mieux = pris; haut = y }
        }
        // Les engins de siège sont dessinés un peu plus haut dans leur carte.
        if (saut == 1 && mieux.isNotEmpty()) {
            val plus = (max(0, haut - 5)..haut - 2).flatMap { y -> ligne(y, sieges) }.filter { it.note > .8f }.sortedByDescending { it.note }
            val tout = ArrayList(mieux)
            for (p in plus) if (tout.none { abs(it.x - p.x) < G * .85f }) tout += p
            mieux = tout
        }
        return mieux to total
    }

    companion object {
        private const val G = 16
        private const val HAUT = 11
        const val HEROS = 28000000
        val SIEGES = setOf(4000051, 4000052, 4000062, 4000075, 4000087, 4000091, 4000092, 4000135, 4000188)
    }
}
