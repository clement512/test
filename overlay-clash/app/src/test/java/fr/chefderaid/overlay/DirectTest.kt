package fr.chefderaid.overlay

import org.junit.Assert.*
import org.junit.Test

class DirectTest {
    private fun lu(s: Int?, p: Int? = null, vararg r: Int) = Affichage(s, p, r.toList())

    @Test fun `une attaque complete passe par le reperage puis le combat`() {
        val s = Suivi()
        assertFalse(s.avancer(lu(30))); assertTrue(s.avancer(lu(30))); assertEquals(Phase.REPERAGE, s.phase)
        s.avancer(lu(178, 0)); assertTrue(s.avancer(lu(178, 0))); assertEquals(Phase.COMBAT, s.phase)
        s.avancer(lu(150, 12, 3)); assertEquals(12, s.pourcent); assertEquals(listOf(3), s.restes)
        repeat(4) { assertFalse(s.avancer(lu(null))) }
        assertTrue(s.avancer(lu(null))); assertEquals(Phase.AUCUNE, s.phase)
    }

    @Test fun `la fin de combat n'est pas prise pour un reperage`() {
        val s = Suivi(); repeat(2) { s.avancer(lu(70, 40)) }
        for (t in 60 downTo 20) s.avancer(lu(t))
        assertEquals(Phase.COMBAT, s.phase); assertEquals(20, s.secondes)
    }

    @Test fun `un nouveau village relance le reperage`() {
        val s = Suivi(); repeat(2) { s.avancer(lu(20, 90)) }
        s.avancer(lu(30)); assertTrue(s.avancer(lu(29))); assertEquals(Phase.REPERAGE, s.phase); assertEquals(0, s.pourcent)
    }

    @Test fun `une mauvaise lecture des degats est ignoree`() {
        val s = Suivi(); repeat(2) { s.avancer(lu(170, 20)) }; s.avancer(lu(169, 20))
        s.avancer(lu(168, 2)); assertEquals(20, s.pourcent)
        s.avancer(lu(167, 88)); assertEquals(20, s.pourcent)
        s.avancer(lu(166, 24)); assertEquals(24, s.pourcent)
    }

    // Place un bâtiment sur le losange : u et v vont de -1 à 1, u vers le bas à droite, v vers le haut à droite.
    private fun en(b: Batiment, u: Float, v: Float): Repere { val a = u * 400 + 900; val c = v * 400 + 300; return Repere(b, (a + c) / 2, (a - c) / 2 * .75f, .9f) }
    private fun village(vararg r: Repere) = Carte.de(r.toList() + (0..20).flatMap { i -> val k = i / 10f - 1; listOf(en(Batiment.AUTRE, k, -1f), en(Batiment.AUTRE, k, 1f), en(Batiment.AUTRE, -1f, k), en(Batiment.AUTRE, 1f, k)) })!!

    @Test fun `attaque du cote des defenses aeriennes`() {
        val c = village(en(Batiment.HDV, 0f, 0f), en(Batiment.DA, .7f, .1f), en(Batiment.DA, .8f, -.2f), en(Batiment.DA, .65f, .3f), en(Batiment.DA, -.1f, 0f))
        val a = c.attaque(true)
        assertEquals(Cote.BAS_DROITE, a.cote); assertTrue(a.raison, "3 défenses aériennes sur 4" in a.raison)
        assertTrue("hdv_centre" in c.base)
        assertTrue("la flèche part du bas à droite", a.x > a.versX && a.y > a.versY)
    }

    @Test fun `un HDV au bord attire l'attaque au sol`() {
        val c = village(en(Batiment.HDV, 0f, .8f), en(Batiment.DA, -.8f, 0f), en(Batiment.DA, 0f, -.8f))
        assertEquals(Cote.HAUT_DROITE, c.attaque(false).cote); assertEquals(setOf("hdv_bord", "da_bord"), c.base)
    }

    @Test fun `un ecran sans village ne donne rien`() {
        assertNull(Carte.de(emptyList())); assertNull(Carte.de(List(30) { Repere(Batiment.AUTRE, it * 40f, it * 20f, .9f) }))
    }

    @Test fun `un seul HDV est garde`() {
        val r = Detecteur.trier(listOf(Repere(Batiment.HDV, 10f, 10f, .5f), Repere(Batiment.HDV, 300f, 10f, .9f), Repere(Batiment.AUTRE, 302f, 12f, .95f)))
        assertEquals(1, r.size); assertEquals(300f, r[0].x)
    }

    @Test fun `le deplacement de la carte est vu`() {
        fun t(d: Int) = Trame(IntArray(1280 * 576) { i -> if (((i % 1280 + d) / 90 + i / 1280 / 90) % 2 == 0) 0x305030 else 0xC0B090 }, 1280, 576)
        assertEquals(0f, Empreinte(t(0)).ecart(Empreinte(t(0)))); assertTrue(Empreinte(t(0)).ecart(Empreinte(t(45))) > .3f)
    }
}
