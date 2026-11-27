package app.crossbearing

import com.google.firebase.appcheck.AppCheckProviderFactory
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory

/** Debug builds print a debug token to logcat, to be registered in the Firebase console. */
object Attestation {
    const val NAME = "debug token"
    fun factory(): AppCheckProviderFactory = DebugAppCheckProviderFactory.getInstance()
}
