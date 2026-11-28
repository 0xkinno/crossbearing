@file:OptIn(PublicPreviewAPI::class)

package app.crossbearing

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import androidx.exifinterface.media.ExifInterface
import app.crossbearing.core.Prompts
import com.google.firebase.Firebase
import com.google.firebase.ai.InferenceMode
import com.google.firebase.ai.InferenceSource
import com.google.firebase.ai.OnDeviceConfig
import com.google.firebase.ai.ai
import com.google.firebase.ai.ondevice.FirebaseAIOnDevice
import com.google.firebase.ai.ondevice.OnDeviceModelStatus
import com.google.firebase.ai.type.GenerativeBackend
import com.google.firebase.ai.type.PublicPreviewAPI
import com.google.firebase.ai.type.RequestOptions
import com.google.firebase.ai.type.Schema
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.security.MessageDigest

val ROLES = listOf("next_service", "expiry", "manufacture", "last_service", "hydro_test", "unknown")

data class Answer(val printedText: String, val role: String, val abstained: Boolean, val source: String, val ms: Long, val bytesSent: Int)

/** Mirror of parseModelReading: anything malformed is an abstention, never a guess. */
fun parseAnswer(raw: String): Triple<String, String, Boolean> {
    val abstain = Triple("", "unknown", true)
    val start = raw.indexOf('{')
    val end = raw.lastIndexOf('}')
    if (start < 0 || end <= start) return abstain
    return runCatching {
        val json = JSONObject(raw.substring(start, end + 1))
        val text = (json.get("printedText") as String).trim().take(60)
        val readable = json.get("readable") as Boolean
        val role = json.optString("role").takeIf { it in ROLES } ?: "unknown"
        if (readable && text.isNotEmpty()) Triple(text, role, false) else Triple("", role, true)
    }.getOrDefault(abstain)
}

/** Re-encodes a capture to an upright JPEG, long edge 1280 at most. Metadata is not carried over. */
fun toJpeg(source: File, target: File): String {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(source.path, bounds)
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 1280) sample *= 2
    val decoded = BitmapFactory.decodeFile(source.path, BitmapFactory.Options().apply { inSampleSize = sample })
        ?: error("This photo could not be opened")
    val scale = minOf(1f, 1280f / maxOf(decoded.width, decoded.height))
    val matrix = Matrix().apply {
        postScale(scale, scale)
        postRotate(ExifInterface(source.path).rotationDegrees.toFloat())
    }
    val upright = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
    val bytes = ByteArrayOutputStream().also { upright.compress(Bitmap.CompressFormat.JPEG, 85, it) }.toByteArray()
    target.writeBytes(bytes)
    return MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
}

object Bearings {
    private const val QUESTION_SUFFIX = "Answer only with JSON containing printedText, role, itemGuess and readable."

    private val device by lazy {
        Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(
            modelName = Backend.cloudModel,
            onDeviceConfig = OnDeviceConfig(mode = InferenceMode.ONLY_ON_DEVICE, maxOutputTokens = 200, temperature = 0f),
        )
    }

    suspend fun deviceStatus(): OnDeviceModelStatus = FirebaseAIOnDevice.checkStatus()

    /** The SDK's status values do not print their names. */
    fun name(status: OnDeviceModelStatus): String = when (status) {
        OnDeviceModelStatus.AVAILABLE -> "AVAILABLE"
        OnDeviceModelStatus.DOWNLOADABLE -> "DOWNLOADABLE"
        OnDeviceModelStatus.DOWNLOADING -> "DOWNLOADING"
        OnDeviceModelStatus.UNAVAILABLE -> "UNAVAILABLE"
        else -> "UNKNOWN"
    }

    suspend fun download(progress: (String) -> Unit) {
        FirebaseAIOnDevice.download().collect { progress(it.javaClass.simpleName) }
    }

    suspend fun warmUp() {
        if (deviceStatus() == OnDeviceModelStatus.AVAILABLE) device.onDeviceExtension?.warmUp()
    }

    /** The first bearing. Status is checked first, so an absent model means no call at all. */
    suspend fun first(jpeg: File, itemName: String): Answer {
        val status = deviceStatus()
        check(status == OnDeviceModelStatus.AVAILABLE) {
            "This phone has no ready on-device model. First bearing skipped; the cloud bearing and your eyes will fix this date."
        }
        val bitmap = BitmapFactory.decodeFile(jpeg.path)
        val t0 = System.nanoTime()
        val response = device.generateContent(
            content {
                image(bitmap)
                text("${Prompts.SYSTEM}\n${Prompts.read(itemName)}\n$QUESTION_SUFFIX")
            },
        )
        check(response.inferenceSource == InferenceSource.ON_DEVICE) { "The device bearing was answered off the device and is discarded" }
        val (text, role, abstained) = parseAnswer(response.text.orEmpty())
        return Answer(text, role, abstained, "on_device", (System.nanoTime() - t0) / 1_000_000, 0)
    }

    /** The second bearing: the same photo, a different and larger model, with its own timeout. */
    suspend fun second(jpeg: File, itemName: String): Answer {
        val model = Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(
            modelName = Backend.cloudModel,
            generationConfig = generationConfig {
                responseMimeType = "application/json"
                responseSchema = Schema.obj(
                    mapOf(
                        "printedText" to Schema.string(),
                        "role" to Schema.enumeration(ROLES),
                        "itemGuess" to Schema.string(),
                        "readable" to Schema.boolean(),
                    ),
                )
                temperature = 0f
            },
            systemInstruction = content { text(Prompts.SYSTEM) },
            requestOptions = RequestOptions(timeoutInMillis = Backend.cloudTimeoutMs),
            onDeviceConfig = OnDeviceConfig(mode = InferenceMode.ONLY_IN_CLOUD),
        )
        val bytes = jpeg.readBytes()
        val t0 = System.nanoTime()
        val response = model.generateContent(
            content {
                text(Prompts.read(itemName))
                inlineData(bytes, "image/jpeg")
            },
        )
        check(response.inferenceSource == InferenceSource.IN_CLOUD) { "The cloud bearing was not answered in the cloud and is discarded" }
        val (text, role, abstained) = parseAnswer(response.text.orEmpty())
        return Answer(text, role, abstained, "in_cloud", (System.nanoTime() - t0) / 1_000_000, bytes.size)
    }
}
