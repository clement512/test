package fr.chefderaid.overlay

import org.junit.Assert.*
import org.junit.Test
import java.io.File

class MoteurTest {
    private val m = Moteur(File("src/main/assets/data.json").readText())
    private fun village(hdv: Int, saufs: Map<Int, Int> = emptyMap()) =
        Village(hdv, m.unites.keys.associateWith { m.max(it, hdv) } + saufs)

    @Test fun `chaque HDV et chaque mode a au moins une armee`() {
        for (h in 1..19) {
            assertTrue("HDV $h guerre", h == 1 || m.conseiller(h, null, Contexte('g')).isNotEmpty())
            assertTrue("HDV $h butin", m.conseiller(h, null, Contexte('b')).isNotEmpty())
        }
    }

    @Test fun `aucun manque pour un village au maximum`() {
        for (h in 1..19) for (a in m.armees.filter { it.hdv == h }) {
            val c = m.noter(a, village(h), Contexte())
            assertEquals("HDV $h ${a.plan.nom}", emptyList<String>(), c.manques)
            assertEquals(emptySet<Int>(), c.equipementsManquants)
            assertEquals(100, c.niveauTroupes)
        }
    }

    @Test fun `des dragons faibles font reculer l'armee de dragons`() {
        val plein = m.conseiller(12, village(12), Contexte()).first().armee.plan.cle
        assertEquals("zap_dragons", plein)
        val faible = m.conseiller(12, village(12, mapOf(4000008 to 2, 4000005 to 2)), Contexte())
        assertNotEquals("zap_dragons", faible.first().armee.plan.cle)
    }

    @Test fun `une troupe absente est signalee`() {
        val c = m.conseiller(17, village(17, mapOf(4000132 to 0)), Contexte()).first { it.armee.plan.cle == "cyclopes" }
        assertEquals(listOf("Cyclope"), c.manques)
    }

    @Test fun `super troupe selon le niveau de la troupe de base`() {
        val c = m.noter(m.armees.first { it.hdv == 11 && it.plan.cle == "zap_sorcieres" }, village(11, mapOf(4000004 to 3)), Contexte())
        assertTrue(c.manques.single().startsWith("Super sapeur (Sapeur niv."))
    }

    @Test fun `la description du village change le classement`() {
        fun rang(base: String) = m.conseiller(15, null, Contexte('g', setOf(base))).indexOfFirst { it.armee.plan.cle == "cr_dragons" }
        assertTrue(rang("da_bord") < rang("da_centre"))
    }

    @Test fun `liens d'armee`() {
        val a = m.armees.first { it.hdv == 18 && it.plan.cle == "duc_hydre" }
        assertEquals(
            "https://link.clashofclans.com/fr?action=CopyArmy&army=h7p10e59_52-1p9e17_48-2p16e4_24-6p11e49_43i2x65-1x5d1x98-1x17-1x120" +
                "u8x65-3x63-1x17-7x57-1x23-1x6-3x1-2x10-1x188s6x35-2x120-2x5-1x9", m.lien(a, true),
        )
        val motif = Regex("https://link\\.clashofclans\\.com/fr\\?action=CopyArmy&army=(h\\d+(p\\d+)?(e\\d+(_\\d+)*)?(-\\d+(p\\d+)?(e\\d+(_\\d+)*)?)*)?(i\\d+x\\d+(-\\d+x\\d+)*)?(d\\d+x\\d+(-\\d+x\\d+)*)?u\\d+x\\d+(-\\d+x\\d+)*(s\\d+x\\d+(-\\d+x\\d+)*)?")
        for (x in m.armees) for (b in listOf(true, false)) assertTrue(m.lien(x, b), motif.matches(m.lien(x, b)))
    }

    @Test fun `lecture d'un export du jeu`() {
        val v = Moteur.lireExport("""{"tag":"#X","buildings":[{"data":1000001,"lvl":14,"cnt":1},{"data":1000012,"lvl":3}],"units":[{"data":4000008,"lvl":7,"timer":12}],"heroes":[{"data":28000000,"lvl":60}],"units2":[{"data":4000008,"lvl":20}]}""")!!
        assertEquals(14, v.hdv); assertEquals(7, v.niveaux[4000008]); assertEquals(60, v.niveaux[28000000])
        for (t in listOf("", "bonjour", "{}", "[1]", """{"buildings":[]}""", """{"buildings":[{"data":1000001,"lvl":42}]}""")) assertNull(t, Moteur.lireExport(t))
    }

    @Test fun `foudres coherentes et aucune balise restante`() {
        for (h in 7..14) assertTrue("HDV $h : ${m.foudresParDefense(h, null)}", m.foudresParDefense(h, null) in 2..5)
        for (a in m.armees) for ((_, t) in m.etapes(a, null)) assertFalse(t, '{' in t)
    }

    @Test fun `ameliorations triees et sous le maximum`() {
        val v = village(13, mapOf(28000001 to 20, 4000007 to 1))
        val r = m.ameliorations(m.conseiller(13, v, Contexte()), v)
        assertTrue(r.isNotEmpty() && r.all { (_, n, max) -> n < max })
    }
}
