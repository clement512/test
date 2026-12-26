package fr.chefderaid.overlay

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.LinearLayout
import android.widget.TextView

val FOND = Color.parseColor("#191622")
val SURFACE = Color.parseColor("#272233")
val SURFACE_HAUTE = Color.parseColor("#383148")
val TEXTE = Color.parseColor("#F6F1E6")
val TEXTE_JEU = Color.parseColor("#EEDFC0")
val DISCRET = Color.parseColor("#B8AFC6")
val OR = Color.parseColor("#F2B632")
val VERT = Color.parseColor("#7DD98C")
val ROUGE = Color.parseColor("#FF8573")
val CIEL = Color.parseColor("#8CC4FF")
val TERRE = Color.parseColor("#E0A87C")

private val TITRE: Typeface = Typeface.create("sans-serif-condensed", Typeface.BOLD)

fun Context.dp(v: Int) = (v * resources.displayMetrics.density + .5f).toInt()

fun Context.forme(couleur: Int, rayon: Int = 10): Drawable =
    GradientDrawable().apply { setColor(couleur); cornerRadius = dp(rayon).toFloat() }

fun Context.texte(t: CharSequence, taille: Float = 14f, couleur: Int = TEXTE, titre: Boolean = false) = TextView(this).apply {
    text = t; textSize = taille; setTextColor(couleur)
    if (titre) typeface = TITRE
    setLineSpacing(0f, 1.1f)
}

fun Context.colonne(vararg v: View) = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; v.forEach { addView(it) } }
fun Context.ligne(vararg v: View) = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL; v.forEach { addView(it) } }

fun <T : View> T.marges(g: Int = 0, h: Int = 0, d: Int = 0, b: Int = 0, larg: Int = WRAP_CONTENT, poids: Float = 0f): T = apply {
    val l = if (poids > 0) 0 else larg
    layoutParams = LinearLayout.LayoutParams(l, WRAP_CONTENT, poids).apply {
        setMargins(context.dp(g), context.dp(h), context.dp(d), context.dp(b))
    }
}

fun <T : View> T.plein(h: Int = 0) = marges(h = h, larg = MATCH_PARENT)

fun <T : View> T.touche(fond: Int, rayon: Int = 10, action: () -> Unit): T = apply {
    background = RippleDrawable(ColorStateList.valueOf(0x40FFFFFF), context.forme(fond, rayon), null)
    isClickable = true; isFocusable = true
    setOnClickListener { action() }
}

/** Bouton d'au moins 48 dp. [fort] : action principale. */
fun Context.bouton(t: String, fort: Boolean = false, action: () -> Unit) =
    texte(t, 15f, if (fort) FOND else TEXTE, titre = true).apply {
        gravity = Gravity.CENTER; minHeight = dp(48); minWidth = dp(48); setPadding(dp(14), dp(6), dp(14), dp(6))
        accessibilityDelegate = CommeBouton
        touche(if (fort) OR else SURFACE_HAUTE, action = action)
    }

fun Context.pastille(t: String, actif: Boolean, action: () -> Unit) =
    texte(t, 13f, if (actif) FOND else TEXTE).apply {
        gravity = Gravity.CENTER; minHeight = dp(40); setPadding(dp(12), 0, dp(12), 0)
        isSelected = actif; accessibilityDelegate = CommeBouton
        touche(if (actif) OR else SURFACE_HAUTE, 20, action)
    }

object CommeBouton : View.AccessibilityDelegate() {
    override fun onInitializeAccessibilityNodeInfo(v: View, i: android.view.accessibility.AccessibilityNodeInfo) {
        super.onInitializeAccessibilityNodeInfo(v, i); i.className = "android.widget.Button"
    }
}

/** Range ses enfants à la ligne quand la largeur est dépassée. */
class Flux(c: Context) : ViewGroup(c) {
    private val e = c.dp(6)
    override fun onMeasure(w: Int, h: Int) {
        val larg = MeasureSpec.getSize(w)
        val haut = placer(larg) { v -> v.measure(MeasureSpec.makeMeasureSpec(larg, MeasureSpec.AT_MOST), MeasureSpec.UNSPECIFIED) }
        setMeasuredDimension(larg, haut)
    }
    override fun onLayout(ch: Boolean, l: Int, t: Int, r: Int, b: Int) { placer(r - l, true) {} }
    private fun placer(larg: Int, poser: Boolean = false, avant: (View) -> Unit): Int {
        var x = 0; var y = 0; var h = 0
        for (i in 0 until childCount) {
            val v = getChildAt(i); avant(v)
            if (x > 0 && x + v.measuredWidth > larg) { x = 0; y += h + e; h = 0 }
            if (poser) v.layout(x, y, x + v.measuredWidth, y + v.measuredHeight)
            x += v.measuredWidth + e; h = maxOf(h, v.measuredHeight)
        }
        return y + h
    }
}
