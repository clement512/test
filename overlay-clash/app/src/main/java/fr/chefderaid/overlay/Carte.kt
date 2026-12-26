package fr.chefderaid.overlay

import kotlin.math.abs
import kotlin.math.max

/** Ce que le modèle sait reconnaître, dans l'ordre de ses sorties. [air] et [sol] : intérêt de s'en approcher tôt. */
enum class Batiment(val un: String, val plusieurs: String, val feminin: Boolean, val air: Float, val sol: Float) {
    HDV("l'hôtel de ville", "hôtels de ville", false, 2f, 3f), DA("la défense aérienne", "défenses aériennes", true, 3f, 0f),
    INFERNO("la tour de l'enfer", "tours de l'enfer", true, 1f, 1.5f), ARCX("l'arc-X", "arcs-X", false, .5f, 1f),
    AIGLE("l'aigle artilleur", "aigles artilleurs", false, 1.5f, 2f), CATAPULTE("la catapulte à ricochets", "catapultes à ricochets", true, 1f, 1.5f),
    MONOLITHE("le monolithe", "monolithes", false, 1.5f, 2f), SOUFFLEUR("le souffleur", "souffleurs", false, .3f, 0f),
    CHATEAU("le château de clan", "châteaux de clan", false, .5f, 1f), AUTRE("un bâtiment", "bâtiments", false, 0f, 0f),
}

class Repere(val b: Batiment, val x: Float, val y: Float, val sur: Float)

class Recalage(val k: Float, private val dx: Float, private val dy: Float) {
    fun proche(o: Recalage) = kotlin.math.abs(k - o.k) < .03f && kotlin.math.abs(x(640f) - o.x(640f)) < 14 && kotlin.math.abs(y(360f) - o.y(360f)) < 14
    /** Cette transformation, suivie d'une autre. */
    fun puis(k2: Float, dx2: Float, dy2: Float) = Recalage(k * k2, k2 * dx + dx2, k2 * dy + dy2)
    fun x(v: Float) = k * v + dx
    fun y(v: Float) = k * v + dy
}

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

    /** Position sur le terrain : -1 et 1 sont les bords du village, sur les deux axes. */
    fun terrain(r: Repere) = a(r) to b(r)
    /** L'inverse : du terrain vers l'image. */
    fun image(a: Float, b: Float): Pair<Float, Float> {
        val pa = (a0 + a1) / 2 + a * (a1 - a0) / 2; val pb = (b0 + b1) / 2 + b * (b1 - b0) / 2
        return (pa + pb) / 2 to (pa - pb) / 2 / K
    }

    /** Retrouve le village dans une nouvelle image, même déplacée ou zoomée : x' = k·x + dx, y' = k·y + dy. */
    fun recaler(n: List<Repere>): Recalage? {
        val o = reperes.filter { it.b != Batiment.AUTRE }; val v = n.filter { it.b != Batiment.AUTRE }
        if (o.size < 3 || v.size < 3) return null
        fun accord(q: Recalage) = v.count { m -> o.any { it.b == m.b && abs(q.x(it.x) - m.x) < 16 && abs(q.y(it.y) - m.y) < 16 } }
        val fixe = Recalage(1f, 0f, 0f)
        if (accord(fixe) >= max(3, v.size / 2 + 1)) return centrer(fixe, o, v)
        var mieux: Recalage? = null; var score = max(3, v.size / 2)
        for (i in v.indices) for (j in 0 until i) for (p in o) if (p.b == v[i].b) for (q in o) if (q !== p && q.b == v[j].b) {
            val ux = p.x - q.x; val uy = p.y - q.y; val d2 = ux * ux + uy * uy; if (d2 < 3600) continue
            val wx = v[i].x - v[j].x; val wy = v[i].y - v[j].y; val k = (ux * wx + uy * wy) / d2
            if (k !in .4f..3f || abs(ux * wy - uy * wx) > .06f * k * d2) continue
            val c = Recalage(k, v[i].x - k * p.x, v[i].y - k * p.y); val s = accord(c)
            if (s > score) { score = s; mieux = c }
        }
        return mieux?.let { centrer(it, o, v) }
    }

    /** Affine un recalage avec le décalage moyen de tous les bâtiments reconnus. */
    private fun centrer(q: Recalage, o: List<Repere>, v: List<Repere>): Recalage {
        val e = v.mapNotNull { m -> o.filter { it.b == m.b && abs(q.x(it.x) - m.x) < 16 && abs(q.y(it.y) - m.y) < 16 }.minByOrNull { abs(q.x(it.x) - m.x) + abs(q.y(it.y) - m.y) }?.let { m.x - q.x(it.x) to m.y - q.y(it.y) } }
        return if (e.isEmpty()) q else q.puis(1f, e.map { it.first }.average().toFloat(), e.map { it.second }.average().toFloat())
    }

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
        fun point(f: Float) = image(cote.sa * f, cote.sb * f)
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
