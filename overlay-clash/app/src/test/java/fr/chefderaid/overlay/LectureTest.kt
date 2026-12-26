package fr.chefderaid.overlay

import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File

/** Image PPM binaire (P6). */
fun trame(f: File): Trame {
    val o = f.readBytes(); var i = 0; val n = ArrayList<Int>()
    i = 2
    while (n.size < 3) { while (o[i].toInt().toChar().isWhitespace()) i++; var s = 0; while (!o[i].toInt().toChar().isWhitespace()) s = s * 10 + (o[i++] - 48); n += s }
    i++
    fun v(k: Int) = o[i + k].toInt() and 255
    return Trame(IntArray(n[0] * n[1]) { k -> (v(k * 3) shl 16) or (v(k * 3 + 1) shl 8) or v(k * 3 + 2) }, n[0], n[1])
}

/** Essai sur de vraies captures, gardées hors du dépôt : CAPTURES=/dossier */
class CapturesTest {
    @Test fun `lit les captures`() {
        val d = System.getenv("CAPTURES"); assumeTrue(d != null)
        val l = Lecture(File("src/main/assets/chiffres.txt").readText())
        val d2 = Detecteur(File("src/main/assets/village.onnx").readBytes())
        for (f in File(d!!).listFiles()!!.filter { it.extension == "ppm" }.sorted()) {
            val t = trame(f); val a = System.nanoTime(); val r = l.lire(t)
            println("LU ${f.name} $r ${(System.nanoTime() - a) / 1000000}ms")
            val b = System.nanoTime(); val c = Carte.de(d2.voir(t)); val ms = (System.nanoTime() - b) / 1000000
            println("VU ${f.name} ${ms}ms " + if (c == null) "rien" else "${c.resume} ${c.base} | air ${c.attaque(true).run { "$cote $raison" }} | sol ${c.attaque(false).run { "$cote $raison" }}")
        }
    }
}
