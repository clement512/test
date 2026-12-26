package fr.chefderaid.overlay

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/** Une image de l'écran, pixels 0xRRVVBB ligne par ligne. */
class Trame(val pixels: IntArray, val l: Int, val h: Int)

/** Un « x15 » de la barre d'armée et sa place dans l'image. [n] est null si ses chiffres sont illisibles, [h] est la hauteur des chiffres. */
class Nombre(val x0: Int, val x1: Int, val y0: Int, val h: Int, val n: Int?)

/** Ce qui est écrit à l'écran pendant une attaque. Une valeur null n'a pas été vue. */
data class Affichage(val secondes: Int?, val pourcent: Int?, val restes: List<Int>)

/**
 * Lit les chiffres du jeu. Ils sont toujours blancs, cernés de noir, dans la même police :
 * chaque caractère forme donc une tache blanche isolée, comparée à des modèles.
 */
class Lecture(modeles: String) {
    private class Modele(val c: Char, val ratio: Float, val g: FloatArray)
    private val modeles = modeles.lines().filter { it.length > 190 }.map { s ->
        val p = s.split(' '); Modele(p[0][0], p[1].toFloat(), FloatArray(N) { i -> (p[2][i] - '0') / 9f })
    }

    private class Tache(val x0: Int, val y0: Int, val x1: Int, val y1: Int, val c: Char, /** Le chiffre le plus proche, même si une lettre l'est davantage. */ val chiffre: Char) {
        val h get() = y1 - y0; val l get() = x1 - x0
    }

    fun lire(t: Trame) = Affichage(chrono(t), pourcent(t), restes(t))

    /** Chrono en haut au centre : « 30s » ou « 2min 30s », quelle que soit la langue. */
    fun chrono(t: Trame): Int? = lignes(t, .36f, 0f, .64f, .17f).mapNotNull { li ->
        val n = nombres(li)
        val total = when (n.size) { 1 -> n[0]; 2 -> if (n[0] in 1..5) n[0] * 60 + n[1] else return@mapNotNull null; else -> return@mapNotNull null }
        // L'unité suit toujours le nombre : sans lettre, ce n'est pas le chrono.
        if (n.last() > 59 || li.last().c.isDigit() || !li.first().c.isDigit()) null else total to li.maxOf { it.h }
    }.maxByOrNull { it.second }?.first

    /** Dégâts en bas à droite : « 22% », « 22 % » ou « %22 ». */
    fun pourcent(t: Trame): Int? = lignes(t, .72f, .5f, 1f, .95f).firstNotNullOfOrNull { li ->
        val i = li.indexOfFirst { it.c == '%' }
        if (i < 0) null else nombres(li).singleOrNull()?.takeIf { it <= 100 && li.size <= 5 }
    }

    /** Nombres « x15 » encore blancs dans la barre d'armée. */
    fun restes(t: Trame): List<Int> = nombresBarre(t).mapNotNull { it.n }

    /** Les mêmes, avec leur place. La barre peut avoir deux rangées et occuper le tiers bas de l'écran. */
    fun nombresBarre(t: Trame): List<Nombre> = lignes(t, 0f, .58f, 1f, 1f).flatMap { li ->
        buildList {
            var i = 0
            while (i < li.size) {
                if (li[i].c == 'x') {
                    // Après un « x » collé, il n'y a que des chiffres. Un seul signe illisible et le nombre entier est ignoré.
                    val d = ArrayList<Tache>(); for (n in li.drop(i + 1)) if (n.x0 - (d.lastOrNull() ?: li[i]).x1 <= li[i].h * .4f) d += n else break
                    if (d.size in 1..3) {
                        val n = if (d.all { it.chiffre.isDigit() }) d.joinToString("") { it.chiffre.toString() }.toInt() else null
                        if (n != 0) add(Nombre(li[i].x0, d.last().x1, (.58f * t.h).toInt() + d.minOf { it.y0 }, d.maxOf { it.h }, n))
                    }
                    i += d.size
                }
                i++
            }
        }
    }.sortedBy { it.x0 }

    /** Relit de près le nombre d'une carte dont on connaît la place ([x], [y], largeur [c] du portrait), avec plusieurs seuils de blanc. */
    fun nombreDe(t: Trame, x: Float, y: Float, c: Float): Int? {
        val x0 = (x + c * .2f).toInt().coerceIn(0, t.l - 1); val x1 = (x + c * 1.1f).toInt().coerceIn(x0, t.l); val y0 = (y - c * .55f).toInt().coerceIn(0, t.h - 1); val y1 = (y + c * .02f).toInt().coerceIn(y0, t.h)
        val l = (x1 - x0) * ZOOM; val h = (y1 - y0) * ZOOM; if (l < 12 || h < 12) return null
        // Agrandi trois fois : deux chiffres qui se touchent presque restent séparés.
        val blanc = IntArray(l * h) { i ->
            val u = ((i % l + .5f) / ZOOM - .5f).coerceIn(0f, x1 - x0 - 1.001f); val v = ((i / l + .5f) / ZOOM - .5f).coerceIn(0f, y1 - y0 - 1.001f); val a = u.toInt(); val b = v.toInt(); val p = u - a; val q = v - b
            fun g(dx: Int, dy: Int) = t.pixels[(y0 + b + dy).coerceAtMost(t.h - 1) * t.l + (x0 + a + dx).coerceAtMost(t.l - 1)].let { min(it shr 16 and 255, min(it shr 8 and 255, it and 255)) }
            ((g(0, 0) * (1 - p) + g(1, 0) * p) * (1 - q) + (g(0, 1) * (1 - p) + g(1, 1) * p) * q).toInt()
        }
        val lus = SEUILS.map { s ->
            val m = BooleanArray(l * h) { blanc[it] > s }
            val r = taches(m, l, h, 0, (c * ZOOM * .1f).toInt(), (c * ZOOM * .3f).toInt()).sortedBy { it.x0 }
            val fin = r.lastOrNull { it.x1 < l - 1 } ?: return@map null
            val li = r.filter { abs(it.y1 - fin.y1) <= fin.h * .2f && it.h > fin.h * .6f }.takeLast(4)
            val i = li.indexOfLast { it.c == 'x' }; val d = li.drop(i + 1)
            if (i < 0 || d.size !in 1..3 || d.any { !it.chiffre.isDigit() } || d.zipWithNext().any { (a, b) -> b.x0 - a.x1 > a.h * .4f } || d[0].x0 - li[i].x1 > fin.h * .4f) null else d.joinToString("") { it.chiffre.toString() }.toInt()
        }
        // Une seule réponse possible, sinon le joueur verra « ? » et corrigera.
        return lus.filterNotNull().distinct().singleOrNull()
    }

    private fun nombres(li: List<Tache>): List<Int> {
        val r = ArrayList<Int>(); var s = ""
        for (t in li) if (t.c.isDigit()) s += t.c else if (s.isNotEmpty()) { r += s.take(4).toInt(); s = "" }
        if (s.isNotEmpty()) r += s.take(4).toInt()
        return r
    }

    private fun lignes(t: Trame, a: Float, b: Float, c: Float, d: Float): List<List<Tache>> {
        val x0 = (a * t.l).toInt(); val y0 = (b * t.h).toInt(); val l = (c * t.l).toInt() - x0; val h = (d * t.h).toInt() - y0
        val m = BooleanArray(l * h) { i ->
            val p = t.pixels[(y0 + i / l) * t.l + x0 + i % l]
            min(p shr 16 and 255, min(p shr 8 and 255, p and 255)) > SEUIL
        }
        val restantes = taches(m, l, h, t.h).sortedBy { it.x0 }.toMutableList()
        val r = ArrayList<List<Tache>>()
        while (restantes.isNotEmpty()) {
            val li = arrayListOf(restantes.removeAt(0))
            val it = restantes.iterator()
            while (it.hasNext()) {
                val n = it.next(); val p = li.last(); val haut = max(n.h, p.h)
                // Même ligne : bas alignés, tailles proches (les lettres sont un peu plus petites), pas trop loin.
                if (abs(n.y1 - p.y1) <= haut * .22f + 1 && min(n.h, p.h) > haut * .6f && n.x0 - p.x1 in -2..(haut * 1.1f).toInt()) { li += n; it.remove() }
            }
            r += decider(li)
        }
        return r
    }

    /** Un chiffre a toute la hauteur de sa ligne : cela évite de prendre un « s » pour un 5. */
    private fun decider(li: List<Tache>): List<Tache> {
        val haut = li.filter { it.c.isDigit() }.maxOfOrNull { it.h } ?: return li
        return li.map { if (it.c.isDigit() && it.h < haut * .87f - .5f) Tache(it.x0, it.y0, it.x1, it.y1, '?', it.chiffre) else it }
    }

    private fun taches(m: BooleanArray, l: Int, h: Int, ecran: Int, hMin: Int = max(7, ecran / 110), hMax: Int = ecran / 11): List<Tache> {
        val vu = BooleanArray(m.size); val pile = IntArray(m.size); val r = ArrayList<Tache>()
        for (dep in m.indices) if (m[dep] && !vu[dep]) {
            var n = 0; pile[n++] = dep; vu[dep] = true; var i = 0
            var a = l; var b = h; var c = 0; var d = 0
            while (i < n) {
                val p = pile[i++]; val x = p % l; val y = p / l
                a = min(a, x); c = max(c, x); b = min(b, y); d = max(d, y)
                for (dy in -1..1) for (dx in -1..1) {
                    val u = x + dx; val v = y + dy
                    if (u in 0 until l && v in 0 until h) { val q = v * l + u; if (m[q] && !vu[q]) { vu[q] = true; pile[n++] = q } }
                }
            }
            val tl = c - a + 1; val th = d - b + 1
            if (th !in hMin..hMax || tl > th * 1.7f || tl < 2) continue
            val (signe, chiffre) = reconnaitre(pile, n, l, a, b, tl, th)
            r += Tache(a, b, c + 1, d + 1, signe, chiffre)
        }
        return r
    }

    private fun reconnaitre(pile: IntArray, n: Int, l: Int, x0: Int, y0: Int, tl: Int, th: Int): Pair<Char, Char> {
        val plein = BooleanArray(tl * th); for (i in 0 until n) plein[(pile[i] / l - y0) * tl + pile[i] % l - x0] = true
        val g = FloatArray(N)
        for (j in 0 until GH) for (i in 0 until GL) { // couverture de chaque case, échantillonnée 3 x 3
            var s = 0
            for (v in 0..2) for (u in 0..2) if (plein[((j + (v + .5f) / 3) / GH * th).toInt() * tl + ((i + (u + .5f) / 3) / GL * tl).toInt()]) s++
            g[j * GL + i] = s / 9f
        }
        var mieux = '?'; var ecart = LIMITE; var chiffre = '?'; var ecartC = LIMITE; val ratio = tl.toFloat() / th
        for (m in modeles) {
            var e = abs(ratio - m.ratio) * .25f
            for (i in 0 until N) e += abs(g[i] - m.g[i]) / N
            if (e < ecart) { ecart = e; mieux = m.c }
            if (e < ecartC && m.c.isDigit()) { ecartC = e; chiffre = m.c }
        }
        return (if (mieux == 'X') 'x' else mieux) to chiffre
    }

    private companion object {
        const val GL = 12; const val GH = 16; const val N = GL * GH
        const val SEUIL = 214
        const val ZOOM = 3
        val SEUILS = intArrayOf(150, 175, 200, 225)
        const val LIMITE = .30f
    }
}
