package fr.chefderaid.overlay

import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.ceil
import kotlin.math.roundToInt

/** Une troupe, un sort, un héros, un familier ou un équipement. [max] : niveau maximum par HDV (index 0 = HDV 1). */
class Unite(
    val id: Int, val nom: String, val places: Int, val max: IntArray,
    val base: Int, val baseMin: Int, val escouade: List<Pair<Int, Int>>, val epique: Boolean, val heros: Int,
)

class Plan(
    val cle: String, val nom: String, val aerien: Boolean, val difficulte: Int, val modes: String,
    val base: Set<String>, val quand: String, val eviter: String, val etapes: List<Pair<String, String>>,
)

class HeroPlan(val id: Int, val equipements: List<Int>, val familier: Int)

class Armee(
    val plan: Plan, val hdv: Int, val troupes: List<Pair<Int, Int>>, val sorts: List<Pair<Int, Int>>,
    val siege: Int, val siegeDonne: Boolean, val chateau: List<Pair<Int, Int>>, val sortsChateau: List<Pair<Int, Int>>,
    val conseilChateau: String, val heros: List<HeroPlan>, val note: Int, val adaptee: Boolean,
)

/** Niveaux du joueur, lus dans l'export du village. */
class Village(val hdv: Int, val niveaux: Map<Int, Int>)

/** Ce que le joueur indique sur le village à attaquer. */
data class Contexte(val mode: Char = 'g', val base: Set<String> = emptySet())

class Conseil(
    val armee: Armee, val score: Int, val niveauTroupes: Int?,
    val manques: List<String>, val equipementsManquants: Set<Int>,
)

class Moteur(json: String) {
    val unites: Map<Int, Unite>
    val armees: List<Armee>
    private val foudre: IntArray
    private val pvDefenseAerienne: IntArray

    init {
        val d = JSONObject(json)
        val u = d.getJSONObject("unites")
        unites = u.keys().asSequence().associate { k ->
            val o = u.getJSONObject(k)
            k.toInt() to Unite(
                k.toInt(), o.getString("n"), o.optInt("p"), o.getJSONArray("m").ints(), o.optInt("b"), o.optInt("bm"),
                o.optJSONArray("e").paires(), o.optInt("r") == 1, o.optInt("h"),
            )
        }
        val p = d.getJSONObject("plans")
        val plans = p.keys().asSequence().associateWith { k ->
            val o = p.getJSONObject(k)
            Plan(
                k, o.getString("nom"), o.getString("type") == "air", o.getInt("diff"), o.getString("modes"),
                o.getString("base").split(' ').filter { it.isNotEmpty() }.toSet(), o.getString("quand"), o.getString("eviter"),
                o.getJSONArray("etapes").liste { a, i -> a.getJSONArray(i).let { it.getString(0) to it.getString(1) } },
            )
        }
        armees = d.getJSONArray("armees").liste { a, i ->
            val o = a.getJSONObject(i)
            Armee(
                plans.getValue(o.getString("p")), o.getInt("h"), o.optJSONArray("t").paires(), o.optJSONArray("s").paires(),
                o.getInt("sg"), o.getInt("don") == 1, o.optJSONArray("ct").paires(), o.optJSONArray("cs").paires(), o.getString("cx"),
                o.getJSONArray("he").liste { h, j ->
                    h.getJSONArray(j).let { HeroPlan(it.getInt(0), it.getJSONArray(1).ints().toList(), it.getInt(2)) }
                },
                o.getInt("note"), o.getString("src") == "adapte",
            )
        }
        foudre = d.getJSONArray("foudre").ints()
        pvDefenseAerienne = d.getJSONArray("da").ints()
    }

    fun nom(id: Int) = unites[id]?.nom ?: "?"
    fun max(id: Int, hdv: Int) = unites[id]?.max?.get(hdv - 1) ?: 0

    /** Unité dont le niveau compte vraiment : une super troupe suit sa troupe de base. */
    fun reference(id: Int) = unites[id]?.base?.takeIf { it != 0 } ?: id

    fun niveau(id: Int, v: Village?): Int? = v?.let { it.niveaux[reference(id)] ?: 0 }

    /** Niveau / maximum de l'HDV, entre 0 et 1. Une brigade vaut la moyenne de ses membres. */
    private fun ratio(id: Int, v: Village): Double {
        val u = unites[id] ?: return 1.0
        if (u.escouade.isNotEmpty()) {
            val poids = u.escouade.sumOf { (n, t) -> n * (unites[t]?.places ?: 1) }
            return u.escouade.sumOf { (n, t) -> n * (unites[t]?.places ?: 1) * ratio(t, v) } / poids
        }
        val ref = reference(id)
        val max = max(ref, v.hdv)
        return if (max == 0) 1.0 else ((v.niveaux[ref] ?: 0).toDouble() / max).coerceIn(0.0, 1.0)
    }

    private fun moyenne(liste: List<Pair<Int, Int>>, v: Village): Double {
        val poids = liste.sumOf { (n, id) -> n * (unites[id]?.places ?: 1) }
        return if (poids == 0) 1.0 else liste.sumOf { (n, id) -> n * (unites[id]?.places ?: 1) * ratio(id, v) } / poids
    }

    /** Ce que le joueur n'a pas encore : troupes, sorts, héros ou niveau minimum d'une super troupe. */
    private fun manques(a: Armee, v: Village): List<String> = buildList {
        for ((_, id) in a.troupes + a.sorts) {
            val u = unites[id] ?: continue
            val n = v.niveaux[reference(id)] ?: 0
            // Les brigades ne figurent pas de façon certaine dans l'export : on ne les déclare jamais manquantes.
            if (u.escouade.isNotEmpty()) continue
            if (n == 0) add(nom(id))
            else if (u.base != 0 && n < u.baseMin) add("${nom(id)} (${nom(u.base)} niv. ${u.baseMin})")
        }
        for (h in a.heros) if ((v.niveaux[h.id] ?: 0) == 0) add(nom(h.id))
    }.distinct()

    fun conseiller(hdv: Int, v: Village?, c: Contexte): List<Conseil> =
        armees.filter { it.hdv == hdv && c.mode in it.plan.modes }.map { noter(it, v?.takeIf { x -> x.hdv == hdv }, c) }
            .sortedByDescending { it.score }

    fun noter(a: Armee, v: Village?, c: Contexte): Conseil {
        var s = 30.0 + a.note * 2.0
        var manques = emptyList<String>()
        var sansEquip = emptySet<Int>()
        var niveau: Int? = null
        if (v == null) {
            s += 33
        } else {
            val troupes = moyenne(a.troupes, v)
            s += 24 * troupes + 5 * moyenne(a.sorts, v)
            s += if (a.heros.isEmpty()) 10.0 else 10 * a.heros.sumOf { ratio(it.id, v) } / a.heros.size
            manques = manques(a, v)
            // Seuls les équipements épiques peuvent manquer durablement, les communs viennent avec le forgeron.
            sansEquip = a.heros.flatMap { it.equipements }.filter { (v.niveaux[it] ?: 0) == 0 }.toSet()
            s -= 14.0 * manques.size.coerceAtMost(3) + 2.5 * sansEquip.count { unites[it]?.epique == true }
            niveau = (troupes * 100).roundToInt()
        }
        for (b in c.base) {
            if ("+$b" in a.plan.base) s += 6
            if ("-$b" in a.plan.base) s -= 10
        }
        s -= (a.plan.difficulte - 1) * 3
        return Conseil(a, s.roundToInt().coerceIn(1, 99), niveau, manques, sansEquip)
    }

    /** Équipement de remplacement : le meilleur que le joueur possède pour ce héros et qui n'est pas déjà prévu. */
    fun remplacement(hero: HeroPlan, v: Village, exclus: Set<Int> = emptySet()): Int? =
        unites.values.filter { it.heros == hero.id && it.id !in hero.equipements && it.id !in exclus && (v.niveaux[it.id] ?: 0) > 0 }
            .maxByOrNull { v.niveaux[it.id] ?: 0 }?.id

    /** Améliorations les plus utiles : ce qui est en retard dans les meilleures armées conseillées. */
    fun ameliorations(conseils: List<Conseil>, v: Village): List<Triple<Int, Int, Int>> {
        val gain = HashMap<Int, Double>()
        fun ajouter(id: Int, poids: Double) {
            val u = unites[id] ?: return
            if (u.escouade.isNotEmpty()) {
                val total = u.escouade.sumOf { (n, t) -> n * (unites[t]?.places ?: 1) }
                u.escouade.forEach { (n, t) -> ajouter(t, poids * n * (unites[t]?.places ?: 1) / total) }
                return
            }
            val ref = reference(id)
            val max = max(ref, v.hdv)
            val n = v.niveaux[ref] ?: 0
            if (n < max) gain[ref] = (gain[ref] ?: 0.0) + poids * (max - n) / max
        }
        conseils.take(3).forEachIndexed { rang, c ->
            val f = 1.0 / (rang + 1)
            val camp = c.armee.troupes.sumOf { (n, id) -> n * (unites[id]?.places ?: 1) }.coerceAtLeast(1)
            val sorts = c.armee.sorts.sumOf { (n, id) -> n * (unites[id]?.places ?: 1) }.coerceAtLeast(1)
            c.armee.troupes.forEach { (n, id) -> ajouter(id, f * n * (unites[id]?.places ?: 1) / camp) }
            c.armee.sorts.forEach { (n, id) -> ajouter(id, f * .35 * n * (unites[id]?.places ?: 1) / sorts) }
            c.armee.heros.forEach { ajouter(it.id, f * .2) }
        }
        return gain.entries.sortedByDescending { it.value }.take(6)
            .map { (id, _) -> Triple(id, v.niveaux[id] ?: 0, max(id, v.hdv)) }
    }

    /** Foudres nécessaires pour détruire une défense aérienne au niveau maximum de l'HDV. */
    fun foudresParDefense(hdv: Int, v: Village?): Int {
        val n = (v?.niveaux?.get(FOUDRE) ?: max(FOUDRE, hdv)).coerceIn(1, foudre.size)
        return ceil(pvDefenseAerienne[hdv - 1].toDouble() / foudre[n - 1]).toInt()
    }

    fun etapes(a: Armee, v: Village?) =
        a.plan.etapes.map { (t, x) -> t to x.replace("{zap}", foudresParDefense(a.hdv, v).toString()) }

    /** Lien officiel « copier l'armée » : ouvre le jeu avec la composition. */
    fun lien(a: Armee, complet: Boolean): String {
        fun code(l: List<Pair<Int, Int>>) = l.joinToString("-") { (n, id) -> "${n}x${id % 1_000_000}" }
        val s = StringBuilder()
        if (complet) {
            if (a.heros.isNotEmpty()) s.append('h').append(a.heros.joinToString("-") { h ->
                "${h.id % 1_000_000}" + (if (h.familier != 0) "p${h.familier % 1_000_000}" else "") +
                    (if (h.equipements.isNotEmpty()) "e" + h.equipements.joinToString("_") { "${it % 1_000_000}" } else "")
            })
            val cc = if (a.siegeDonne) a.chateau + (1 to a.siege) else a.chateau
            if (cc.isNotEmpty()) s.append('i').append(code(cc))
            if (a.sortsChateau.isNotEmpty()) s.append('d').append(code(a.sortsChateau))
        }
        val troupes = if (a.siege != 0 && !a.siegeDonne) a.troupes + (1 to a.siege) else a.troupes
        s.append('u').append(code(troupes))
        if (a.sorts.isNotEmpty()) s.append('s').append(code(a.sorts))
        return "https://link.clashofclans.com/fr?action=CopyArmy&army=$s"
    }

    companion object {
        const val FOUDRE = 26000000
        private const val HDV = 1000001

        /**
         * Lit l'export du jeu (Paramètres > Plus de paramètres > Exporter les données du village).
         * Renvoie null si le texte n'en est pas un. Les bâtiments de la base des ouvriers sont ignorés.
         */
        fun lireExport(texte: String): Village? = try {
            val o = JSONObject(texte.trim())
            val n = HashMap<Int, Int>()
            for (cle in listOf("buildings", "units", "siege_machines", "heroes", "spells", "pets", "equipment")) {
                val l = o.optJSONArray(cle) ?: continue
                for (i in 0 until l.length()) {
                    val e = l.optJSONObject(i) ?: continue
                    val id = e.optInt("data"); val lvl = e.optInt("lvl")
                    if (id != 0 && lvl > (n[id] ?: 0)) n[id] = lvl
                }
            }
            val hdv = n[HDV] ?: 0
            if (hdv in 1..19) Village(hdv, n) else null
        } catch (e: org.json.JSONException) {
            null
        }
    }
}

private fun JSONArray.ints() = IntArray(length()) { getInt(it) }
private fun JSONArray?.paires(): List<Pair<Int, Int>> = this?.liste { a, i -> a.getJSONArray(i).let { it.getInt(0) to it.getInt(1) } }.orEmpty()
private fun <T> JSONArray.liste(f: (JSONArray, Int) -> T) = List(length()) { f(this, it) }
