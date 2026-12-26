package fr.chefderaid.overlay

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.random.Random

class PisteurTest {
    /** Un décor quelconque mais détaillé, comme un village vu de haut. */
    private fun decor(graine: Int, l: Int = 1280, h: Int = 576): Trame {
        val r = Random(graine); val p = IntArray(l * h) { 0x4C7A2E }
        repeat(1100) {
            val x0 = r.nextInt(l); val y0 = r.nextInt(h); val a = r.nextInt(8, 34); val b = r.nextInt(6, 28); val c = r.nextInt(0x1000000)
            for (y in y0 until (y0 + b).coerceAtMost(h)) for (x in x0 until (x0 + a).coerceAtMost(l)) p[y * l + x] = c
        }
        return Trame(p, l, h)
    }

    /** Ce que montrerait l'écran après le geste : village déplacé et zoomé, bandeaux fixes, un peu d'agitation. */
    private fun vue(t: Trame, k: Float, dx: Float, dy: Float, r: Random): Trame {
        val p = IntArray(t.l * t.h) { i ->
            val x = i % t.l; val y = i / t.l
            if (y < t.h * .1f || y > t.h * .78f) t.pixels[i] else {
                val u = ((x - dx) / k).toInt(); val v = ((y - dy) / k).toInt()
                if (u in 0 until t.l && v in (t.h * .1f).toInt() until (t.h * .78f).toInt()) t.pixels[v * t.l + u] else {
                    // Autour du village, le jeu montre une forêt : plus sombre, mais pleine de détails.
                    val a = Math.floorMod(u, t.l); val b = (t.h * .1f).toInt() + Math.floorMod(v, (t.h * .6f).toInt()); t.pixels[b * t.l + a] shr 1 and 0x7F7F7F
                }
            }
        }
        // Troupes et effets qui bougent seuls.
        repeat(25) { val x0 = r.nextInt(t.l - 40); val y0 = r.nextInt((t.h * .6f).toInt()) + t.h / 8; val c = r.nextInt(0x1000000); for (y in y0 until y0 + 18) for (x in x0 until x0 + 22) p[y * t.l + x] = c }
        return Trame(p, t.l, t.h)
    }

    /** Nos ronds et nos traits, vus dans la capture là où le suivi précédent les a mis, et notre carte fixe en haut à gauche. */
    private fun dessiner(t: Trame, q: Recalage) {
        fun point(x: Float, y: Float, c: Int, e: Int) { for (b in -e..e) for (a in -e..e) { val u = x.toInt() + a; val v = y.toInt() + b; if (u in 0 until t.l && v in 0 until t.h) t.pixels[v * t.l + u] = c } }
        for (n in 0 until 14) { val x = 250f + n * 61 % 780; val y = t.h * (.2f + n * 37 % 50 / 100f)
            for (a in 0 until 90) { val w = a * .0698f; point(q.x(x + 30 * kotlin.math.cos(w)), q.y(y + 30 * kotlin.math.sin(w)), 0xF5C542, 2) } }
        for (a in 0..300) { point(q.x(300f + a * 2), q.y(t.h * .7f - a * t.h * .0014f), 0xF4F1E8, 3); point(q.x(260f + a * 1.2f), q.y(t.h * .45f + a * t.h * .0009f), 0xF5C542, 3) }
        for (y in 10 until t.h / 3) for (x in 10 until 400) t.pixels[y * t.l + x] = 0x1B2433 + (x / 9 + y / 14) % 3 * 0x303030
    }

    /** Suit un geste de [n] images, renvoie l'erreur en pixels de chaque image, vers le milieu du village. */
    private fun geste(t: Trame, graine: Int, n: Int = 24): List<Float> {
        val r = Random(graine); val carte = intArrayOf(8, 8, 402, t.h / 3 + 2); val p = Pisteur(t, carte); var retard = p.position; var k = 1f; var dx = 0f; var dy = 0f; var vx = 0f; var vy = 0f; var vz = 1f; val e = ArrayList<Float>()
        for (i in 0 until n) {
            if (i % 6 == 0) { vx = r.nextInt(-90, 91).toFloat(); vy = r.nextInt(-50, 51).toFloat(); vz = 1 + r.nextInt(-6, 9) / 100f }
            if (i % 6 >= 4) { vx = 0f; vy = 0f; vz = 1f }
            val z = (k * vz).coerceIn(.85f, 2.2f) / k; k *= z
            dx = (640 + (dx - 640) * z + vx).coerceIn(640 - 900 * k, 640 - 380 * k); dy = (t.h / 2 + (dy - t.h / 2) * z + vy).coerceIn(t.h * (.45f - .62f * k), t.h * (.45f - .28f * k))
            val image = vue(t, k, dx, dy, r); dessiner(image, retard); retard = p.position
            assertTrue("perdu, geste $graine image $i : ${e.map { it.toInt() }}", p.suivre(image, carte))
            // Au milieu de ce que montre l'écran.
            val u = (640 - dx) / k; val v = (t.h * .45f - dy) / k
            e += hypot(p.position.x(u) - 640f, p.position.y(v) - t.h * .45f)
        }
        return e
    }

    @Test fun `suit un geste rapide`() {
        for (g in 1..4) { val e = geste(decor(g), g); assertTrue("geste $g : ${e.map { it.toInt() }}", e.last() < 14 && e.sorted()[e.size * 8 / 10] < 14) }
    }

    @Test fun `ne bouge pas sans geste`() {
        val t = decor(9); val r = Random(3); val p = Pisteur(t)
        repeat(5) { p.suivre(vue(t, 1f, 0f, 0f, r)); assertFalse(p.bouge); assertTrue(abs(p.position.x(640f) - 640) < 3 && abs(p.position.k - 1) < .01f) }
    }

    @Test fun `voit que le village a change`() {
        val p = Pisteur(decor(1)); val autre = decor(2); val r = Random(1)
        assertTrue((1..8).any { !p.suivre(vue(autre, 1f, 0f, 0f, r)) })
    }

    /** Sur de vraies captures gardées hors du dépôt : GESTES=/dossier */
    @Test fun `suit les captures`() {
        val d = System.getenv("GESTES"); assumeTrue(d != null)
        val tout = File(d!!).listFiles()!!.filter { it.extension == "ppm" }.sorted().parallelStream().map { f ->
            val e = geste(trame(f), f.name.hashCode()); println("GESTE ${f.name.take(20)} " + e.joinToString(" ") { "%.0f".format(it) }); e
        }.toList().flatten().sorted()
        println("GESTE TOTAL ${tout.size} images, médiane ${tout[tout.size / 2]}, 90 % ${tout[tout.size * 9 / 10]}, plus de 20 px : ${tout.count { it > 20 }}")
        val villages = File(d).listFiles()!!.filter { it.extension == "ppm" }.sorted().map { trame(it) }; val r2 = Random(5); var vus = 0; var paires = 0
        for ((i, a) in villages.withIndex()) for (b in villages.drop(i + 1)) if (a.h == b.h) { paires++; val c = intArrayOf(8, 8, 402, a.h / 3 + 2); val q = Pisteur(a, c)
            // Nos repères sont encore dessinés sur l'ancien village quand le nouveau arrive.
            val avec = vue(a, 1f, 0f, 0f, r2); dessiner(avec, q.position); q.suivre(avec, c); q.caler(avec, q.position, c)
            if ((1..6).any { val n = vue(b, 1f, 0f, 0f, r2); dessiner(n, q.position); !q.suivre(n, c) }) vus++ }
        println("GESTE changement de village vu : $vus / $paires")
        val t = trame(File(d).listFiles()!!.first { it.extension == "ppm" }); val r = Random(1); val vues = List(12) { vue(t, 1f, it * 8f, 0f, r) }
        val p = Pisteur(t); var s = 0L; for ((i, v) in vues.withIndex()) { val a = System.nanoTime(); p.suivre(v); if (i > 3) s += System.nanoTime() - a }
        println("GESTE temps ${s / 8000000} ms par image, cherche partout " + run { val q = Pisteur(t); val v = vue(t, 1.3f, -400f, -100f, r); val a = System.nanoTime(); q.suivre(v); (System.nanoTime() - a) / 1000000 } + " ms")
    }
}

/** Le vrai détecteur, sur de vraies captures déplacées et zoomées : GESTES=/dossier */
class RecalageTest {
    @Test fun `retrouve le village avec le vrai detecteur`() {
        val dossier = System.getenv("GESTES"); assumeTrue(dossier != null)
        val d = Detecteur(File("src/main/assets/village.onnx").readBytes()); val e = ArrayList<Float>(); var rien = 0
        for (f in File(dossier!!).listFiles()!!.filter { it.extension == "ppm" }.sorted().filterIndexed { i, _ -> i % 3 == 0 }) {
            val t = trame(f); val c = Carte.de(d.voir(t)) ?: continue; val cx = 640f; val cy = t.h * .45f
            for ((k, dx, dy) in listOf(Triple(1f, 60f, 30f), Triple(1f, -150f, 60f), Triple(1.3f, 40f, -40f), Triple(1.7f, -100f, 50f), Triple(2.2f, 0f, 0f))) {
                val q = Recalage(k, cx - k * cx + dx, cy - k * cy + dy)
                val v = Trame(IntArray(t.l * t.h) { i -> val x = i % t.l; val y = i / t.l; val a = ((x - q.x(0f)) / k).toInt(); val b = ((y - q.y(0f)) / k).toInt()
                    if (y < t.h * .1f || y > t.h * .8f) t.pixels[i] else if (a in 0 until t.l && b in (t.h * .1f).toInt() until (t.h * .8f).toInt()) t.pixels[b * t.l + a] else 0x304020 }, t.l, t.h)
                val r = c.recaler(d.voir(v))
                if (r == null) { rien++; println("RECALE ${f.name.take(16)} x$k : pas retrouvé") } else { val u = (cx - q.x(0f)) / k; val w = (cy - q.y(0f)) / k; e += hypot(r.x(u) - cx, r.y(w) - cy); println("RECALE ${f.name.take(16)} x$k : %.1f px".format(e.last())) }
            }
        }
        println("RECALE TOTAL ${e.size} retrouvés, $rien non ; erreur max ${e.max()}")
    }
}
