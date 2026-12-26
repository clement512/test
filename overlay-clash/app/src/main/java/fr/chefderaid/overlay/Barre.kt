package fr.chefderaid.overlay

import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

/** Une carte de la barre d'armée. [n] vaut 1 pour un héros ou un engin de siège, null si le nombre n'a pas pu être lu. */
data class Carton(val id: Int, val n: Int?)

/** Une seule ligne par unité : l'armée et le château de clan sont additionnés. */
fun List<Carton>.regrouper() = groupBy { it.id }.map { (id, l) -> Carton(id, if (id >= Barre.HEROS) 1 else if (l.any { it.n == null }) null else l.sumOf { it.n!! }) }

/**
 * Reconnaît les troupes, sorts et héros dans la barre du bas, en comparant chaque carte aux portraits du jeu réduits à 16 x 16.
 * Un premier passage rapide trouve la taille et la ligne des cartes, puis chaque carte probable est ajustée finement.
 * [echelle] : largeur d'une carte / hauteur de l'écran, 0 si inconnue. Elle dépend du téléphone, autant la retenir.
 */
class Barre(modeles: ByteArray, var echelle: Float = 0f) {
    /** Couleurs centrées et normées : [r] sur toutes les cases, [r4] sur une case sur quatre. */
    private class Modele(val id: Int, val cases: IntArray, t: Array<FloatArray>) {
        private fun norme(t: Array<FloatArray>, saut: Int): Array<FloatArray> {
            val g = cases.indices step saut; var s = 0f; for (k in t) for (i in g) s += k[i]
            val moy = s / (3 * g.count()); var q = 0f; for (k in t) for (i in g) q += (k[i] - moy) * (k[i] - moy)
            return Array(3) { k -> FloatArray(cases.size) { (t[k][it] - moy) / sqrt(q) } }
        }
        private val a = norme(t, 1); private val c = norme(t, SAUT)
        val r = a[0]; val v = a[1]; val b = a[2]; val r4 = c[0]; val v4 = c[1]; val b4 = c[2]
    }
    /** Une carte reconnue : [x], [y] et [c] (largeur) en pixels. */
    private class Prise(val x: Float, val y: Float, val c: Float, val m: Modele, val note: Float) { var second = 0f }
    /** Meilleurs modèles du passage rapide, pour chaque position de la ligne. */
    private class Ligne(val y: Int, val notes: Array<FloatArray>, val qui: Array<Array<Modele?>>) { var total = 0f }

    /** Cartes vues à la dernière lecture (elles portent un nombre) mais dont la troupe n'est pas reconnue. */
    var inconnues = 0; private set

    private val modeles: List<Modele>
    private val sieges: List<Modele>
    private val heros: List<Modele>

    init {
        val o = ByteBuffer.wrap(modeles); val n = o.get().toInt() and 255
        this.modeles = List(n) {
            val id = o.getInt(); val p = IntArray(G * HAUT * 4) { o.get().toInt() and 255 }
            val c = (0 until G * HAUT).filter { p[it * 4 + 3] > 127 }.toIntArray()
            Modele(id, c, Array(3) { k -> FloatArray(c.size) { p[c[it] * 4 + k].toFloat() } })
        }
        sieges = this.modeles.filter { it.id in SIEGES }
        heros = sieges + this.modeles.filter { it.id >= HEROS }
    }

    /**
     * Les cartes, rangée par rangée et de gauche à droite. Les nombres « x15 » lus à l’écran
     * servent de repères : ils donnent la taille des cartes et leurs rangées, quels que soient l'écran et le réglage de la barre.
     */
    fun lire(t: Trame, lecture: Lecture?): List<Carton> {
        val nombres = lecture?.nombresBarre(t) ?: emptyList()
        inconnues = 0
        val b = Bande(t)
        val reperes = nombres.filter { a -> nombres.count { abs(it.h - a.h) <= a.h * .15f + 1 } >= 2 }.let { l -> l.groupBy { a -> l.count { abs(it.h - a.h) <= a.h * .15f + 1 } }.maxByOrNull { it.key }?.value ?: emptyList() }
        var l = if (reperes.size >= 2) b.suivre(reperes) else emptyList()
        // Peu de cartes : les nombres venaient peut-être d'ailleurs, l'autre méthode a sa chance.
        if (l.size < 4) b.chercher().let { if (valeur(it) > valeur(l)) l = it }
        l = plausibles(l)
        if (l.size < 2) return emptyList()
        echelle = taille(l) / t.h
        inconnues = reperes.count { a -> l.none { p -> a.x1 > p.x + p.c * .5f && a.x1 < p.x + p.c * 1.15f && a.y0 - b.y0 - p.y in -.8f * p.c..p.c * .2f } }
        return l.sortedWith(compareBy({ p -> rangee(l, p) }, { it.x })).mapNotNull { p ->
            if (p.m.id >= HEROS || p.m.id in SIEGES) return@mapNotNull Carton(p.m.id, 1)
            val n = nombres.firstOrNull { it.x1 > p.x + p.c * .5f && it.x1 < p.x + p.c * 1.15f && it.y0 - b.y0 - p.y in -.6f * p.c..0f }?.n ?: lecture?.nombreDe(t, p.x, p.y + b.y0, p.c)
            // « x0 » : troupe déjà posée.
            if (n == 0) null else Carton(p.m.id, n)
        }
    }

    private fun rangee(l: List<Prise>, p: Prise) = if (l.any { it.y < p.y - p.c * .6f }) 1 else 0
    private fun taille(l: List<Prise>) = l.sortedByDescending { it.note }.take(5).map { it.c }.sorted().let { it[it.size / 2] }
    /** Une unité est au plus deux fois dans la barre (armée et château de clan) : la voir partout, c'est reconnaître le décor. */
    private fun plausibles(l: List<Prise>) = l.groupBy { it.m.id }.values.filter { it.size <= 2 }.flatten()
    private fun valeur(l: List<Prise>) = plausibles(l).distinctBy { it.m.id }.sumOf { it.note - .6 }

    /** Le bas de l'image, avec des sommes cumulées : la couleur moyenne d'un rectangle se lit en quatre accès. */
    private inner class Bande(val t: Trame) {
        val y0 = (t.h * .58f).toInt(); val ht = t.h - y0; val w = t.l + 1
        val r = IntArray(w * (ht + 1)); val v = IntArray(w * (ht + 1)); val b = IntArray(w * (ht + 1))

        init {
            for (y in 0 until ht) {
                var i = 0; var j = 0; var k = 0
                for (x in 0 until t.l) {
                    val p = t.pixels[(y0 + y) * t.l + x]; i += p shr 16 and 255; j += p shr 8 and 255; k += p and 255
                    val q = (y + 1) * w + x + 1; r[q] = r[q - w] + i; v[q] = v[q - w] + j; b[q] = b[q - w] + k
                }
            }
        }

        /** La barre à partir des nombres lus : chacun est en haut à droite de sa carte. */
        fun suivre(reperes: List<Nombre>): List<Prise> {
            val h = reperes.map { it.h }.sorted()[reperes.size / 2]
            fun place(a: Nombre, c: Float) = Prise(a.x1 - c * .98f, a.y0 - y0 + c * .35f, c, modeles[0], 0f)
            fun essai(a: Nombre, c: Float): Prise { val p = place(a, c); return modeles.map { ajuster(it, p.x, p.y, c / G, c / G, 0f) }.maxByOrNull { it.note }!! }
            val temoins = reperes.sortedBy { it.x0 }.let { r -> if (r.size <= 6) r else List(6) { r[it * r.size / 6] } }
            val c0 = generateSequence(4.2f * h) { it * 1.05f }.takeWhile { it < 6.6f * h }.maxByOrNull { c -> temoins.sumOf { a -> max(0f, essai(a, c).note - .5f).toDouble() } }!!
            // Une carte par nombre, puis la taille exacte d'après les mieux reconnues.
            fun fin(c: Float) = reperes.map { a ->
                val p = place(a, c)
                val l = modeles.map { ajuster(it, p.x, p.y, c / G, c / G, 0f) }.sortedByDescending { it.note }.take(6).map { q -> ajuster(q.m, q.x, q.y, q.c / G, c / G * .5f, .02f) }.map { q -> ajuster(q.m, q.x, q.y, q.c / G, c / G * .25f, .01f) }.sortedByDescending { it.note }
                l[0].also { q -> q.second = l.firstOrNull { it.m.id != q.m.id }?.note ?: 0f }
            }
            var l = fin(c0); val sures = l.filter { it.note > .8f }; val c = if (sures.size >= 2) taille(sures) else c0
            if (abs(c / c0 - 1) > .015f) l = fin(c)
            val tout = ArrayList<Prise>()
            for (q in l.sortedByDescending { it.note }) {
                if (JOURNAL) println("  N %.0f %.0f %.1f %d %.3f %.3f".format(java.util.Locale.ROOT, q.x, q.y + y0, q.c, q.m.id, q.note, q.second))
                if (reel(q) && libre(tout, q)) tout += q
            }
            if (tout.isEmpty()) return tout
            // Les héros et les engins de siège n'ont pas de nombre : on les cherche sur les mêmes rangées.
            val z = c / G; val g = Grille(z); val rangees = ArrayList<Float>()
            for (y in tout.map { it.y }) if (rangees.none { abs(it - y) < c * .5f }) rangees += y
            for (y in rangees) {
                val y1 = tout.filter { abs(it.y - y) < c * .5f }.map { it.y }.sorted().let { it[it.size / 2] }; val li = (y1 / z).roundToInt()
                (li - 1..li + 1).filter { it >= 0 }.flatMap { cartes(g.ligne(it, modeles), z, modeles) }.sortedByDescending { it.note }.forEach { if (libre(tout, it)) tout += it }
                ajouterHeros(tout, y1, c)
            }
            return tout
        }

        /** Passe la rangée au peigne fin : héros et engins de siège sont dessinés plus ou moins haut dans leur carte. */
        private fun ajouterHeros(tout: ArrayList<Prise>, y: Float, c: Float) {
            val z = c / G; val nx = ((t.l - c) / z).toInt(); val trouves = ArrayList<Prise>()
            val vus = heros.map { m ->
                val notes = FloatArray(nx + 1); val hauts = FloatArray(nx + 1)
                for (i in 0..nx) if (libre(tout, Prise(i * z, y, c * .8f, m, 0f))) for (j in -5..1) { val n = note(m, i * z, y + j * z, z); if (n > notes[i]) { notes[i] = n; hauts[i] = y + j * z } }
                Triple(m, notes, hauts)
            }
            for (i in 0..nx) {
                val l = vus.filter { (_, n, _) -> n[i] > .55f && n[i] >= n[max(0, i - 1)] && n[i] >= n[min(nx, i + 1)] }.sortedByDescending { it.second[i] }.take(3)
                for ((m, _, h) in l) {
                    var q = Prise(i * z, h[i], c, m, 0f)
                    for (pas in floatArrayOf(.5f, .5f, .25f)) q = ajuster(m, q.x, q.y, q.c / G, z * pas, .02f)
                    trouves += q
                }
            }
            for (q in trouves.sortedByDescending { it.note }) {
                q.second = trouves.filter { it.m.id != q.m.id && abs(it.x - q.x) < c * .5f }.maxOfOrNull { it.note } ?: 0f
                if (JOURNAL && q.note > .7f) println("  H %.0f %.0f %.1f %d %.3f %.3f".format(java.util.Locale.ROOT, q.x, q.y + y0, q.c, q.m.id, q.note, q.second))
                if (libre(tout, q) && (vrai(q) && q.note > .86f || q.note > .8f && q.note - q.second > .25f)) tout += q
            }
        }

        private fun libre(l: List<Prise>, q: Prise) = l.none { abs(it.x - q.x) < q.c * .8f && abs(it.y - q.y) < q.c * .8f }
        /** Un nombre lu au bon endroit confirme déjà qu'il y a une carte : le portrait peut être un peu moins net. */
        private fun reel(q: Prise) = vrai(q) || q.note > .7f && q.note - q.second > .06f

        /** Sans nombre lisible : essaie toutes les tailles, la dernière connue d'abord. */
        fun chercher(): List<Prise> {
            var l = if (echelle > 0) lire(echelle) else emptyList()
            val connue = l.size >= 2
            if (!connue) {
                // Le passage rapide retient quelques tailles, l'ajustement fin les départage.
                val essais = generateSequence(.055f) { it * 1.05f }.takeWhile { it < .26f }.mapNotNull { e -> passer(e).firstOrNull()?.let { e to it.total } }.sortedByDescending { it.second }.toList()
                // Les petites tailles ont plus de places, donc plus de ressemblances dues au hasard : chaque famille de tailles a ses finalistes.
                val finalistes = essais.filter { it.first in .074f..<.145f }.take(5) + essais.filter { it.first < .074f }.take(1) + essais.filter { it.first >= .145f }.take(3)
                for ((e, _) in finalistes) { val k = lire(e); if (valeur(k) > valeur(l)) l = k }
            }
            if (l.size < 2) return l
            // Les cartes trouvées donnent la taille exacte : une relecture rattrape celles qui manquaient.
            val s = taille(l) / t.h
            for (e in if (connue) floatArrayOf(s) else floatArrayOf(s, s * .98f, s * 1.02f)) { val k = lire(e); if (valeur(k) > valeur(l)) l = k }
            return l
        }

        fun lire(s: Float): List<Prise> {
            val z = s * t.h / G
            val rangs = passer(s)
            val (li, l) = rangs.take(2).map { it to cartes(it, z, modeles) }.maxByOrNull { valeur(it.second) } ?: return emptyList()
            val tout = ArrayList(l)
            if (tout.size < 2) return tout
            val g = Grille(z); ajouterSieges(tout, g, z, li.y)
            // La barre peut avoir une deuxième rangée, au-dessus ou au-dessous.
            rangs.filter { abs(it.y - li.y) in G..G * 2 }.take(2).map { it to cartes(it, z, modeles) }.maxByOrNull { valeur(it.second) }?.let { (l2, k) ->
                if (k.distinctBy { it.m.id }.size >= 2) { k.forEach { if (libre(tout, it)) tout += it }; ajouterSieges(tout, g, z, l2.y) }
            }
            return tout
        }

        /** Les engins de siège sont dessinés un peu plus haut dans leur carte. */
        private fun ajouterSieges(tout: ArrayList<Prise>, g: Grille, z: Float, y: Int) {
            (max(0, y - 5)..y - 2).flatMap { cartes(g.ligne(it, sieges), z, sieges) }.filter { it.note > .86f || it.note > .78f && it.note - it.second > .25f }.sortedByDescending { it.note }.forEach { if (libre(tout, it)) tout += it }
        }

        /** Les lignes possibles pour cette taille, la meilleure d'abord : le bas du portrait est toujours tout près du bas de l'écran. */
        fun passer(s: Float): List<Ligne> {
            val z = s * t.h / G; val g = Grille(z)
            val haut = max(0, ((.76f * t.h - y0) / z).toInt() - G); val bas = min(g.h - HAUT, (ht / z).toInt() - G)
            return (haut..bas).map { g.ligne(it, modeles) }.sortedByDescending { it.total }
        }

        private inner class Grille(z: Float) {
            val l = (t.l / z).toInt(); val h = (ht / z).toInt()
            val gr = FloatArray(l * h); val gv = FloatArray(l * h); val gb = FloatArray(l * h); val s1: FloatArray; val s2: FloatArray
            init {
                for (y in 0 until h) for (x in 0 until l) {
                    val xa = (x * z).toInt(); val xb = min(t.l, max(xa + 1, ((x + 1) * z).toInt())); val ya = (y * z).toInt(); val yb = min(ht, max(ya + 1, ((y + 1) * z).toInt()))
                    val n = ((xb - xa) * (yb - ya)).toFloat(); val a = ya * w; val c = yb * w; val q = y * l + x
                    gr[q] = (r[c + xb] - r[c + xa] - r[a + xb] + r[a + xa]) / n; gv[q] = (v[c + xb] - v[c + xa] - v[a + xb] + v[a + xa]) / n; gb[q] = (b[c + xb] - b[c + xa] - b[a + xb] + b[a + xa]) / n
                }
                s1 = FloatArray(l * h) { gr[it] + gv[it] + gb[it] }; s2 = FloatArray(l * h) { gr[it] * gr[it] + gv[it] * gv[it] + gb[it] * gb[it] }
            }

            fun ligne(y: Int, avec: List<Modele>): Ligne {
                val nx = max(0, l - G + 1); val li = Ligne(y, Array(nx) { FloatArray(GARDES) }, Array(nx) { arrayOfNulls<Modele>(GARDES) })
                if (y > h - HAUT) return li
                for (m in avec) {
                    val dec = IntArray((m.cases.size + SAUT - 1) / SAUT) { m.cases[it * SAUT].let { c -> c / G * l + c % G } }; val n = 3f * dec.size
                    for (x in 0 until nx) {
                        val o = y * l + x; var a = 0f; var e = 0f; var c = 0f
                        for (i in dec.indices) { val p = o + dec[i]; val k = i * SAUT; e += s1[p]; c += s2[p]; a += m.r4[k] * gr[p] + m.v4[k] * gv[p] + m.b4[k] * gb[p] }
                        val d = c - e * e / n
                        if (a <= 0 || d < n * 400) continue // fond uni : rien à reconnaître
                        val f = a / sqrt(d); val no = li.notes[x]
                        if (f <= no[GARDES - 1]) continue
                        var k = GARDES - 1; val qu = li.qui[x]
                        while (k > 0 && no[k - 1] < f) { no[k] = no[k - 1]; qu[k] = qu[k - 1]; k-- }
                        no[k] = f; qu[k] = m
                    }
                }
                sommets(li, .7f).forEach { li.total += li.notes[it][0] - .55f }
                return li
            }
        }

        private fun sommets(l: Ligne, seuil: Float): List<Int> {
            val pris = ArrayList<Int>()
            for (x in l.notes.indices.filter { l.notes[it][0] > seuil }.sortedByDescending { l.notes[it][0] }) if (pris.none { abs(it - x) < G * .4f }) pris += x
            return pris
        }

        /** Ajuste chaque carte probable de la ligne, puis garde celles qui ressemblent vraiment à un portrait. */
        private fun cartes(l: Ligne, z: Float, avec: List<Modele>): List<Prise> {
            val pris = ArrayList<Prise>()
            for (x in sommets(l, .5f)) {
                val essais = (max(0, x - 1)..min(l.qui.size - 1, x + 1)).flatMap { l.qui[it].filterNotNull() }.distinct()
                var p = essais.map { ajuster(it, x * z, l.y * z, z, z * .5f, 0f) }.sortedByDescending { it.note }
                p = p.take(3).map { q -> ajuster(q.m, q.x, q.y, q.c / G, z * .25f, .02f) }.sortedByDescending { it.note } + p.drop(3)
                val q = p.firstOrNull() ?: continue
                q.second = p.firstOrNull { it.m.id != q.m.id }?.note ?: 0f; pris += q
            }
            val garde = ArrayList<Prise>()
            for (q in pris.sortedByDescending { it.note }) {
                if (JOURNAL) println("  %.0f %d %.3f %.3f %d".format(java.util.Locale.ROOT, q.x, q.m.id, q.note, q.second, q.m.cases.size))
                if (garde.none { abs(it.x - q.x) < q.c * .8f } && vrai(q)) garde += q
            }
            return garde
        }

        /** Un vrai portrait colle très bien, ou bien nettement mieux que tous les autres. */
        private fun vrai(q: Prise): Boolean = if (q.m.cases.size < 45) q.note > .9f else q.note > .9f || q.note > .84f && q.note - q.second > .08f || q.note > .75f && q.note - q.second > .22f

        private fun ajuster(m: Modele, x: Float, y: Float, z: Float, pas: Float, zoom: Float): Prise {
            var p = Prise(x, y, z * G, m, 0f)
            for (e in if (zoom > 0) floatArrayOf(1 - zoom, 1f, 1 + zoom) else floatArrayOf(1f)) for (i in -1..1) for (j in -1..1) {
                val zz = z * e; val xx = x + i * pas + (z - zz) * G / 2; val yy = y + j * pas + (z - zz) * G / 2
                val n = note(m, xx, yy, zz); if (n > p.note) p = Prise(xx, yy, zz * G, m, n)
            }
            return p
        }

        private fun note(m: Modele, x: Float, y: Float, z: Float): Float {
            if (x < 0 || y < 0 || x + z * G > t.l || y + z * HAUT > ht) return 0f
            var e = 0f; var c = 0f; var a = 0f
            for (i in m.cases.indices) {
                val k = m.cases[i]; val xa = (x + k % G * z + .5f).toInt(); val xb = (x + (k % G + 1) * z + .5f).toInt(); val ya = (y + k / G * z + .5f).toInt() * w; val yb = min(ht, (y + (k / G + 1) * z + .5f).toInt()) * w
                val n = 1f / ((xb - xa) * (yb - ya) / w)
                val u = (r[yb + xb] - r[yb + xa] - r[ya + xb] + r[ya + xa]) * n; val o = (v[yb + xb] - v[yb + xa] - v[ya + xb] + v[ya + xa]) * n; val q = (b[yb + xb] - b[yb + xa] - b[ya + xb] + b[ya + xa]) * n
                e += u + o + q; c += u * u + o * o + q * q; a += m.r[i] * u + m.v[i] * o + m.b[i] * q
            }
            val d = c - e * e / (3f * m.cases.size)
            return if (d < 1200f * m.cases.size) 0f else a / sqrt(d)
        }
    }

    companion object {
        private const val G = 16
        private const val HAUT = 11
        private const val SAUT = 4
        private const val GARDES = 5
        var JOURNAL = false
        const val HEROS = 28000000
        val SIEGES = setOf(4000051, 4000052, 4000062, 4000075, 4000087, 4000091, 4000092, 4000135, 4000188)
    }
}
