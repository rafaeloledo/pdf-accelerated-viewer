plugins {
    id("com.android.application")
}

android {
    namespace = "com.pdfconcursos.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.pdfconcursos.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
        }
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.input:input-motionprediction:1.0.1")
    implementation("com.squareup.okhttp3:okhttp:4.12.1")
}
