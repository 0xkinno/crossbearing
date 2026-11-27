import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// The Firebase project and the release key come from local.properties, which is never committed.
val local = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}
fun setting(name: String): String = local.getProperty(name) ?: System.getenv(name.replace('.', '_').uppercase()) ?: ""

android {
    namespace = "app.crossbearing"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.crossbearing"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
        for ((field, key) in listOf(
            "FIREBASE_API_KEY" to "firebase.apiKey",
            "FIREBASE_APP_ID" to "firebase.appId",
            "FIREBASE_PROJECT_ID" to "firebase.projectId",
        )) buildConfigField("String", field, "\"${setting(key)}\"")
    }

    signingConfigs {
        val store = setting("release.storeFile")
        if (store.isNotEmpty()) create("release") {
            storeFile = rootProject.file(store)
            storePassword = setting("release.storePassword")
            keyAlias = setting("release.keyAlias")
            keyPassword = setting("release.keyPassword")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release")
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin { jvmToolchain(17) }

dependencies {
    implementation(project(":core"))
    implementation(platform("com.google.firebase:firebase-bom:35.2.0"))
    implementation("com.google.firebase:firebase-ai:18.2.0")
    implementation("com.google.firebase:firebase-ai-ondevice:16.0.0-beta08")
    implementation("com.google.firebase:firebase-auth")
    implementation("com.google.firebase:firebase-firestore")
    implementation("com.google.firebase:firebase-config")
    implementation("com.google.firebase:firebase-appcheck-playintegrity")
    debugImplementation("com.google.firebase:firebase-appcheck-debug")

    implementation(platform("androidx.compose:compose-bom:2026.06.01"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.activity:activity-compose:1.12.4")
    implementation("androidx.camera:camera-camera2:1.6.2")
    implementation("androidx.camera:camera-lifecycle:1.6.2")
    implementation("androidx.camera:camera-view:1.6.2")
    implementation("androidx.work:work-runtime-ktx:2.11.2")
    implementation("androidx.exifinterface:exifinterface:1.4.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.10.2")
}
