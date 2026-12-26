package fr.chefderaid.overlay

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.view.View
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

/** Entoure les cibles et montre le côté d'attaque, directement sur le village. Laisse passer les touches. */
class Marques(c: Context, private val carte: Carte, private val attaque: Attaque) : View(c) {
    private val trait = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val plein = Paint(Paint.ANTI_ALIAS_FLAG)

    override fun onDraw(k: Canvas) {
        val e = width / 1280f; val d = resources.displayMetrics.density
        fun cercle(x: Float, y: Float, r: Float, couleur: Int) {
            trait.color = Color.BLACK; trait.strokeWidth = 5 * d; k.drawCircle(x, y, r, trait)
            trait.color = couleur; trait.strokeWidth = 3 * d; k.drawCircle(x, y, r, trait)
        }
        for (r in carte.reperes) when (r.b) {
            Batiment.HDV -> cercle(r.x * e, r.y * e, 22 * d, OR)
            Batiment.DA -> cercle(r.x * e, r.y * e, 15 * d, CIEL)
            Batiment.INFERNO, Batiment.AIGLE, Batiment.MONOLITHE -> cercle(r.x * e, r.y * e, 15 * d, ROUGE)
            else -> {}
        }
        // Flèche : du bord du village vers l'intérieur, toujours visible à l'écran.
        val m = 26 * d
        val x1 = attaque.versX * e; val y1 = attaque.versY * e
        val x0 = (attaque.x * e).coerceIn(m, width - m); val y0 = (attaque.y * e).coerceIn(m, height * .82f)
        val g = atan2(y1 - y0, x1 - x0); val pointe = 20 * d
        val f = Path().apply {
            moveTo(x1, y1)
            lineTo(x1 - pointe * cos(g - .5f), y1 - pointe * sin(g - .5f)); lineTo(x1 - pointe * cos(g + .5f), y1 - pointe * sin(g + .5f)); close()
        }
        val xf = x1 - pointe * .8f * cos(g); val yf = y1 - pointe * .8f * sin(g)
        trait.strokeCap = Paint.Cap.ROUND
        trait.color = Color.BLACK; trait.strokeWidth = 11 * d; k.drawLine(x0, y0, xf, yf, trait); trait.strokeWidth = 4 * d; k.drawPath(f, trait)
        trait.color = OR; trait.strokeWidth = 7 * d; k.drawLine(x0, y0, xf, yf, trait)
        plein.color = OR; k.drawPath(f, plein)
    }
}
