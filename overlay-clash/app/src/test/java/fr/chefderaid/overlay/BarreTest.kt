package fr.chefderaid.overlay

import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

/** Essai sur des captures gardées hors du dépôt : CAPTURES=/dossier, et BARRES=/dossier pour des barres dont le nom donne la réponse. */
class BarreTest {
    private val modeles = File("src/main/assets/barre.bin").readBytes()
    private val lecture = Lecture(File("src/main/assets/chiffres.txt").readText())
    private val m = Moteur(File("src/main/assets/data.json").readText())

    @Test fun `lit la barre des captures`() {
        val d = System.getenv("CAPTURES"); assumeTrue(d != null)
        for (f in File(d!!).listFiles()!!.filter { it.extension == "ppm" && "end" !in it.name }.sorted()) {
            val t = trame(f); val a = System.nanoTime(); val b = Barre(modeles); val r = b.lire(t, lecture.nombresBarre(t)); val ms = (System.nanoTime() - a) / 1000000
            Barre.JOURNAL = System.getenv("JOURNAL") != null; val a2 = System.nanoTime(); val r2 = b.lire(t, lecture.nombresBarre(t)); Barre.JOURNAL = false
            if (r2 != r) println("BARRE relue autrement : $r2")
            println("BARRE ${f.name.take(26)} ${ms}ms puis ${(System.nanoTime() - a2) / 1000000}ms " + r.joinToString { "${it.n} ${m.nom(it.id)}" })
        }
    }

    @Test fun `propose des strategies sur les captures`() {
        val d = System.getenv("PLANS"); assumeTrue(d != null)
        val v = Detecteur(File("src/main/assets/village.onnx").readBytes()); val st = Stratege(m)
        for (f in File(d!!).listFiles()!!.filter { it.extension == "ppm" }.sorted()) {
            val t = trame(f); val a = Barre(modeles).lire(t, lecture.nombresBarre(t)); val c = Carte.de(v.voir(t)) ?: continue
            val h = if ("scouting" in f.name) 17 else 13
            for ((i, s) in st.proposer(c, a, h, null).withIndex()) {
                println("PLAN ${f.name}|$i|${s.nom}|${s.cote}|${s.raison}")
                for ((k, e) in s.etapes.withIndex()) println("PLAN ${f.name}|$i|$k|${e.titre}|${e.texte}|" + e.dessins.joinToString(";") { z -> when (z) {
                    is Pose -> "P ${z.x} ${z.y}"; is Zone -> "Z ${z.x} ${z.y} ${z.r} ${z.nature}"
                    is Front -> "F " + z.points.joinToString(" ") { "${it.first} ${it.second}" }; is Trajet -> "T " + z.points.joinToString(" ") { "${it.first} ${it.second}" } } })
            }
        }
    }

    @Test fun `reconnait toutes les unites`() {
        val d = System.getenv("BARRES"); assumeTrue(d != null)
        var bon = 0; var total = 0; var trop = 0
        for (f in File(d!!).listFiles()!!.filter { it.extension == "ppm" }.sorted()) {
            val v = f.nameWithoutExtension.substringAfter('_').split('-').map { it.toInt() }; val t = trame(f)
            val r = Barre(modeles).lire(t, emptyList()).map { it.id }
            bon += v.count { it in r }; total += v.size; trop += r.count { it !in v }
            if (r != v) println("SYN ${f.name.take(2)} manque ${(v - r.toSet()).map { "$it ${m.nom(it)}" }} en trop ${(r - v.toSet()).map { "$it ${m.nom(it)}" }}")
        }
        println("SYN TOTAL $bon / $total, en trop $trop")
    }
}
