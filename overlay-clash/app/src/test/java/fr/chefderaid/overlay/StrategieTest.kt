package fr.chefderaid.overlay

import org.junit.Assert.*
import org.junit.Test
import java.io.File
import kotlin.math.abs

class StrategieTest {
    private val m = Moteur(File("src/main/assets/data.json").readText())
    private val st = Stratege(m)
    private fun iso(a: Float, b: Float, t: Batiment) = Repere(t, 640 + (a - b) * 220, 330 + (a + b) * 165, 1f)
    private val reperes = listOf(-1f, -.5f, 0f, .5f, 1f).flatMap { listOf(iso(it, -1f, Batiment.AUTRE), iso(it, 1f, Batiment.AUTRE), iso(-1f, it, Batiment.AUTRE), iso(1f, it, Batiment.AUTRE)) } +
        listOf(iso(.1f, 0f, Batiment.HDV), iso(-.6f, -.5f, Batiment.DA), iso(-.6f, .1f, Batiment.DA), iso(-.5f, .6f, Batiment.DA), iso(.6f, .5f, Batiment.DA),
            iso(.5f, -.3f, Batiment.INFERNO), iso(.4f, .3f, Batiment.INFERNO), iso(0f, -.4f, Batiment.MONOLITHE), iso(.3f, 0f, Batiment.AIGLE))
    private val carte = Carte.de(reperes)!!
    private val dragons = listOf(Carton(4000008, 15), Carton(4000005, 8), Carton(4000062, 1), Carton(28000001, 1), Carton(28000000, 1), Carton(28000004, 1), Carton(26000002, 3), Carton(26000005, 5))
    private val golems = listOf(Carton(4000013, 2), Carton(4000012, 14), Carton(4000004, 8), Carton(4000007, 4), Carton(28000000, 1), Carton(28000001, 1), Carton(28000002, 1), Carton(4000051, 1),
        Carton(26000001, 2), Carton(26000002, 2), Carton(26000003, 1), Carton(26000005, 2), Carton(26000009, 1))

    @Test fun `trois plans par des cotes differents`() {
        for (a in listOf(dragons, golems)) {
            val p = st.proposer(carte, a, 14, null)
            assertEquals(3, p.size); assertEquals(3, p.map { it.cote }.distinct().size); assertEquals(3, p.map { it.nom }.distinct().size)
        }
        assertTrue(st.aerien(dragons)); assertFalse(st.aerien(golems))
        // Le premier plan croise au moins autant de défenses aériennes que les autres.
        val n = st.proposer(carte, dragons, 14, null).map { p -> Regex("(\\d) défenses? aérienne").find(p.raison)?.groupValues?.get(1)?.toInt() ?: 0 }
        assertTrue("$n", n[0] >= 2 && n[0] == n.max())
    }

    @Test fun `chaque troupe sert une fois et une seule`() {
        for (a in listOf(dragons, golems)) for (p in st.proposer(carte, a, 14, null)) {
            val t = p.etapes.joinToString(" ") { it.texte }
            for (c in a.filter { it.id < 26000000 || it.id >= Barre.HEROS }) {
                val nom = m.nom(c.id)
                if (c.id >= Barre.HEROS || c.id in Barre.SIEGES) assertEquals("$nom dans $t", 1, Regex(Regex.escape(nom)).findAll(t).count())
                else assertEquals("$nom dans $t", c.n, Regex("(\\d+) × ${Regex.escape(nom)}").findAll(t).sumOf { it.groupValues[1].toInt() })
            }
        }
    }

    @Test fun `les foudres suffisantes visent les defenses aeriennes`() {
        val f = m.foudresParDefense(13, null)
        val p = st.proposer(carte, listOf(Carton(4000059, 8), Carton(26000000, f * 2 + 1)), 13, null)[0].etapes[0]
        assertEquals("Foudre", p.titre); assertEquals(2, p.dessins.size); assertTrue(p.texte, "reste 1" in p.texte)
        val g = reperes.filter { it.b == Batiment.DA }
        assertTrue(p.dessins.all { z -> z is Zone && g.any { abs(it.x - z.x) < 1 && abs(it.y - z.y) < 1 } })
    }

    @Test fun `armees minuscules ou incompletes`() {
        assertTrue(st.proposer(carte, emptyList(), 1, null).isEmpty())
        assertTrue(st.proposer(carte, listOf(Carton(26000002, 3), Carton(4000051, 1)), 14, null).isEmpty())
        for (u in m.unites.keys.filter { it < 26000000 && it !in Barre.SIEGES }) for (n in listOf(null, 1, 5))
            for (p in st.proposer(carte, listOf(Carton(u, n), Carton(26000005, null)), 9, null)) for (e in p.etapes) {
                assertTrue(e.titre, e.texte.length > 10); assertFalse(e.texte, "null" in e.texte || "  " in e.texte || "Pose pour" in e.texte)
                for (z in e.dessins) if (z is Zone) assertTrue(z.x in 0f..1280f && z.y in 0f..720f)
            }
    }

    @Test fun `retrouve le village apres un deplacement et un zoom`() {
        val v = reperes.filter { it.b != Batiment.AUTRE }.drop(2).map { Repere(it.b, it.x * 1.4f - 200, it.y * 1.4f + 60, 1f) }
        val q = carte.recaler(v)!!
        assertEquals(1.4f, q.k, .03f); assertEquals(640 * 1.4f - 200, q.x(640f), 6f); assertEquals(330 * 1.4f + 60, q.y(330f), 6f)
        assertTrue(carte.recaler(reperes)!!.proche(Recalage(1f, 0f, 0f)))
        assertNull(carte.recaler(v.take(2)))
    }

    @Test fun `additionne armee et chateau`() {
        assertEquals(listOf(Carton(26000005, 7), Carton(28000000, 1), Carton(4000008, null)), listOf(Carton(26000005, 5), Carton(28000000, 1), Carton(26000005, 2), Carton(4000008, null)).regrouper())
    }
}
