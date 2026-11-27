package app.crossbearing

import android.content.Context
import app.crossbearing.core.Dates
import app.crossbearing.core.Decide
import app.crossbearing.core.Fix
import app.crossbearing.core.Parsed
import app.crossbearing.core.Prompts
import app.crossbearing.core.Reading
import app.crossbearing.core.Rules
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import com.google.firebase.Firebase
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.SetOptions
import com.google.firebase.firestore.firestore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.tasks.await
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

data class Item(
    val id: String,
    val tag: String,
    val itemClass: String,
    val deck: String,
    val location: String,
    val photoSha: String? = null,
    val generation: Int = 0,
)

data class Stored(val itemId: String, val photoSha: String, val generation: Int, val at: Long, val reading: Reading)

data class Ship(val id: String, val name: String, val port: String, val eta: String)

data class State(val ship: Ship? = null, val items: List<Item> = emptyList(), val readings: List<Stored> = emptyList(), val note: String = "")

fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

fun fixFor(state: State, item: Item): Fix {
    val readings = state.readings
        .filter { it.itemId == item.id && it.photoSha == item.photoSha && it.generation == item.generation }
        .sortedBy { it.at }
        .map { it.reading }
    val fix = Decide.decide(readings, Rules.all.getValue(item.itemClass), state.ship?.eta ?: today(), today(), Backend.marginDays)
    return if (item.generation > 0) Decide.rectify(fix) else fix
}

/**
 * The voyage on this phone. It is saved locally so the app works with no project at all; on a
 * joined voyage the same records are mirrored to Firestore, whose offline cache queues writes.
 */
object Voyage {
    val state = MutableStateFlow(State())
    private val listeners = mutableListOf<ListenerRegistration>()
    private lateinit var file: File

    fun photo(context: Context, sha: String) = File(context.filesDir, "$sha.jpg")

    private val joined get() = Backend.configured && state.value.ship?.id?.let { it != "local" } == true
    private fun ships() = Firebase.firestore.collection("ships")

    fun load(context: Context) {
        file = File(context.filesDir, "voyage.json")
        if (!file.exists()) return
        runCatching {
            val json = JSONObject(file.readText())
            val s = json.optJSONObject("ship")
            state.value = State(
                ship = s?.let { Ship(it.getString("id"), it.getString("name"), it.getString("port"), it.getString("eta")) },
                items = json.getJSONArray("items").objects().map {
                    Item(
                        it.getString("id"), it.getString("tag"), it.getString("itemClass"), it.getString("deck"), it.getString("location"),
                        it.optString("photoSha").ifEmpty { null }, it.optInt("generation"),
                    )
                },
                readings = json.getJSONArray("readings").objects().map {
                    Stored(
                        it.getString("itemId"), it.getString("photoSha"), it.getInt("generation"), it.getLong("at"),
                        Reading(it.getString("id"), it.getString("bearing"), it.getString("source"), it.getString("text"), it.getString("role"), it.getBoolean("abstained")),
                    )
                },
            )
        }
    }

    private fun JSONArray.objects() = (0 until length()).map { getJSONObject(it) }

    private fun save() {
        val s = state.value
        val json = JSONObject()
        s.ship?.let { json.put("ship", JSONObject().put("id", it.id).put("name", it.name).put("port", it.port).put("eta", it.eta)) }
        json.put("items", JSONArray(s.items.map {
            JSONObject().put("id", it.id).put("tag", it.tag).put("itemClass", it.itemClass).put("deck", it.deck)
                .put("location", it.location).put("photoSha", it.photoSha ?: "").put("generation", it.generation)
        }))
        json.put("readings", JSONArray(s.readings.map {
            JSONObject().put("itemId", it.itemId).put("photoSha", it.photoSha).put("generation", it.generation).put("at", it.at)
                .put("id", it.reading.id).put("bearing", it.reading.bearing).put("source", it.reading.source)
                .put("text", it.reading.printedText).put("role", it.reading.role).put("abstained", it.reading.abstained)
        }))
        file.writeText(json.toString())
    }

    private fun change(f: (State) -> State) {
        state.update(f)
        save()
    }

    fun startLocal(name: String, port: String, eta: String) = change { State(ship = Ship("local", name, port, eta)) }

    fun leave() {
        listeners.forEach { it.remove() }
        listeners.clear()
        change { State() }
    }

    /** Joins with the code shown on the web voyage board. */
    suspend fun join(code: String) {
        val match = Regex("^([A-HJ-NP-Z2-9]{8})-([A-HJ-NP-Z2-9]{10})$").find(code.trim().uppercase())
            ?: error("A join code looks like ABCD2345-EFGH6789JK")
        val (shipId, secret) = match.destructured
        val uid = Backend.signIn()
        val hash = MessageDigest.getInstance("SHA-256").digest(secret.toByteArray()).joinToString("") { "%02x".format(it) }
        ships().document(shipId).collection("members").document(uid)
            .set(mapOf("role" to "officer", "codeHash" to hash, "joinedAt" to FieldValue.serverTimestamp())).await()
        val ship = ships().document(shipId).get().await()
        change { State(ship = Ship(shipId, ship.getString("name")!!, ship.getString("etaPort")!!, ship.getString("eta")!!)) }
        watch()
    }

    fun watch() {
        if (!joined) return
        listeners.forEach { it.remove() }
        listeners.clear()
        val ship = ships().document(state.value.ship!!.id)
        listeners += ship.collection("items").addSnapshotListener { snap, _ ->
            val remote = snap?.documents?.map {
                Item(
                    it.id, it.getString("tag").orEmpty(), it.getString("itemClass") ?: "extinguisher", it.getString("deck").orEmpty(),
                    it.getString("location").orEmpty(), it.getString("photoSha"), it.getLong("generation")?.toInt() ?: 0,
                )
            } ?: return@addSnapshotListener
            change { s -> s.copy(items = (s.items.associateBy { it.id } + remote.associateBy { it.id }).values.toList()) }
        }
        listeners += ship.collection("readings").addSnapshotListener { snap, _ ->
            val remote = snap?.documents?.map {
                Stored(
                    it.getString("itemId").orEmpty(), it.getString("photoSha256").orEmpty(), it.getLong("generation")?.toInt() ?: 0,
                    it.getTimestamp("createdAt")?.toDate()?.time ?: System.currentTimeMillis(),
                    Reading(
                        it.id, it.getString("bearing").orEmpty(), it.getString("source").orEmpty(), it.getString("printedText").orEmpty(),
                        it.getString("role") ?: "unknown", it.getBoolean("abstained") ?: true,
                    ),
                )
            } ?: return@addSnapshotListener
            change { s ->
                val known = s.readings.map { it.reading.id }.toSet()
                s.copy(readings = s.readings + remote.filter { it.reading.id !in known })
            }
        }
    }

    fun putItem(item: Item) {
        change { s -> s.copy(items = s.items.filter { it.id != item.id } + item) }
        if (!joined) return
        val uid = com.google.firebase.auth.FirebaseAuth.getInstance().currentUser?.uid ?: return
        val data = mutableMapOf<String, Any?>(
            "tag" to item.tag, "itemClass" to item.itemClass, "deck" to item.deck, "location" to item.location,
            "photoSha" to item.photoSha, "generation" to item.generation, "createdBy" to uid, "createdAt" to System.currentTimeMillis(),
        )
        ships().document(state.value.ship!!.id).collection("items").document(item.id).set(data)
    }

    fun addReading(item: Item, sha: String, bearing: String, answer: Answer, officer: String? = null) {
        val id = "${bearing.first()}-${UUID.randomUUID()}"
        val reading = Reading(id, bearing, answer.source, answer.printedText, answer.role, answer.abstained)
        change { it.copy(readings = it.readings + Stored(item.id, sha, item.generation, System.currentTimeMillis(), reading)) }
        if (!joined) return
        val uid = com.google.firebase.auth.FirebaseAuth.getInstance().currentUser?.uid ?: return
        val parsed = (Dates.parsePrinted(answer.printedText) as? Parsed.Date)?.date
        val ship = ships().document(state.value.ship!!.id)
        ship.collection("readings").document(id).set(
            mapOf(
                "itemId" to item.id, "bearing" to bearing, "source" to answer.source, "printedText" to answer.printedText,
                "role" to answer.role, "parsed" to parsed?.let { mapOf("y" to it.y, "m" to it.m, "d" to it.d) },
                "abstained" to answer.abstained, "ms" to answer.ms, "bytesSent" to answer.bytesSent,
                "model" to if (bearing == "device") "gemini-nano" else if (bearing == "cloud") Backend.cloudModel else "officer",
                "photoSha256" to sha, "generation" to item.generation, "client" to "android", "promptVersion" to Prompts.VERSION,
                "officer" to officer, "uid" to uid, "createdAt" to FieldValue.serverTimestamp(),
            ),
        )
        if (bearing != "officer") {
            val counter = if (answer.source == "on_device") "onDevice" else "inCloud"
            Firebase.firestore.document("stats/global").set(mapOf(counter to FieldValue.increment(1)), SetOptions.merge())
        }
    }

    /** Listed in the shared ledger once the call has ended, with its outcome. */
    fun ledger(itemId: String, task: String, mode: String, source: String, bytes: Int, ms: Long, ok: Boolean, note: String) {
        change { it.copy(note = "$task: $note") }
        if (!joined) return
        val uid = com.google.firebase.auth.FirebaseAuth.getInstance().currentUser?.uid ?: return
        ships().document(state.value.ship!!.id).collection("ledger").document("l-${UUID.randomUUID()}").set(
            mapOf(
                "itemId" to itemId, "task" to task, "mode" to mode, "source" to source, "bytesSent" to bytes, "ms" to ms,
                "ok" to ok, "note" to note.take(300), "uid" to uid, "createdAt" to FieldValue.serverTimestamp(),
            ),
        )
    }

    fun queueSecondBearing(context: Context, itemId: String, unmeteredOnly: Boolean) {
        if (!Backend.configured) return
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(if (unmeteredOnly) NetworkType.UNMETERED else NetworkType.CONNECTED)
            .build()
        val work = OneTimeWorkRequestBuilder<SecondBearingWorker>()
            .setConstraints(constraints)
            .setInputData(workDataOf("itemId" to itemId))
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork("second-$itemId", ExistingWorkPolicy.REPLACE, work)
    }
}

/** Runs the cloud bearing when the network constraint is met, with nobody touching the phone. */
class SecondBearingWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        if (Voyage.state.value.ship == null) Voyage.load(applicationContext)
        val item = Voyage.state.value.items.find { it.id == inputData.getString("itemId") } ?: return Result.success()
        val sha = item.photoSha ?: return Result.success()
        val photo = Voyage.photo(applicationContext, sha)
        if (!photo.exists() || !Backend.secondBearingEnabled) return Result.success()
        val t0 = System.currentTimeMillis()
        return try {
            Backend.signIn()
            val answer = Bearings.second(photo, Rules.all.getValue(item.itemClass).name)
            Voyage.addReading(item, sha, "cloud", answer)
            Voyage.ledger(item.id, "cloud bearing", "ONLY_IN_CLOUD", answer.source, answer.bytesSent, answer.ms, true, "Read")
            Result.success()
        } catch (e: Exception) {
            Voyage.ledger(item.id, "cloud bearing", "ONLY_IN_CLOUD", "none", photo.length().toInt(), System.currentTimeMillis() - t0, false, "${e.message}, will retry")
            Result.retry()
        }
    }
}
