package fr.chefderaid.overlay

import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri

const val JEU = "com.supercell.clashofclans"

/** Réglages gardés sur le téléphone. Rien n'est envoyé sur internet : l'appli n'a pas la permission réseau. */
class Memoire(private val c: Context) {
    private val p = c.getSharedPreferences("chef", Context.MODE_PRIVATE)

    var hdv: Int
        get() = p.getInt("hdv", 0)
        set(v) = p.edit().putInt("hdv", v).apply()
    var voix: Boolean
        get() = p.getBoolean("voix", false)
        set(v) = p.edit().putBoolean("voix", v).apply()
    /** Demander la capture d'écran au lancement. */
    var vision: Boolean
        get() = p.getBoolean("vision", true)
        set(v) = p.edit().putBoolean("vision", v).apply()
    /** Largeur d'une carte de la barre d'armée par rapport à la hauteur de l'écran, 0 si inconnue. */
    var carte: Float
        get() = p.getFloat("carte", 0f)
        set(v) = p.edit().putFloat("carte", v).apply()
    val export: String get() = p.getString("export", "")!!
    val village: Village? get() = export.takeIf { it.isNotEmpty() }?.let(Moteur::lireExport)

    /** Lit l'export du village dans le presse-papiers. Ne marche que lorsque l'écran de l'appli est au premier plan. */
    fun importer(): Village? {
        val t = c.getSystemService(ClipboardManager::class.java).primaryClip?.takeIf { it.itemCount > 0 }
            ?.getItemAt(0)?.coerceToText(c)?.toString() ?: return null
        val v = Moteur.lireExport(t) ?: return null
        p.edit().putString("export", t).putInt("hdv", v.hdv).apply()
        return v
    }

    fun oublier() = p.edit().remove("export").apply()

    companion object {
        @Volatile private var moteur: Moteur? = null
        fun moteur(c: Context) = moteur ?: synchronized(this) {
            moteur ?: Moteur(c.assets.open("data.json").bufferedReader().use { it.readText() }).also { moteur = it }
        }

        fun ouvrirJeu(c: Context): Boolean {
            val i = c.packageManager.getLaunchIntentForPackage(JEU) ?: return false
            c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true
        }

        fun ouvrirLien(c: Context, lien: String): Boolean {
            val i = Intent(Intent.ACTION_VIEW, Uri.parse(lien)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            // D'abord le jeu directement, sinon le navigateur, qui renvoie vers le jeu.
            for (cible in listOf(Intent(i).setPackage(JEU), i)) try {
                c.startActivity(cible); return true
            } catch (_: android.content.ActivityNotFoundException) {}
            return false
        }
    }
}
