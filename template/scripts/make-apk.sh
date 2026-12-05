#!/usr/bin/env bash
# ── RainbowASMR001 → imzalı APK (kendi deposu / GitHub Releases için) ─────────
#
# Neden F-Droid değil? F-Droid ana deposu: Gradle ile kaynaktan derleme, %100 FOSS
# bağımlılık, ≥3 ay geliştirme geçmişi ve haftalarca inceleme ister; ayrıca "siteyi
# saran boş kabuk" uygulamaları kabul etmez. Bu yüzden kendi imzalı APK'mızı
# GitHub Releases'e koyuyoruz (F-Droid istemcisi de "depo ekle" ile alabilir).
#
# APK iki modda derlenir:
#   • assets modu (varsayılan) : dist-pages/ APK'nın içine gömülür → internet olmadan tam çalışır
#                                (54 MB tarama yüzünden APK ~55 MB olur)
#   • uzak mod  (REMOTE=1)     : sadece 1 MB'lık kabuk gömülür, varlıklar siteden yüklenir → küçük APK
#
# Gerekli: Android SDK (build-tools + platform), JDK 17+, keytool, zipalign, apksigner
# Kullanım:
#   ./scripts/make-apk.sh              # assets modu
#   REMOTE=1 ./scripts/make-apk.sh     # uzak mod
#   KEYSTORE=~/.asmr-release.jks ./scripts/make-apk.sh

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/../release"
PKG="dev.tardigrad.rainbowasmr001"
VERSION_NAME="1.0.0"
VERSION_CODE="1"
APP_NAME="RainbowASMR001"
REMOTE="${REMOTE:-0}"
KEYSTORE="${KEYSTORE:-$HOME/.asmr-release.jks}"
KS_PASS="${KS_PASS:-asmr-release}"
KEY_ALIAS="${KEY_ALIAS:-asmr}"

# ── SDK / JDK keşfi ───────────────────────────────────────────────────────────
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1 || true)"
PLATFORM="$(ls -d "$SDK"/platforms/android-* 2>/dev/null | sort -V | tail -1 || true)"
[ -n "$BT" ] || { echo "❌ Android build-tools bulunamadı ($SDK/build-tools)"; exit 1; }
[ -n "$PLATFORM" ] || { echo "❌ Android platform bulunamadı ($SDK/platforms)"; exit 1; }
API="${PLATFORM##*/android-}"
command -v javac >/dev/null || { echo "❌ JDK (javac) yok"; exit 1; }
echo "SDK: $SDK  build-tools: ${BT##*/}  API: $API"

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/src/$PKG" "$WORK/res/values" "$WORK/assets" "$WORK/bin" "$OUT"

# ── 1) Web varlıkları ─────────────────────────────────────────────────────────
if [ "$REMOTE" = "1" ]; then
  cp "$ROOT/public/index.html" "$WORK/assets/index.html"
else
  [ -d "$ROOT/dist-pages" ] || (cd "$ROOT" && npm run build:pages)
  cp -r "$ROOT/dist-pages/." "$WORK/assets/"
fi

# ── 2) Manifest + kaynaklar ───────────────────────────────────────────────────
cat > "$WORK/AndroidManifest.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="$PKG"
    android:versionCode="$VERSION_CODE"
    android:versionName="$VERSION_NAME">
  <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="$API" />
  <uses-permission android:name="android.permission.INTERNET" />
  <uses-feature android:glEsVersion="0x00020000" android:required="true" />
  <application
      android:label="@string/app_name"
      android:icon="@mipmap/ic_launcher"
      android:hardwareAccelerated="true"
      android:usesCleartextTraffic="false"
      android:allowBackup="true"
      android:theme="@android:style/Theme.Black.NoTitleBar.Fullscreen">
    <activity
        android:name="$PKG.MainActivity"
        android:exported="true"
        android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout"
        android:screenOrientation="fullSensor">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>
XML

cat > "$WORK/res/values/strings.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<resources><string name="app_name">$APP_NAME</string></resources>
XML

mkdir -p "$WORK/res/mipmap-xxxhdpi" "$WORK/res/mipmap-xxhdpi" "$WORK/res/mipmap-xhdpi" "$WORK/res/mipmap-hdpi"
cp "$ROOT/public/icons/icon-1024.png" "$WORK/res/mipmap-xxxhdpi/ic_launcher.png"
cp "$ROOT/public/icons/icon-512.png"  "$WORK/res/mipmap-xxhdpi/ic_launcher.png"
cp "$ROOT/public/icons/icon-192.png"  "$WORK/res/mipmap-xhdpi/ic_launcher.png"
cp "$ROOT/public/icons/icon-192.png"  "$WORK/res/mipmap-hdpi/ic_launcher.png"

cat > "$WORK/src/$PKG/MainActivity.java" <<'JAVA'
package dev.tardigrad.rainbowasmr001;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** WebGL stüdyosunu tam ekran WebView içinde çalıştıran ince kabuk. */
public class MainActivity extends Activity {
    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN,
                WindowManager.LayoutParams.FLAG_FULLSCREEN);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        // WebGL'i yazılımsal kapatma; donanım hızlandırma manifest'te açık.
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> request.grant(request.getResources()));
            }
        });

        setContentView(web);
        hideSystemUi();
        web.loadUrl("file:///android_asset/index.html");
    }

    private void hideSystemUi() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
JAVA

# ── 3) Derle: kaynaklar → dex → APK → hizala → imzala ─────────────────────────
echo "→ aapt2 / link"
"$BT/aapt2" compile --dir "$WORK/res" -o "$WORK/bin/res.zip"
mkdir -p "$WORK/gen"
"$BT/aapt2" link -o "$WORK/bin/app-unsigned.apk" \
  -I "$PLATFORM/android.jar" \
  --manifest "$WORK/AndroidManifest.xml" \
  -A "$WORK/assets" \
  --java "$WORK/gen" \
  "$WORK/bin/res.zip"

echo "→ javac"
mkdir -p "$WORK/classes"
# NOT: JDK 9+ ile -bootclasspath YASAK (exit 2). Sadece classpath olarak android.jar veriyoruz;
# d8 zaten min-api 24 için bytecode'u yeniden yazıyor. Java 8 bytecode hedefle (d8'in sürümü).
SRCS="$(find "$WORK/src" "$WORK/gen" -name '*.java' 2>/dev/null)"
echo "   kaynaklar: $(echo "$SRCS" | tr '\n' ' ')"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
  -classpath "$PLATFORM/android.jar" -d "$WORK/classes" $SRCS
CLASSES="$(find "$WORK/classes" -type f -name '*.class' 2>/dev/null)"
if [ -z "$CLASSES" ]; then
  echo "❌ javac hiç .class üretmedi — içerik:"; find "$WORK" -maxdepth 4 -type f | head -40; exit 1
fi
echo "   üretilen sınıflar: $(echo "$CLASSES" | tr '\n' ' ')"

echo "→ d8"
"$BT/d8" --release --min-api 24 --lib "$PLATFORM/android.jar" --output "$WORK/bin" \
  $CLASSES 2>&1 | tee "$WORK/d8.log"
# DİKKAT: `grep ... && { ... }` set -e altında grep başarısız olunca betiği öldürür.
if grep -qi "error" "$WORK/d8.log"; then
  echo "❌ d8 hata verdi:"; cat "$WORK/d8.log"; exit 1
fi
( cd "$WORK/bin" && zip -q -j -X app-unsigned.apk classes.dex )

echo "→ zipalign + apksigner"
[ -f "$KEYSTORE" ] || keytool -genkeypair -v -keystore "$KEYSTORE" -alias "$KEY_ALIAS" \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass "$KS_PASS" -keypass "$KS_PASS" \
  -dname "CN=RainbowASMR001, OU=Studio, O=Tardigrad, L=Istanbul, C=TR"

SUFFIX=""
if [ "$REMOTE" = "1" ]; then SUFFIX="-remote"; fi
APK="$OUT/${APP_NAME}-${VERSION_NAME}${SUFFIX}.apk"
"$BT/zipalign" -f -p 4 "$WORK/bin/app-unsigned.apk" "$WORK/bin/app-aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out "$APK" "$WORK/bin/app-aligned.apk"
"$BT/apksigner" verify --print-certs "$APK" > "$WORK/verify.txt" 2>&1 && head -3 "$WORK/verify.txt"

echo "✅ APK hazır: $APK  ($(du -h "$APK" | cut -f1))"
echo "   Yükle:  adb install -r \"$APK\""
echo "   Yayınla: gh release create v$VERSION_NAME \"$APK\" --title \"RainbowASMR001 $VERSION_NAME\""
