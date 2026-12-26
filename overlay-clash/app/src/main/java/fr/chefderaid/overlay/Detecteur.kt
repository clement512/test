package fr.chefderaid.overlay

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Repère les bâtiments sur une image, entièrement sur le téléphone. Le modèle rend une carte de centres au quart de la taille. */
class Detecteur(modele: ByteArray) : AutoCloseable {
    private val env = OrtEnvironment.getEnvironment()
    private val session = env.createSession(modele, OrtSession.SessionOptions().apply {
        setIntraOpNumThreads(3)
        // Entre deux analyses, les fils dorment au lieu d'attendre en boucle : la batterie compte.
        addConfigEntry("session.intra_op.allow_spinning", "0")
    })

    fun voir(t: Trame): List<Repere> {
        val l = (t.l + 31) / 32 * 32; val h = (t.h + 31) / 32 * 32
        val o = ByteArray(l * h * 3)
        for (y in 0 until t.h) for (x in 0 until t.l) {
            val p = t.pixels[y * t.l + x]; val i = (y * l + x) * 3
            o[i] = (p shr 16).toByte(); o[i + 1] = (p shr 8).toByte(); o[i + 2] = p.toByte()
        }
        val b = ByteBuffer.allocateDirect(o.size).order(ByteOrder.nativeOrder()).apply { put(o); rewind() }
        val r = ArrayList<Repere>()
        OnnxTensor.createTensor(env, b, longArrayOf(1, h.toLong(), l.toLong(), 3), ai.onnxruntime.OnnxJavaType.UINT8).use { e ->
            session.run(mapOf("image" to e)).use { s ->
                val f = (s[0] as OnnxTensor).floatBuffer; val cl = l / 4; val ch = h / 4
                for (b1 in Batiment.entries) for (i in 0 until cl * ch) {
                    val v = f.get(b1.ordinal * cl * ch + i)
                    if (v < SEUILS[b1.ordinal]) continue
                    val x = i % cl * 4 + 2f; val y = i / cl * 4 + 2f
                    // La barre d'armée montre des troupes, pas des bâtiments.
                    if (y < t.h * .85f && x < t.l) r += Repere(b1, x, y, v)
                }
            }
        }
        return trier(r)
    }

    override fun close() = session.close()

    companion object {
        private val SEUILS = floatArrayOf(.35f, .35f, .35f, .35f, .35f, .35f, .35f, .35f, .35f, .35f)

        /** Un seul HDV, un seul bâtiment par endroit, et pas plus que le jeu n'en permet. */
        fun trier(r: List<Repere>): List<Repere> {
            val g = ArrayList<Repere>()
            for (p in r.sortedByDescending { if (it.b == Batiment.AUTRE) it.sur - 1 else it.sur }) {
                val max = when (p.b) { Batiment.HDV, Batiment.AIGLE, Batiment.MONOLITHE, Batiment.CHATEAU -> 1; Batiment.DA -> 5; Batiment.INFERNO -> 3; Batiment.ARCX -> 4; Batiment.CATAPULTE, Batiment.SOUFFLEUR -> 2; else -> 200 }
                if (g.count { it.b == p.b } < max && g.none { kotlin.math.hypot(it.x - p.x, it.y - p.y) < 14 }) g += p
            }
            return g
        }
    }
}
