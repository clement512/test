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
        versionCode = 1
        versionName = "1.0"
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
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("perso") ?: signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
