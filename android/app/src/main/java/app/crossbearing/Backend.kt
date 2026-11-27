package app.crossbearing

import android.app.Application
import android.content.Context
import com.google.firebase.Firebase
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.appcheck.appCheck
import com.google.firebase.auth.auth
import com.google.firebase.initialize
import com.google.firebase.remoteconfig.remoteConfig
import com.google.firebase.remoteconfig.remoteConfigSettings
import kotlinx.coroutines.tasks.await

class CrossbearingApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Backend.start(this)
    }
}

object Backend {
    /** True when this build was given a Firebase project in local.properties. */
    val configured: Boolean
        get() = BuildConfig.FIREBASE_API_KEY.isNotEmpty() && BuildConfig.FIREBASE_APP_ID.isNotEmpty() &&
            BuildConfig.FIREBASE_PROJECT_ID.isNotEmpty()

    private val defaults: Map<String, Any> = mapOf(
        "cloud_model" to "gemini-3.5-flash-lite",
        "cloud_timeout_ms" to 12000L,
        "eta_margin_days" to 30L,
        "second_bearing_enabled" to true,
    )

    fun start(context: Context) {
        if (FirebaseApp.getApps(context).isNotEmpty()) return
        // Without a project the on-device bearing still works; no cloud call is ever made.
        val options = FirebaseOptions.Builder()
            .setApiKey(BuildConfig.FIREBASE_API_KEY.ifEmpty { "unconfigured" })
            .setApplicationId(BuildConfig.FIREBASE_APP_ID.ifEmpty { "1:0:android:0" })
            .setProjectId(BuildConfig.FIREBASE_PROJECT_ID.ifEmpty { "unconfigured" })
            .build()
        Firebase.initialize(context, options)
        if (!configured) return
        Firebase.appCheck.installAppCheckProviderFactory(Attestation.factory())
        Firebase.remoteConfig.apply {
            setConfigSettingsAsync(remoteConfigSettings { minimumFetchIntervalInSeconds = 3600 })
            setDefaultsAsync(defaults)
            fetchAndActivate()
        }
    }

    val cloudModel: String
        get() = if (configured) Firebase.remoteConfig.getString("cloud_model").ifEmpty { "gemini-3.5-flash-lite" } else "gemini-3.5-flash-lite"
    val cloudTimeoutMs: Long
        get() = if (configured) Firebase.remoteConfig.getLong("cloud_timeout_ms").takeIf { it > 0 } ?: 12000L else 12000L
    val marginDays: Int
        get() = if (configured) Firebase.remoteConfig.getLong("eta_margin_days").toInt() else 30
    val secondBearingEnabled: Boolean
        get() = !configured || Firebase.remoteConfig.getBoolean("second_bearing_enabled")

    suspend fun signIn(): String {
        check(configured) { "This build has no Firebase project" }
        Firebase.auth.currentUser?.let { return it.uid }
        return Firebase.auth.signInAnonymously().await().user!!.uid
    }
}
