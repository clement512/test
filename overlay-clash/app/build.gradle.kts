import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Clé de signature locale, jamais versionnée. Sans elle, la version release est signée avec la clé de debug.
val signature = Properties().apply {
    rootProject.file("signature.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    namespace = "fr.chefderaid.overlay"
    compileSdk = 35
    defaultConfig {
        applicationId = "fr.chefderaid.overlay"
        minSdk = 26
        targetSdk = 35
        versionCode = 3
        versionName = "3.0"
        // Le moteur de reconnaissance est propre à chaque processeur : on ne garde que ceux des téléphones.
        ndk { abiFilters += (findProperty("abis") as String? ?: "arm64-v8a,armeabi-v7a").split(",") }
    }
    signingConfigs {
        if (!signature.isEmpty) create("perso") {
            storeFile = file(signature.getProperty("fichier"))
            storePassword = signature.getProperty("motdepasse")
            keyAlias = signature.getProperty("alias")
            keyPassword = signature.getProperty("motdepasse")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("perso") ?: signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

// Les tests lisent aussi les fichiers embarqués.
tasks.withType<Test>().configureEach { inputs.dir("src/main/assets") }

dependencies {
    implementation("com.microsoft.onnxruntime:onnxruntime-android:1.22.0")
    testImplementation("com.microsoft.onnxruntime:onnxruntime:1.22.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
