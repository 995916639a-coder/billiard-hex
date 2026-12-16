import groovy.json.JsonSlurper

plugins {
    id("com.android.application") version "8.6.1"
}

val repository = rootProject.layout.projectDirectory.dir("..")
val packageJson = repository.file("package.json")
val packageMetadata = JsonSlurper().parseText(providers.fileContents(packageJson).asText.get()) as Map<*, *>
val webDist = repository.dir("dist")
val webAssets = layout.buildDirectory.dir("generated/web-assets")

android {
    namespace = "org.billiardhex.app"
    compileSdk = 35
    buildToolsVersion = "35.0.0"

    defaultConfig {
        applicationId = "org.billiardhex.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 6
        versionName = packageMetadata["version"] as String
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets.named("main") {
        assets.srcDir(webAssets)
    }
}

dependencies {
    implementation("androidx.activity:activity:1.8.1")
    testImplementation("junit:junit:4.13.2")

    // Kotlin 1.8 起已将 JDK 7/8 扩展合入标准库，旧版扩展包会带入重复类。
    constraints {
        implementation("org.jetbrains.kotlin:kotlin-stdlib-jdk7:1.8.0")
        implementation("org.jetbrains.kotlin:kotlin-stdlib-jdk8:1.8.0")
    }
}

val buildWeb by tasks.registering(Exec::class) {
    workingDir(repository)
    if (System.getProperty("os.name").startsWith("Windows")) {
        commandLine("cmd", "/c", "npm", "run", "build")
    } else {
        commandLine("npm", "run", "build")
    }
    inputs.dir(repository.dir("src"))
    inputs.dir(repository.dir("public"))
    inputs.dir(repository.dir("docs/media"))
    inputs.files(
        packageJson,
        repository.file("update.md"),
        repository.file("package-lock.json"),
        repository.file("index.html"),
        repository.file("vite.config.ts"),
        repository.file("tsconfig.json"),
    )
    outputs.dir(webDist)
}

val syncWebAssets by tasks.registering(Sync::class) {
    dependsOn(buildWeb)
    from(webDist)
    into(webAssets.map { it.dir("web") })
}

tasks.named("preBuild") {
    dependsOn(syncWebAssets)
}
