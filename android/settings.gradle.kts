pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "crossbearing"
include(":core")
// The app needs an Android SDK. The core module and its shared vector tests do not.
if (file("local.properties").exists() || !System.getenv("ANDROID_HOME").isNullOrEmpty()) include(":app")
