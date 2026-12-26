package fr.chefderaid.overlay

import kotlin.math.abs

enum class Phase { AUCUNE, REPERAGE, COMBAT }

/** Déduit où en est l'attaque des lectures successives, en tolérant une lecture manquée ou fausse. */
class Suivi {
    var phase = Phase.AUCUNE; private set
    var secondes = 0; private set
    var pourcent = 0; private set
    var restes = emptyList<Int>(); private set
    private var candidate = Phase.AUCUNE
    private var fois = 0
    private var vides = 0
    private var doute = -1

    /** Renvoie vrai si la phase vient de changer. */
    fun avancer(a: Affichage): Boolean {
        val s = a.secondes
        if (s == null) {
            if (phase != Phase.AUCUNE && ++vides >= 5) { phase = Phase.AUCUNE; candidate = phase; return true }
            return false
        }
        vides = 0
        val vue = when {
            a.pourcent != null || s > 60 -> Phase.COMBAT
            // Dégâts cachés un instant : le chrono continue de descendre, le combat n'est pas fini.
            phase == Phase.COMBAT && s <= secondes + 2 -> Phase.COMBAT
            else -> Phase.REPERAGE
        }
        fois = if (vue == candidate) fois + 1 else 1
        candidate = vue
        val change = vue != phase && fois >= 2
        if (change) { phase = vue; pourcent = 0; doute = -1 }
        if (vue == phase) {
            secondes = s; restes = a.restes
            // Les dégâts ne font que monter. Un bond de plus de 15 points doit être lu deux fois.
            a.pourcent?.let { if (it >= pourcent && (it - pourcent <= 15 || it == doute)) pourcent = it; doute = it }
        }
        return change
    }
}

/** Empreinte grossière de la carte, pour savoir si le joueur l'a déplacée ou zoomée. */
class Empreinte(t: Trame) {
    private val v = IntArray(L * H) { i ->
        val x0 = t.l * (i % L) / L; val y0 = (t.h * (.16f + .6f * (i / L) / H)).toInt()
        val pas = maxOf(1, t.l / L / 6); var s = 0
        for (dy in 0..5) for (dx in 0..5) { val p = t.pixels[(y0 + dy * pas).coerceAtMost(t.h - 1) * t.l + (x0 + dx * pas).coerceAtMost(t.l - 1)]; s += (p shr 16 and 255) + (p shr 8 and 255) + (p and 255) }
        s / 108
    }
    /** Part des cases qui ont nettement changé, de 0 à 1. */
    fun ecart(o: Empreinte) = v.indices.count { abs(v[it] - o.v[it]) > 12 } / v.size.toFloat()
    private companion object { const val L = 32; const val H = 14 }
}
