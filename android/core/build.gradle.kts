plugins { id("org.jetbrains.kotlin.jvm") }

kotlin { jvmToolchain(17) }

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.9.0")
}

tasks.test {
    systemProperty("vectors", rootDir.resolve("../spec/vectors").absolutePath)
    inputs.dir(rootDir.resolve("../spec/vectors"))
    testLogging { events("passed", "failed") }
}
