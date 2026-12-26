package fr.chefderaid.overlay

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.view.View
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

/**
 * Dessine sur le village, sans gêner les touches : le plan entier, ou seulement l'étape [etape] du guide.
 * Sans plan (armée non reconnue), entoure les cibles et montre le côté conseillé.
 */
class Marques(c: Context, private val carte: Carte, private val attaque: Attaque, private val plan: Strategie?, private val etape: Int?, vue: Recalage) : View(c) {
    /** Où se trouve maintenant le village : les repères le suivent quand le joueur bouge ou zoome. */
    var vue = vue; set(v) { field = v; invalidate() }
    private val trait = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    private val plein = Paint(Paint.ANTI_ALIAS_FLAG)
    private val chiffre = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = FOND; textAlign = Paint.Align.CENTER; typeface = Typeface.DEFAULT_BOLD }
    private val d = resources.displayMetrics.density
    private fun px(x: Float) = vue.x(x) * width / 1280f
    private fun py(y: Float) = vue.y(y) * width / 1280f

    override fun onDraw(k: Canvas) {
        if (plan == null) return conseil(k)
        carte.hdv?.let { cercle(k, px(it.x), py(it.y), 18 * d, OR) }
        val montrees = plan.etapes.withIndex().filter { etape == null || it.index == etape }
        // Pendant le guide, le trajet reste visible à toutes les étapes.
        if (etape != null) plan.etapes.flatMap { it.dessins }.filterIsInstance<Trajet>().forEach { fleche(k, it.points, .6f) }
        for ((i, e) in montrees) for (z in e.dessins) if (z is Zone) {
            val c = when (z.nature) { Nature.RAGE -> VIOLET; Nature.SOIN -> OR; Nature.GEL -> CIEL; Nature.FOUDRE -> BLEU; Nature.AUTRE -> VERT }
            val r = z.r * vue.k * width / 1280f
            if (etape != null) { plein.color = c and 0x00FFFFFF or (0x38 shl 24); k.drawCircle(px(z.x), py(z.y), r, plein) }
            cercle(k, px(z.x), py(z.y), r, c, if (etape == null) .7f else 1f)
            if (etape == null) numero(k, px(z.x), py(z.y) - r, i + 1, c, 8 * d)
        }
        for ((i, e) in montrees) for (z in e.dessins) when (z) {
            is Front -> { ligne(k, z.points); z.points[z.points.size / 2].let { numero(k, px(it.first), py(it.second), i + 1, OR, 12 * d) } }
            is Trajet -> if (etape == null) fleche(k, z.points, 1f)
            else -> {}
        }
        for ((i, e) in montrees) for (z in e.dessins) if (z is Pose) numero(k, px(z.x), py(z.y), i + 1, OR, (if (etape == null) 11 else 15) * d)
    }

    private fun conseil(k: Canvas) {
        for (r in carte.reperes) when (r.b) {
            Batiment.HDV -> cercle(k, px(r.x), py(r.y), 22 * d, OR)
            Batiment.DA -> cercle(k, px(r.x), py(r.y), 15 * d, CIEL)
            Batiment.INFERNO, Batiment.AIGLE, Batiment.MONOLITHE -> cercle(k, px(r.x), py(r.y), 15 * d, ROUGE)
            else -> {}
        }
        fleche(k, listOf(attaque.x to attaque.y, attaque.versX to attaque.versY), 1f)
    }

    private fun cercle(k: Canvas, x: Float, y: Float, r: Float, couleur: Int, f: Float = 1f) {
        trait.color = Color.BLACK; trait.strokeWidth = 5 * d * f; k.drawCircle(x, y, r, trait)
        trait.color = couleur; trait.strokeWidth = 3 * d * f; k.drawCircle(x, y, r, trait)
    }

    private fun numero(k: Canvas, x: Float, y: Float, n: Int, couleur: Int, r: Float) {
        plein.color = Color.BLACK; k.drawCircle(x, y, r + 1.5f * d, plein)
        plein.color = couleur; k.drawCircle(x, y, r, plein)
        chiffre.textSize = r * 1.4f; k.drawText("$n", x, y + r * .5f, chiffre)
    }

    private fun ligne(k: Canvas, points: List<Pair<Float, Float>>) {
        val f = Path(); points.forEachIndexed { i, (x, y) -> if (i == 0) f.moveTo(px(x), py(y)) else f.lineTo(px(x), py(y)) }
        trait.color = Color.BLACK; trait.strokeWidth = 9 * d; k.drawPath(f, trait)
        trait.color = OR; trait.strokeWidth = 5 * d; k.drawPath(f, trait)
    }

    private fun fleche(k: Canvas, points: List<Pair<Float, Float>>, e: Float) {
        // Le départ est toujours visible à l'écran avant tout déplacement de la vue.
        val m = 20 * d * 1280f / width; val bas = height * .82f * 1280f / width
        val p = points.mapIndexed { i, (x, y) -> if (i == 0) px(x.coerceIn(m, 1280 - m)) to py(y.coerceIn(m, bas)) else px(x) to py(y) }
        val (x0, y0) = p[p.size - 2]; val (x1, y1) = p.last(); val g = atan2(y1 - y0, x1 - x0); val t = 18 * d * (e + 1) / 2
        val tete = Path().apply { moveTo(x1, y1); lineTo(x1 - t * cos(g - .5f), y1 - t * sin(g - .5f)); lineTo(x1 - t * cos(g + .5f), y1 - t * sin(g + .5f)); close() }
        val corps = Path().apply { moveTo(p[0].first, p[0].second); for (q in p.drop(1).dropLast(1)) lineTo(q.first, q.second); lineTo(x1 - t * .8f * cos(g), y1 - t * .8f * sin(g)) }
        trait.color = Color.BLACK; trait.strokeWidth = 8 * d * e; k.drawPath(corps, trait); trait.strokeWidth = 4 * d; k.drawPath(tete, trait)
        trait.color = TEXTE_JEU; trait.strokeWidth = 4.5f * d * e; k.drawPath(corps, trait)
        plein.color = TEXTE_JEU; k.drawPath(tete, plein)
    }

    private companion object { val VIOLET = Color.parseColor("#D58BFF"); val BLEU = Color.parseColor("#4F8DFF") }
}
