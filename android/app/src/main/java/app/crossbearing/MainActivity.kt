package app.crossbearing

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import app.crossbearing.core.Currency
import app.crossbearing.core.Dates
import app.crossbearing.core.Fix
import app.crossbearing.core.Parsed
import app.crossbearing.core.Rules
import app.crossbearing.core.Status
import kotlinx.coroutines.launch
import java.io.File
import java.util.UUID

val Chart = Color(0xFFF3F1EA)
val Ink = Color(0xFF0E1B2B)
val Ember = Color(0xFFE9A21B)
val Tide = Color(0xFF147A82)
val Signal = Color(0xFFFF5A1F)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Voyage.load(applicationContext)
        Voyage.watch()
        setContent { App() }
    }
}

@Composable
fun App() {
    var night by rememberSaveable { mutableStateOf(false) }
    var screen by rememberSaveable { mutableStateOf("voyage") }
    val colors = if (night) {
        darkColorScheme(primary = Color(0xFFF2CFC4), onPrimary = Color(0xFF160D0C), background = Color(0xFF160D0C), surface = Color(0xFF160D0C), onSurface = Color(0xFFF2CFC4), surfaceContainerHighest = Color(0xFF211514))
    } else {
        lightColorScheme(primary = Ink, onPrimary = Chart, background = Chart, surface = Chart, onSurface = Ink, surfaceContainerHighest = Color(0xFFFAF9F4))
    }
    MaterialTheme(colorScheme = colors) {
        Surface(Modifier.fillMaxSize()) {
            BackHandler(screen != "voyage") { screen = "voyage" }
            Column(Modifier.safeDrawingPadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Crossbearing", fontFamily = FontFamily.Serif, fontSize = 28.sp, modifier = Modifier.weight(1f).clickable { screen = "voyage" })
                    TextButton(onClick = { night = !night }) { Text(if (night) "Day" else "Night watch") }
                    TextButton(onClick = { screen = "probe" }) { Text("Probe") }
                }
                when {
                    screen == "probe" -> ProbeScreen()
                    screen.startsWith("item:") -> ItemScreen(screen.removePrefix("item:"))
                    else -> VoyageScreen { screen = "item:$it" }
                }
            }
        }
    }
}

@Composable
fun Panel(accent: Color? = null, content: @Composable () -> Unit) {
    Card(
        Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(if (accent == null) 1.dp else 2.dp, accent ?: Color(0x240E1B2B)),
        colors = CardDefaults.cardColors(),
    ) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { content() } }
}

/** Two bearing lines: a circle where they cross, a triangle where they miss. */
@Composable
fun Cross(fix: Fix) {
    val ink = MaterialTheme.colorScheme.onSurface
    Canvas(Modifier.size(64.dp)) {
        val w = size.width
        val missed = fix.status == Status.COCKED_HAT || fix.status == Status.NO_DATE
        if (fix.device != null) drawLine(Ember, Offset(w * 0.08f, w * (if (missed) 0.7f else 0.74f)), Offset(w * 0.92f, w * (if (missed) 0.36f else 0.26f)), 6f)
        if (fix.cloud != null) drawLine(Tide, Offset(w * 0.16f, w * 0.18f), Offset(w * 0.82f, w * 0.86f), 6f)
        if (missed && fix.device != null && fix.cloud != null) {
            val path = Path().apply {
                moveTo(w * 0.34f, w * 0.36f); lineTo(w * 0.7f, w * 0.48f); lineTo(w * 0.45f, w * 0.71f); close()
            }
            drawPath(path, Signal, style = Stroke(5f))
        }
        if (fix.via == "both" && fix.date != null) {
            drawCircle(Chart, w * 0.1f)
            drawCircle(ink, w * 0.1f, style = Stroke(5f))
        }
    }
}

@Composable
fun VoyageScreen(open: (String) -> Unit) {
    val state by Voyage.state.collectAsState()
    val scope = rememberCoroutineScope()
    var message by remember { mutableStateOf("") }
    val ship = state.ship
    if (ship == null) {
        var code by rememberSaveable { mutableStateOf("") }
        var name by rememberSaveable { mutableStateOf("") }
        var port by rememberSaveable { mutableStateOf("") }
        var eta by rememberSaveable { mutableStateOf(today()) }
        Text("A fix needs two bearings.", fontFamily = FontFamily.Serif, fontSize = 40.sp, lineHeight = 44.sp)
        Panel {
            Text("Join the bridge's voyage")
            OutlinedTextField(code, { code = it }, label = { Text("Join code") }, modifier = Modifier.fillMaxWidth())
            Button(
                enabled = Backend.configured && code.isNotBlank(),
                onClick = { scope.launch { message = runCatching { Voyage.join(code); "" }.getOrElse { it.message ?: "Not joined" } } },
            ) { Text("Join") }
            if (!Backend.configured) Text("This build has no Firebase project. A voyage stays on this phone.")
        }
        Panel {
            Text("Or start one on this phone")
            OutlinedTextField(name, { name = it }, label = { Text("Ship name") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(port, { port = it }, label = { Text("Arrival port") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(eta, { eta = it }, label = { Text("Arrival date, year-month-day") }, modifier = Modifier.fillMaxWidth())
            Button(
                enabled = name.isNotBlank() && port.isNotBlank() && Regex("\\d{4}-\\d{2}-\\d{2}").matches(eta),
                onClick = { Voyage.startLocal(name.trim(), port.trim(), eta) },
            ) { Text("Start") }
        }
        if (message.isNotEmpty()) Text(message, color = Signal)
        return
    }
    Text("${ship.name} to ${ship.port}, arrival ${ship.eta}", fontFamily = FontFamily.Serif, fontSize = 24.sp)
    if (state.note.isNotEmpty()) Text(state.note, fontSize = 13.sp)
    for (item in state.items.sortedBy { it.tag }) {
        val fix = fixFor(state, item)
        Panel {
            Row(Modifier.fillMaxWidth().clickable { open(item.id) }, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Cross(fix)
                Column {
                    Text(item.tag, fontFamily = FontFamily.Serif, fontSize = 22.sp)
                    Text("${Rules.all.getValue(item.itemClass).name}, ${item.location}", fontSize = 14.sp)
                    Text(fix.status.label.uppercase(), fontSize = 12.sp, color = if (fix.status == Status.FIX) MaterialTheme.colorScheme.onSurface else Signal)
                }
            }
        }
    }
    AddItem()
    TextButton(onClick = { Voyage.leave() }) { Text("Leave this voyage") }
}

@Composable
fun AddItem() {
    var tag by rememberSaveable { mutableStateOf("") }
    var location by rememberSaveable { mutableStateOf("") }
    var itemClass by rememberSaveable { mutableStateOf("extinguisher") }
    Panel {
        Text("Add an item")
        OutlinedTextField(tag, { tag = it.take(20) }, label = { Text("Tag") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(location, { location = it.take(60) }, label = { Text("Location") }, modifier = Modifier.fillMaxWidth())
        OutlinedButton(onClick = {
            val ids = Rules.all.keys.toList()
            itemClass = ids[(ids.indexOf(itemClass) + 1) % ids.size]
        }) { Text("Class: ${Rules.all.getValue(itemClass).name}. Tap to change") }
        Button(enabled = tag.isNotBlank() && location.isNotBlank(), onClick = {
            Voyage.putItem(Item("i-${UUID.randomUUID()}", tag.trim(), itemClass, "Deck", location.trim()))
            tag = ""
            location = ""
        }) { Text("Add") }
    }
}

@Composable
fun ItemScreen(id: String) {
    val state by Voyage.state.collectAsState()
    val item = state.items.find { it.id == id } ?: return Text("No such item.")
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val rule = Rules.all.getValue(item.itemClass)
    val fix = fixFor(state, item)
    var camera by rememberSaveable { mutableStateOf(false) }
    var unmetered by rememberSaveable { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var typed by rememberSaveable { mutableStateOf("") }

    Text("${item.tag} ${rule.name}", fontFamily = FontFamily.Serif, fontSize = 26.sp)
    Text("${item.location}. Paris MoU ${rule.pscCode}", fontSize = 13.sp)
    Panel {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Cross(fix)
            Column {
                Text(fix.status.label.uppercase())
                Text(fix.reason, fontSize = 14.sp)
                fix.validUntil?.let { Text("Holds until ${Dates.format(it)}", fontFamily = FontFamily.Monospace) }
            }
        }
    }
    Panel(Ember) {
        Text("First bearing, on this phone", fontSize = 12.sp)
        Text(fix.device?.printedText?.ifEmpty { "No readable date" } ?: "Not taken", fontFamily = FontFamily.Monospace, fontSize = 24.sp)
    }
    Panel(Tide) {
        Text("Second bearing, in the cloud", fontSize = 12.sp)
        Text(
            fix.cloud?.printedText?.ifEmpty { "No readable date" }
                ?: if (item.photoSha == null) "Not taken" else if (Backend.configured) "Waiting for signal" else "No cloud project in this build",
            fontFamily = FontFamily.Monospace, fontSize = 24.sp,
        )
    }

    if (camera) {
        CameraCapture { raw ->
            camera = false
            scope.launch {
                message = "Reading"
                message = runCatching {
                    val temp = File(context.cacheDir, "capture.jpg")
                    val sha = toJpeg(raw, temp)
                    temp.copyTo(Voyage.photo(context, sha), overwrite = true)
                    temp.delete()
                    raw.delete()
                    val updated = item.copy(photoSha = sha)
                    Voyage.putItem(updated)
                    Voyage.queueSecondBearing(context, updated.id, unmetered)
                    try {
                        val answer = Bearings.first(Voyage.photo(context, sha), rule.name)
                        Voyage.addReading(updated, sha, "device", answer)
                        Voyage.ledger(item.id, "device bearing", "ONLY_ON_DEVICE", answer.source, 0, answer.ms, true, "Read")
                        ""
                    } catch (e: Exception) {
                        Voyage.ledger(item.id, "device bearing", "ONLY_ON_DEVICE", "none", 0, 0, false, e.message ?: "failed")
                        e.message ?: "The first bearing failed"
                    }
                }.getOrElse { it.message ?: "The photo could not be read" }
            }
        }
    } else {
        Button(onClick = { camera = true }, modifier = Modifier.fillMaxWidth()) { Text("Photograph the label") }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Switch(unmetered, { unmetered = it })
            Text("Send photos on unmetered networks only", fontSize = 14.sp)
        }
    }
    if (message.isNotEmpty()) Text(message)

    if (item.photoSha != null && fix.status in setOf(Status.COCKED_HAT, Status.NO_DATE, Status.ONE_BEARING)) {
        val parsed = Dates.parsePrinted(typed)
        Panel(Signal) {
            Text("Look at the real label and type what is printed")
            OutlinedTextField(typed, { typed = it.take(40) }, label = { Text("Printed date") }, modifier = Modifier.fillMaxWidth())
            Button(enabled = parsed is Parsed.Date, onClick = {
                val role = rule.directRoles.first()
                Voyage.addReading(item, item.photoSha, "officer", Answer(typed.trim(), role, false, "officer", 0, 0), officer = "Deck officer")
                typed = ""
            }) { Text("Confirm as ${rule.directRoles.first().replace('_', ' ')} date") }
        }
    }
    val currency = fix.currency
    if (currency != null && currency != Currency.IN_DATE) {
        Button(onClick = { Voyage.putItem(item.copy(photoSha = null, generation = item.generation + 1)) }) { Text("I have replaced this item") }
    }
}

@Composable
fun CameraCapture(onPhoto: (File) -> Unit) {
    val context = LocalContext.current
    val owner = LocalLifecycleOwner.current
    var granted by remember { mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted = it }
    LaunchedEffect(Unit) { if (!granted) ask.launch(Manifest.permission.CAMERA) }
    if (!granted) {
        Text("The camera is needed to photograph a label.")
        return
    }
    val capture = remember { ImageCapture.Builder().build() }
    var error by remember { mutableStateOf("") }
    AndroidView(
        modifier = Modifier.fillMaxWidth().height(380.dp),
        factory = { ctx ->
            PreviewView(ctx).also { view ->
                val future = ProcessCameraProvider.getInstance(ctx)
                future.addListener({
                    val provider = future.get()
                    val preview = Preview.Builder().build().apply { surfaceProvider = view.surfaceProvider }
                    provider.unbindAll()
                    provider.bindToLifecycle(owner, CameraSelector.DEFAULT_BACK_CAMERA, preview, capture)
                }, ContextCompat.getMainExecutor(ctx))
            }
        },
    )
    Button(modifier = Modifier.fillMaxWidth(), onClick = {
        val file = File(context.cacheDir, "raw.jpg")
        capture.takePicture(
            ImageCapture.OutputFileOptions.Builder(file).build(),
            ContextCompat.getMainExecutor(context),
            object : ImageCapture.OnImageSavedCallback {
                override fun onImageSaved(results: ImageCapture.OutputFileResults) = onPhoto(file)
                override fun onError(exception: ImageCaptureException) {
                    error = exception.message ?: "Capture failed"
                }
            },
        )
    }) { Text("Take the photograph") }
    if (error.isNotEmpty()) Text(error, color = Signal)
}

/** Runs the platform checks and writes them to the screen and to logcat. */
@Composable
fun ProbeScreen() {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    var out by rememberSaveable { mutableStateOf("Not run.") }
    Text("What this phone can do", fontFamily = FontFamily.Serif, fontSize = 26.sp)
    Button(onClick = {
        scope.launch {
            val lines = mutableListOf(
                "manufacturer: ${Build.MANUFACTURER}",
                "model: ${Build.MODEL}",
                "android: ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})",
                "firebase project: ${if (Backend.configured) "configured" else "none"}",
                "app check: ${Attestation.NAME}",
            )
            fun show() {
                out = lines.joinToString("\n")
            }
            show()
            lines += runCatching { "on-device status: ${Bearings.name(Bearings.deviceStatus())}" }.getOrElse { "on-device status failed: ${it.message}" }
            show()
            runCatching { Bearings.download { out = lines.joinToString("\n") + "\ndownload: $it" } }
                .onFailure { lines += "download: ${it.message}" }
            lines += runCatching { Bearings.warmUp(); "status after download: ${Bearings.name(Bearings.deviceStatus())}" }.getOrElse { "warm up failed: ${it.message}" }
            if (Backend.configured) lines += runCatching { Backend.signIn(); "anonymous sign in: ok" }.getOrElse { "sign in failed: ${it.message}" }
            show()
            // One real cloud reading of a label drawn here, so no camera is needed to check the path.
            if (Backend.configured) {
                lines += runCatching {
                    val file = drawnLabel(context.cacheDir)
                    val answer = Bearings.second(file, "Distress flare or smoke signal")
                    file.delete()
                    "cloud reading of a drawn label (08/2028): ${answer.printedText.ifEmpty { "no date" }}, ${answer.role}, ${answer.source}, ${answer.ms} ms"
                }.getOrElse { "cloud reading failed: ${it.message}" }
                show()
            }
            Log.i("CrossbearingProbe", out)
        }
    }) { Text("Run the probe") }
    Panel { Text(out, fontFamily = FontFamily.Monospace, fontSize = 13.sp) }
}

fun drawnLabel(dir: File): File {
    val bitmap = Bitmap.createBitmap(900, 560, Bitmap.Config.ARGB_8888)
    val canvas = android.graphics.Canvas(bitmap)
    canvas.drawColor(android.graphics.Color.WHITE)
    val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.BLACK }
    paint.textSize = 42f
    canvas.drawText("ROCKET PARACHUTE FLARE", 60f, 120f, paint)
    paint.textSize = 32f
    canvas.drawText("EXPIRY DATE", 60f, 230f, paint)
    paint.textSize = 92f
    paint.typeface = android.graphics.Typeface.MONOSPACE
    canvas.drawText("08/2028", 60f, 340f, paint)
    return File(dir, "probe-label.jpg").also { file -> file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 90, it) } }
}
