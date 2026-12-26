package fr.chefderaid.overlay

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.hypot
import kotlin.math.min
import kotlin.math.roundToInt

/** Ce qu'une étape dessine sur le village, en pixels de l'image analysée. */
sealed interface Dessin
/** Endroit où poser des troupes. */
class Pose(val x: Float, val y: Float) : Dessin
/** Ligne le long de laquelle étaler les troupes. */
class Front(val points: List<Pair<Float, Float>>) : Dessin
/** Chemin que les troupes doivent suivre. */
class Trajet(val points: List<Pair<Float, Float>>) : Dessin
/** Sort à lancer ou bâtiment à viser. [r] est le rayon en pixels. */
class Zone(val x: Float, val y: Float, val r: Float, val nature: Nature) : Dessin
enum class Nature { RAGE, SOIN, GEL, FOUDRE, AUTRE }

class Etape(val titre: String, val texte: String, val dessins: List<Dessin>)
class Strategie(val nom: String, val cote: String, val raison: String, val etapes: List<Etape>)

/**
 * Construit des plans d'attaque pour le village vu à l'écran avec l'armée que le joueur a vraiment.
 * Ce sont des règles d'usage (entonnoir, tanks devant, sorts sur le trajet), pas une simulation du combat.
 */
class Stratege(private val moteur: Moteur) {
    /** Ce qu'on cherche en premier. [poids] : intérêt de croiser chaque bâtiment tôt sur le trajet. */
    private class Objectif(val nom: String, val poids: Map<Batiment, Float>)

    fun aerien(armee: List<Carton>): Boolean {
        val t = armee.filter { it.id < SORTS && it.id !in Barre.SIEGES && it.id !in SOIGNEUSES }
        return t.filter { it.id in AIR }.sumOf(::places) * 2 > t.sumOf(::places)
    }

    private fun places(c: Carton) = (c.n ?: 1) * (moteur.unites[c.id]?.places ?: 1).coerceAtLeast(1)

    /** Trois plans qui n'attaquent pas du même endroit, le plus conseillé d'abord. Vide sans troupes. */
    fun proposer(carte: Carte, armee: List<Carton>, hdv: Int, village: Village?, hauteur: Int = 720): List<Strategie> {
        bas = hauteur * .82f
        if (armee.none { it.id < SORTS && it.id !in Barre.SIEGES }) return emptyList()
        val air = aerien(armee); val pris = ArrayList<Float>()
        return (if (air) OBJECTIFS_AIR else OBJECTIFS_SOL).mapNotNull { o ->
            if (o.poids.keys.none { carte.nombre(it) > 0 }) return@mapNotNull null
            val s = (0 until 16).map { it / 2f }.filter { e -> pris.none { ecart(it, e) < 1.4f } }.maxByOrNull { interet(carte, it, o, air) } ?: return@mapNotNull null
            pris += s; Plan(carte, armee, hdv, village, air, s, o).construire()
        }
    }

    /** Le tour du village se parcourt de 0 à 8 : les coins sont pairs, les milieux de côté impairs. */
    private fun bord(s0: Float, d: Float): Pair<Float, Float> {
        val s = (s0 % 8 + 8) % 8; val t = s % 2 - 1
        return when ((s / 2).toInt()) { 0 -> d to t * d; 1 -> -t * d to d; 2 -> -d to -t * d; else -> t * d to -d }
    }
    private fun croise(d: Float, q: Float) = d in -.1f..1.5f && q < LARGE
    private fun ecart(a: Float, b: Float) = abs(a - b).let { min(it, 8 - it) }

    private fun coeur(c: Carte) = c.hdv?.let { c.terrain(it) } ?: (0f to 0f)

    private fun interet(c: Carte, s: Float, o: Objectif, air: Boolean): Float {
        val e = bord(s, BORD); val t = coeur(c); var v = 0f
        for (r in c.reperes) {
            val p = o.poids[r.b] ?: continue
            val (d, q) = projeter(e, t, c.terrain(r))
            // Même critère que le texte affiché : un bâtiment sur le trajet compte, les autres presque pas.
            v += p * r.sur * if (croise(d, q)) (1 - .25f * q / LARGE) * (1.1f - d / 8) else .1f
        }
        // Un coin se nettoie vite avec des troupes volantes. Au sol, un côté laisse plus de place.
        if ((s % 2 == 0f) != air) v *= .93f
        // Poser sous la barre d'armée ou hors de l'écran oblige à déplacer la vue.
        v -= abs(v) * .07f * listOf(-.8f, 0f, .8f).count { d -> bord(s + d, BORD).let { c.image(it.first, it.second) }.let { (x, y) -> cache(x, y) } }
        return v
    }

    private fun cache(x: Float, y: Float) = x < 20 || x > 1260 || y < 20 || y > bas
    private var bas = 590f

    /** Distance le long du trajet, et distance au trajet. */
    private fun projeter(e: Pair<Float, Float>, t: Pair<Float, Float>, p: Pair<Float, Float>): Pair<Float, Float> {
        val ux = t.first - e.first; val uy = t.second - e.second; val n = hypot(ux, uy).coerceAtLeast(.01f)
        val vx = p.first - e.first; val vy = p.second - e.second
        return (vx * ux + vy * uy) / n to abs(vx * uy - vy * ux) / n
    }

    private inner class Plan(val c: Carte, armee: List<Carton>, val hdv: Int, val village: Village?, val air: Boolean, val s: Float, val o: Objectif) {
        /** Même troupe dans l'armée et le château : on additionne. */
        val reste = LinkedHashMap<Int, Int?>().apply { for (a in armee) this[a.id] = if (a.id in this) this[a.id]?.let { n -> a.n?.plus(n) } else a.n }
        val entree = bord(s, BORD); val but = coeur(c)
        /** L'armée va de l'entrée à la cible, puis traverse le reste du village. */
        val suite = if (hypot(but.first, but.second) > .45f) 0f to 0f else -entree.first * .55f to -entree.second * .55f
        val rayon = c.image(0f, 0f).let { (x, y) -> c.image(.2f, .2f).let { (u, v) -> hypot(u - x, v - y) } }

        fun px(p: Pair<Float, Float>) = c.image(p.first, p.second)
        fun pose(d: Float) = px(bord(s + d, BORD)).let { Pose(it.first, it.second) }
        /** Point du trajet à cette distance de l'entrée. */
        fun sur(d: Float): Pair<Float, Float> {
            fun entre(p: Pair<Float, Float>, q: Pair<Float, Float>, f: Float) = p.first + (q.first - p.first) * f to p.second + (q.second - p.second) * f
            val n = hypot(but.first - entree.first, but.second - entree.second)
            return if (d <= n) entre(entree, but, d / n) else entre(but, suite, ((d - n) / hypot(suite.first - but.first, suite.second - but.second)).coerceAtMost(1f))
        }
        fun zone(p: Pair<Float, Float>, n: Nature, k: Float = 1f) = px(p).let { Zone(it.first, it.second, rayon * k, n) }
        fun zone(r: Repere, n: Nature, k: Float = .6f) = Zone(r.x, r.y, rayon * k, n)

        fun nom(id: Int, n: Int?) = if (n == null || id >= Barre.HEROS || id in Barre.SIEGES) moteur.nom(id) else "$n × ${moteur.nom(id)}"
        fun liste(l: List<String>) = if (l.size < 2) l.joinToString() else l.dropLast(1).joinToString(", ") + " et " + l.last()
        /** Prend tout ce qui reste de ces unités. */
        fun prendre(f: (Int) -> Boolean): List<Pair<Int, Int?>> = reste.filter { f(it.key) }.map { it.key to it.value }.also { l -> l.forEach { reste.remove(it.first) } }
        fun prendre(id: Int, n: Int): String? {
            if (id !in reste) return null
            val r = reste[id]; if (r == null) return nom(id, n)
            val k = min(n, r); if (k == r) reste.remove(id) else reste[id] = r - k
            return nom(id, k)
        }

        fun construire(): Strategie {
            val e = ArrayList<Etape>()
            foudre()?.let { e += it }
            entonnoir()?.let { e += it }
            tanks()?.let { e += it }
            assaut()?.let { e += it }
            vagues()?.let { e += it }
            sortsEntree()?.let { e += it }
            sortsCoeur()?.let { e += it }
            e += finition()
            // Dit une seule fois qu'il faut déplacer la vue, à la première étape concernée.
            val i = e.indexOfFirst { x -> x.dessins.any { (it is Pose && cache(it.x, it.y)) || (it is Front && it.points.any { p -> cache(p.first, p.second) }) } }
            if (i in 0 until e.lastIndex) e[i] = Etape(e[i].titre, e[i].texte + " Fais glisser la vue pour voir tout ce bord.", e[i].dessins)
            return Strategie(o.nom, direction(), raison(), e)
        }

        fun foudre(): Etape? {
            val n = reste[FOUDRE] ?: return null
            val da = c.reperes.filter { it.b == Batiment.DA }
            val faut = moteur.foudresParDefense(hdv, village)
            if (air && n >= faut && da.isNotEmpty()) {
                // L'armée rencontre vite celles de son côté : la foudre sert aux plus éloignées.
                val cibles = da.sortedByDescending { projeter(entree, but, c.terrain(it)).let { (d, q) -> d + q } }.take(n / faut)
                reste.remove(FOUDRE); val plus = n - faut * cibles.size
                return Etape("Foudre", (if (cibles.size == 1) "Détruis la défense aérienne entourée : environ $faut foudres. Continue si elle tient encore." else "Détruis les ${cibles.size} défenses aériennes entourées : environ $faut foudres chacune.") + if (plus > 0) " Il t'en reste $plus pour finir ce qui tient debout." else "",
                    cibles.map { zone(it, Nature.FOUDRE) })
            }
            val cible = (if (air) da else c.reperes.filter { it.b == Batiment.INFERNO || it.b == Batiment.CATAPULTE || it.b == Batiment.MONOLITHE })
                .minByOrNull { projeter(entree, but, c.terrain(it)).let { (d, q) -> abs(d - 1) + q } } ?: return null
            reste.remove(FOUDRE)
            val quoi = moteur.nom(FOUDRE).lowercase()
            return Etape("Foudre", "$n × $quoi sur ${cible.b.un}. Cela ne suffira peut-être pas à ${if (cible.b.feminin) "la" else "le"} détruire.", listOf(zone(cible, Nature.FOUDRE)))
        }

        fun entonnoir(): Etape? {
            val soin = prendre { it in SOIGNEUSES }
            val g = ArrayList<String>(); val d = ArrayList<String>()
            val heros = listOf(ROI, REINE, PRINCE, CHAMPIONNE).filter { it in reste }
            // Reine suivie de guérisseuses : elle ouvre un côté et part en premier.
            val marche = REINE in reste && soin.sumOf { (id, n) -> (n ?: 1) * if (id == BRIGADE_SOIN) 2 else 1 } >= 3 && !air
            if (marche) { reste.remove(REINE); g += moteur.nom(REINE); g += soin.map { nom(it.first, it.second) }; if (ROI in reste) { reste.remove(ROI); d += moteur.nom(ROI) } }
            else {
                soin.forEach { reste[it.first] = it.second }
                // La championne finit mieux qu'elle n'ouvre : elle n'est utilisée ici que faute d'autre héros.
                heros.take(2).filterIndexed { i, h -> h != CHAMPIONNE || heros.size < 3 && i < 2 }.forEachIndexed { i, h -> reste.remove(h); (if (i == 0) g else d) += moteur.nom(h) }
            }
            // Quelques troupes solides de chaque côté, environ un dixième de l'armée.
            val base = reste.filter { (id, n) -> id < SORTS && id !in Barre.SIEGES && id !in TANKS && id !in SAPEURS && id !in VAGUE && id !in SOIGNEUSES && (n ?: 1) >= 2 }
                .maxByOrNull { (id, n) -> places(Carton(id, n)) }
            if (base != null) {
                val total = base.value ?: 0; val p = (moteur.unites[base.key]?.places ?: 5).coerceAtLeast(1)
                val k = (total * .12f).roundToInt().coerceIn(1, (24 / p).coerceAtLeast(1)).coerceAtMost((total - 1).coerceAtLeast(1))
                if (!marche) prendre(base.key, k)?.let { g += it }
                prendre(base.key, k)?.let { d += it }
            }
            if (g.isEmpty() && d.isNotEmpty()) { g += d.removeAt(0) }
            if (g.isEmpty()) return null
            if (marche) return Etape("Marche de la reine", "Au point gauche : ${liste(g)}, avec les guérisseuses juste derrière elle. " + (if (d.isEmpty()) "" else "Au point droit : ${liste(d)}. ") + "Laisse-la ouvrir ce côté avant la suite.", listOf(pose(-.8f), pose(.8f)))
            if (d.isEmpty()) return Etape("Entonnoir", "Pose ${liste(g)} pour nettoyer les bâtiments du bord, d'un côté puis de l'autre.", listOf(pose(-.8f), pose(.8f)))
            return Etape("Entonnoir", "Un point : ${liste(g)}. L'autre : ${liste(d)}. Attends que les bâtiments du bord tombent.", listOf(pose(-.8f), pose(.8f)))
        }

        fun tanks(): Etape? {
            val t = prendre { it in TANKS && !(it == PEKKA && reste.size < 3) }; val s = prendre { it in SAPEURS }
            if (t.isEmpty() && s.isEmpty()) return null
            val texte = when {
                t.isEmpty() -> "Envoie ${liste(s.map { nom(it.first, it.second) })} par petits groupes sur les remparts de l'entrée."
                s.isEmpty() -> "Pose ${liste(t.map { nom(it.first, it.second) })}, bien ${if (air) "étalés" else "écartés"} : ils encaissent les tirs."
                else -> "Pose ${liste(t.map { nom(it.first, it.second) })}, puis ${liste(s.map { nom(it.first, it.second) })} juste derrière pour ouvrir les remparts."
            }
            return Etape(if (t.isEmpty()) "Remparts" else "Tanks", texte, listOf(pose(-.35f), pose(0f), pose(.35f)))
        }

        fun assaut(): Etape? {
            val siege = prendre { it in Barre.SIEGES }; val gardien = prendre { it == GARDIEN || it == DUC }
            val force = prendre { it < SORTS && it !in VAGUE && it !in SOIGNEUSES }
            val soin = prendre { it in SOIGNEUSES }
            // Une armée de ballons ou de cochons seuls n'a pas d'autre force principale.
            val corps = force.ifEmpty { prendre { it in VAGUE } }
            if (corps.isEmpty() && siege.isEmpty() && gardien.isEmpty()) return null
            val t = StringBuilder()
            if (corps.isNotEmpty()) t.append("Étale ${liste(corps.map { nom(it.first, it.second) })} sur la ligne, d'un coup. ")
            if (siege.isNotEmpty()) t.append("${moteur.nom(siege[0].first)} au milieu, dans l'axe de la flèche. ")
            val derriere = gardien.map { moteur.nom(it.first) } + soin.map { nom(it.first, it.second) }
            if (derriere.isNotEmpty()) t.append("${liste(derriere)} juste derrière.")
            val ligne = (-2..2).map { px(bord(s + it * .24f, BORD)) }
            return Etape("Assaut", t.toString().trim(), listOf(Front(ligne), Trajet(listOf(px(sur(.08f)), px(but)) + if (suite == 0f to 0f) listOf(px(suite)) else emptyList())))
        }

        fun vagues(): Etape? {
            val v = prendre { it in VAGUE }; if (v.isEmpty()) return null
            return Etape("Deuxième vague", "Quand la première ligne attire les tirs, envoie ${liste(v.map { nom(it.first, it.second) })} par groupes de 3 ou 4 derrière elle.", listOf(pose(-.4f), pose(.4f)))
        }

        fun sortsEntree(): Etape? {
            val t = ArrayList<String>(); val z = ArrayList<Dessin>()
            fun un(id: Int, f: Float, n: Nature, quoi: String) { if (id in reste) { prendre(id, 1); t += quoi; z += zone(sur(f), n) } }
            un(SAUT, .35f, Nature.AUTRE, "saut sur les remparts de l'entrée"); un(SEISME, .4f, Nature.AUTRE, "séisme sur les remparts")
            un(RAGE, .5f, Nature.RAGE, "rage au premier cercle, dès que l'armée y entre"); un(SOIN, .7f, Nature.SOIN, "guérison juste après")
            un(HATE, .75f, Nature.AUTRE, "précipitation sur la deuxième vague")
            return if (t.isEmpty()) null else Etape("Sorts d'entrée", t.joinToString(", ").replaceFirstChar { it.uppercase() } + ".", z)
        }

        fun sortsCoeur(): Etape? {
            val t = ArrayList<String>(); val z = ArrayList<Dessin>()
            for ((id, nature, nom) in listOf(Triple(RAGE, Nature.RAGE, "rage"), Triple(SOIN, Nature.SOIN, "guérison"))) if (id in reste) {
                val n = reste.remove(id) ?: 1; t += if (n == 1) "$nom près du centre" else "$n × $nom, un cercle après l'autre"
                for (i in 0 until min(n, 3)) z += zone(sur((if (id == RAGE) .98f else 1.18f) + i * .45f), nature)
            }
            if (GEL in reste) {
                val n = reste.remove(GEL) ?: 1
                val cibles = c.reperes.filter { it.b in GELER }.map { it to projeter(entree, but, c.terrain(it)) }.filter { (_, p) -> p.first > 0 && p.second < .75f }
                    .sortedWith(compareBy({ GELER.indexOf(it.first.b) / 2 }, { it.second.second })).take(n).map { it.first }
                if (cibles.isNotEmpty()) {
                    val quoi = cibles.groupBy { it.b }.map { (b, l) -> if (l.size == 1) b.un else "les ${l.size} ${b.plusieurs}" }
                    t += "gel sur ${liste(quoi)} quand tes troupes arrivent à portée" + if (n > cibles.size) " (garde ${n - cibles.size} gel en réserve)" else ""
                    z += cibles.map { zone(it, Nature.GEL) }
                } else t += "$n × gel sur les défenses qui bloquent l'armée"
            }
            if (POISON in reste) { prendre { it == POISON }; val ch = c.reperes.firstOrNull { it.b == Batiment.CHATEAU }; t += "poison sur les troupes du château adverse"; ch?.let { z += zone(it, Nature.AUTRE) } }
            val autres = prendre { it in SORTS until Barre.HEROS }
            if (autres.isNotEmpty()) t += "${liste(autres.map { nom(it.first, it.second) })} près du centre, selon le besoin"
            return if (t.isEmpty()) null else Etape("Au cœur du village", t.joinToString(", ").replaceFirstChar { it.uppercase() } + ".", z)
        }

        fun finition(): Etape {
            val h = prendre { it >= Barre.HEROS }.map { moteur.nom(it.first) }
            val texte = (if (h.isEmpty()) "Garde une ou deux troupes pour les bâtiments isolés." else "Pose ${liste(h)} près des défenses encore debout.") +
                " Active les capacités des héros avant qu'ils tombent."
            // De l'autre côté de la cible, là où l'armée arrive en dernier.
            return Etape("Finition", texte, listOf(px(bord(s + 4, BORD)).let { Pose(it.first, it.second) }))
        }

        fun direction(): String {
            val (x, y) = px(entree).let { (x, y) -> val (u, v) = c.image(0f, 0f); (x - u) to (y - v) * 4 / 3 }
            return DIRECTIONS[((atan2(y, x) / PI * 4).roundToInt() + 8) % 8]
        }

        fun raison(): String {
            val l = c.reperes.filter { it.b != Batiment.AUTRE }.map { it to projeter(entree, but, c.terrain(it)) }.filter { (_, p) -> croise(p.first, p.second) }.map { it.first }
            val da = l.count { it.b == Batiment.DA }; val tout = c.nombre(Batiment.DA)
            val v = listOfNotNull(
                (if (da == tout) (if (da == 1) "la défense aérienne" else "les $da défenses aériennes") else "$da défense${if (da > 1) "s" else ""} aérienne${if (da > 1) "s" else ""} sur $tout").takeIf { air && da > 0 },
                "l'hôtel de ville".takeIf { c.hdv != null },
            ) + listOf(Batiment.INFERNO, Batiment.MONOLITHE, Batiment.AIGLE, Batiment.CATAPULTE).mapNotNull { b -> l.count { it.b == b }.let { n -> if (n == 0) null else if (n == 1) b.un else "$n ${b.plusieurs}" } }
            return if (v.isEmpty()) "Ce trajet mène au centre." else "Sur le trajet : ${liste(v.take(4))}."
        }
    }

    private companion object {
        /** Les troupes se posent juste au-delà des derniers bâtiments. */
        const val BORD = 1.18f
        /** Distance au trajet en dessous de laquelle un bâtiment est croisé par l'armée. */
        const val LARGE = .5f
        const val SORTS = 26000000
        const val FOUDRE = 26000000; const val SOIN = 26000001; const val RAGE = 26000002; const val SAUT = 26000003; const val GEL = 26000005
        const val POISON = 26000009; const val SEISME = 26000010; const val HATE = 26000011
        const val ROI = 28000000; const val REINE = 28000001; const val GARDIEN = 28000002; const val CHAMPIONNE = 28000004; const val PRINCE = 28000006; const val DUC = 28000007
        const val PEKKA = 4000009; const val BRIGADE_SOIN = 4000203
        fun t(vararg i: Int) = i.map { 4000000 + it }.toSet()
        val AIR = t(5, 8, 10, 17, 23, 57, 59, 63, 65, 76, 81, 84, 205)
        val SOIGNEUSES = t(7, 203)
        val TANKS = t(3, 9, 13, 17, 29, 58, 76, 177, 200)
        val SAPEURS = t(4, 28, 197)
        /** Suivent les tanks au lieu d'ouvrir. */
        val VAGUE = t(5, 10, 11, 24, 56, 57, 84, 98)
        val GELER = listOf(Batiment.INFERNO, Batiment.MONOLITHE, Batiment.CATAPULTE, Batiment.HDV, Batiment.ARCX)
        val DIRECTIONS = listOf("la droite", "le bas à droite", "le bas", "le bas à gauche", "la gauche", "le haut à gauche", "le haut", "le haut à droite")
        val LOURDES = mapOf(Batiment.INFERNO to 1.5f, Batiment.MONOLITHE to 2f, Batiment.AIGLE to 2f, Batiment.CATAPULTE to 1.5f, Batiment.ARCX to .5f)
        val OBJECTIFS_AIR = listOf(
            Objectif("Défenses aériennes d'abord", mapOf(Batiment.DA to 3f, Batiment.HDV to .5f)),
            Objectif("Droit sur l'hôtel de ville", mapOf(Batiment.HDV to 5f, Batiment.DA to .5f)),
            Objectif("Grosses défenses d'abord", LOURDES + (Batiment.DA to .5f)),
        )
        val OBJECTIFS_SOL = listOf(
            Objectif("Droit sur l'hôtel de ville", mapOf(Batiment.HDV to 5f, Batiment.INFERNO to .5f, Batiment.MONOLITHE to .5f)),
            Objectif("Grosses défenses d'abord", LOURDES + (Batiment.HDV to .5f)),
            // Poids négatifs : on entre là où il y a le moins de grosses défenses.
            Objectif("Par le côté le plus calme", LOURDES.mapValues { -it.value } + mapOf(Batiment.ARCX to -1f, Batiment.DA to -.2f, Batiment.HDV to 2f)),
        )
    }
}
