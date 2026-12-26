package fr.chefderaid.overlay

import kotlin.math.abs
import kotlin.math.max

/** Ce que le modèle sait reconnaître, dans l'ordre de ses sorties. [air] et [sol] : intérêt de s'en approcher tôt. */
enum class Batiment(val nom: String, val air: Float, val sol: Float) {
    HDV("hôtel de ville", 2f, 3f), DA("défense aérienne", 3f, 0f), INFERNO("tour de l'enfer", 1f, 1.5f), ARCX("arc-X", .5f, 1f),
    AIGLE("aigle artilleur", 1.5f, 2f), CATAPULTE("catapulte à ricochets", 1f, 1.5f), MONOLITHE("monolithe", 1.5f, 2f),
    SOUFFLEUR("souffleur", .3f, 0f), CHATEAU("château de clan", .5f, 1f), AUTRE("autre", 0f, 0f),
}

class Repere(val b: Batiment, val x: Float, val y: Float, val sur: Float)

/** Un côté du losange, vu à l'écran. [sa] et [sb] : direction sur les deux axes du terrain. */
enum class Cote(val nom: String, val sa: Int, val sb: Int) {
    BAS_DROITE("le bas à droite", 1, 0), HAUT_GAUCHE("le haut à gauche", -1, 0),
    HAUT_DROITE("le haut à droite", 0, 1), BAS_GAUCHE("le bas à gauche", 0, -1),
}

class Attaque(val cote: Cote, val raison: String, val x: Float, val y: Float, val versX: Float, val versY: Float)

/**
 * Lecture d'un village à partir des bâtiments repérés.
 * Le terrain est un losange : une case fait 4 de large pour 3 de haut, d'où les axes a = x + y·4/3 et b = x − y·4/3.
 */
class Carte private constructor(val reperes: List<Repere>, private val a0: Float, private val a1: Float, private val b0: Float, private val b1: Float) {
    private fun a(r: Repere) = (2 * (r.x + r.y * K) - a0 - a1) / (a1 - a0)
    private fun b(r: Repere) = (2 * (r.x - r.y * K) - b0 - b1) / (b1 - b0)
    /** 0 au centre du village, 1 sur le bord. */
    private fun ecart(r: Repere) = max(abs(a(r)), abs(b(r)))

    fun nombre(b: Batiment) = reperes.count { it.b == b }
    val hdv = reperes.filter { it.b == Batiment.HDV }.maxByOrNull { it.sur }

    /** Réponses aux questions sur le village, dans le vocabulaire du [Contexte]. Rien si ce n'est pas net. */
    val base: Set<String> = buildSet {
        hdv?.let { val e = ecart(it); if (e >= .6f) add("hdv_bord") else if (e <= .45f) add("hdv_centre") }
        val da = reperes.filter { it.b == Batiment.DA }
        if (da.size >= 2) { val e = da.map(::ecart).average(); if (e >= .62) add("da_bord") else if (e <= .48) add("da_centre") }
    }

    val resume: String get() = listOfNotNull(
        when { "hdv_bord" in base -> "HDV au bord"; "hdv_centre" in base -> "HDV au centre"; else -> null },
        nombre(Batiment.DA).takeIf { it > 0 }?.let { "$it défense${if (it > 1) "s" else ""} aérienne${if (it > 1) "s" else ""}" + if ("da_bord" in base) " au bord" else if ("da_centre" in base) " au centre" else "" },
        nombre(Batiment.INFERNO).takeIf { it > 0 }?.let { "$it tour${if (it > 1) "s" else ""} de l'enfer" },
        "aigle artilleur".takeIf { nombre(Batiment.AIGLE) > 0 }, "monolithe".takeIf { nombre(Batiment.MONOLITHE) > 0 },
    ).joinToString(", ")

    /** Le côté où les cibles importantes sont les plus proches du bord. */
    fun attaque(aerien: Boolean): Attaque {
        fun avance(r: Repere, c: Cote) = a(r) * c.sa + b(r) * c.sb
        val cote = Cote.entries.maxBy { c -> reperes.sumOf { r -> ((if (aerien) r.b.air else r.b.sol) * r.sur * avance(r, c)).toDouble() } }
        val da = reperes.filter { it.b == Batiment.DA }; val pres = da.count { avance(it, cote) > .1f }
        val cibles = listOfNotNull(
            "l'HDV".takeIf { hdv != null && avance(hdv, cote) > .15f },
            (if (pres == da.size) "les $pres défenses aériennes" else "$pres défenses aériennes sur ${da.size}").takeIf { aerien && pres >= 2 },
            "l'aigle artilleur".takeIf { reperes.any { it.b == Batiment.AIGLE && avance(it, cote) > .15f } },
            "le monolithe".takeIf { reperes.any { it.b == Batiment.MONOLITHE && avance(it, cote) > .15f } },
            reperes.count { it.b == Batiment.INFERNO && avance(it, cote) > .1f }.takeIf { it >= 2 }?.let { "$it tours de l'enfer" },
        ).take(3)
        val raison = when (cibles.size) {
            0 -> "Le village est équilibré : ce côté a un léger avantage."
            1 -> "Tu y trouves vite ${cibles[0]}."
            else -> "Tu y trouves vite ${cibles.dropLast(1).joinToString(", ")} et ${cibles.last()}."
        }
        fun point(f: Float): Pair<Float, Float> {
            val pa = (a0 + a1) / 2 + cote.sa * f * (a1 - a0) / 2; val pb = (b0 + b1) / 2 + cote.sb * f * (b1 - b0) / 2
            return (pa + pb) / 2 to (pa - pb) / 2 / K
        }
        val (x, y) = point(1.12f); val (u, v) = point(.62f)
        return Attaque(cote, raison, x, y, u, v)
    }

    companion object {
        private const val K = 4f / 3

        /** Null si l'image ne montre pas un village entier : trop peu de bâtiments, ni HDV ni défense aérienne. */
        fun de(r: List<Repere>): Carte? {
            if (r.size < 12 || r.none { it.b == Batiment.HDV || it.b == Batiment.DA }) return null
            fun bornes(v: List<Float>): Pair<Float, Float> { val t = v.sorted(); val k = t.size / 40; return t[k] to t[t.size - 1 - k] }
            val (a0, a1) = bornes(r.map { it.x + it.y * K }); val (b0, b1) = bornes(r.map { it.x - it.y * K })
            return if (a1 - a0 < 50 || b1 - b0 < 50) null else Carte(r, a0, a1, b0, b1)
        }
    }
}
