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
VERSION_NAME="${VERSION_NAME:-1.0.1}"
VERSION_CODE="${VERSION_CODE:-2}"
APP_NAME="RainbowASMR001"
REMOTE="${REMOTE:-0}"
# İmza anahtarı önceliği: KEYSTORE env → repo içindeki kalıcı PKCS#12 → $HOME varsayılanı
DEFAULT_KS="$ROOT/android/asmr-release.p12"
KEYSTORE="${KEYSTORE:-$( [ -f "$DEFAULT_KS" ] && echo "$DEFAULT_KS" || echo "$HOME/.asmr-release.jks" )}"
KS_PASS="${KS_PASS:-asmr-release}"
KEY_ALIAS="${KEY_ALIAS:-asmr}"

# ── SDK / JDK keşfi ───────────────────────────────────────────────────────────
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1 || true)"
PLATFORM="$(ls -d "$SDK"/platforms/android-* 2>/dev/null | sort -V | tail -1 || true)"
[ -n "$BT" ] || { echo "❌ Android build-tools bulunamadı ($SDK/build-tools)"; exit 1; }
[ -n "$PLATFORM" ] || { echo "❌ Android platform bulunamadı ($SDK/platforms)"; exit 1; }
API="${PLATFORM##*/android-}"
# targetSdk: platform paketi "37.2-beta3" gibi olabilir → TAM SAYIYA indir (aksi halde APK ayrışmaz).
API_NUM="$(echo "$API" | grep -o '^[0-9]\+' || true)"
[ -n "$API_NUM" ] || API_NUM=34
TARGET="${TARGET_SDK:-$API_NUM}"
# Araçlar: seçilen build-tools dizininden (tek yerden) alınır.
APKSIGNER="$BT/apksigner"
ZIPALIGN="$BT/zipalign"
AAPT2="$BT/aapt2"
D8="$BT/d8"
command -v javac >/dev/null || { echo "❌ JDK (javac) yok"; exit 1; }
echo "SDK: $SDK  build-tools: ${BT##*/}  platform API: $API (targetSdk=$TARGET)"
for t in "$AAPT2" "$D8" "$ZIPALIGN" "$APKSIGNER"; do
  [ -x "$t" ] || { echo "❌ eksik araç: $t"; exit 1; }
done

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
  <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="$TARGET" />
  <uses-permission android:name="android.permission.INTERNET" />
  <uses-feature android:glEsVersion="0x00020000" android:required="true" />
  <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
  <supports-screens
      android:smallScreens="true"
      android:normalScreens="true"
      android:largeScreens="true"
      android:xlargeScreens="true"
      android:anyDensity="true" />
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
        // file:// üzerinden WebGL + yerel .obj/.gltf yüklemek için gerekli (API 16+ şart).
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setBlockNetworkImage(false);
        // WebGL'i yazılımsal kapatma; donanım hızlandırma manifest'te açık.
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        // Hata ayıklama: yüklenemeyen istekleri logcat'e yaz (sorun teşhisi için).
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, int code, String description, String failingUrl) {
                android.util.Log.e("ASMR", "Yükleme hatası " + code + ": " + description + " @ " + failingUrl);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                // Uygulama içinde kal: dış siteye çıkmak yerine kendi kabuğumuzda aç.
                return !url.startsWith("file://");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> request.grant(request.getResources()));
            }
        });

        setContentView(web);
        hideSystemUi();
        // file:// + allowFileAccessFromFileURLs → WebGL dokuları/taramalar yerelden yüklenebilir.
        // (file:///android_asset/ dosyaları Android'in WebView'ında güvenilir kabul edilir.)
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
"$AAPT2" compile --dir "$WORK/res" -o "$WORK/bin/res.zip"
mkdir -p "$WORK/gen"
"$AAPT2" link -o "$WORK/bin/app-unsigned.apk" \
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
"$D8" --release --min-api 24 --lib "$PLATFORM/android.jar" --output "$WORK/bin" \
  $CLASSES 2>&1 | tee "$WORK/d8.log"
# DİKKAT: `grep ... && { ... }` set -e altında grep başarısız olunca betiği öldürür.
if grep -qi "error" "$WORK/d8.log"; then
  echo "❌ d8 hata verdi:"; cat "$WORK/d8.log"; exit 1
fi
( cd "$WORK/bin" && zip -q -j -X app-unsigned.apk classes.dex )

echo "→ zipalign + apksigner"
KS_TYPE="jks"
case "$KEYSTORE" in *.p12|*.pfx|*.pkcs12) KS_TYPE="pkcs12" ;; esac
if [ ! -f "$KEYSTORE" ]; then
  if command -v keytool >/dev/null 2>&1; then
    keytool -genkeypair -v -keystore "$KEYSTORE" -alias "$KEY_ALIAS" \
      -keyalg RSA -keysize 4096 -validity 10000 \
      -storepass "$KS_PASS" -keypass "$KS_PASS" \
      -dname "CN=RainbowASMR001, OU=Studio, O=Tardigrad, L=Istanbul, C=TR"
  elif command -v openssl >/dev/null 2>&1; then
    # JDK yoksa: openssl ile PKCS#12 keystore (apksigner PKCS12'yi destekler)
    echo "   keytool yok → openssl ile PKCS#12 anahtar üretiliyor"
    KEYSTORE="${KEYSTORE%.jks}.p12"
    openssl req -x509 -newkey rsa:4096 -sha256 -days 10000 -nodes \
      -keyout "$WORK/key.pem" -out "$WORK/cert.pem" \
      -subj "/CN=RainbowASMR001/OU=Studio/O=Tardigrad/L=Istanbul/C=TR" >/dev/null 2>&1
    # OpenSSL 3 varsayılanı AES-256/PBKDF2 → apksigner okuyamaz. Önce -legacy dene, olmazsa düz.
    openssl pkcs12 -export -legacy -inkey "$WORK/key.pem" -in "$WORK/cert.pem" \
      -name "$KEY_ALIAS" -out "$KEYSTORE" -passout "pass:$KS_PASS" >/dev/null 2>&1 || \
    openssl pkcs12 -export -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1 \
      -inkey "$WORK/key.pem" -in "$WORK/cert.pem" \
      -name "$KEY_ALIAS" -out "$KEYSTORE" -passout "pass:$KS_PASS" >/dev/null 2>&1 || \
    openssl pkcs12 -export -inkey "$WORK/key.pem" -in "$WORK/cert.pem" \
      -name "$KEY_ALIAS" -out "$KEYSTORE" -passout "pass:$KS_PASS" >/dev/null 2>&1
    KS_TYPE="pkcs12"
    [ -s "$KEYSTORE" ] || { echo "❌ PKCS#12 anahtar üretilemedi"; exit 1; }
  else
    echo "❌ Anahtar üretmek için keytool veya openssl gerekli"; exit 1
  fi
  echo "   anahtar: $KEYSTORE (tür: $KS_TYPE) — BU DOSYAYI SAKLA, güncellemeler aynı anahtarı ister"
fi

SUFFIX=""
if [ "$REMOTE" = "1" ]; then SUFFIX="-remote"; fi
APK="$OUT/${APP_NAME}-${VERSION_NAME}${SUFFIX}.apk"
"$ZIPALIGN" -f -p 4 "$WORK/bin/app-unsigned.apk" "$WORK/bin/app-aligned.apk"
"$APKSIGNER" sign --ks "$KEYSTORE" --ks-type "$KS_TYPE" --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --min-sdk-version 24 --v1-signing-enabled true --v2-signing-enabled true \
  --out "$APK" "$WORK/bin/app-aligned.apk"
"$APKSIGNER" verify --print-certs "$APK" > "$WORK/verify.txt" 2>&1 && head -3 "$WORK/verify.txt"

# ── 4) Yapısal doğrulama: "paket ayrıştırılamadı" hatalarını derleme anında yakala ──
echo "→ doğrulama (manifest, dex, native lib, imza)"
"$AAPT2" dump badging "$APK" > "$WORK/badging.txt" 2>&1 || true
head -3 "$WORK/badging.txt"
cp "$WORK/badging.txt" "$OUT/badging-${VERSION_NAME}.txt" 2>/dev/null || true
grep -q "package: name='$PKG'" "$WORK/badging.txt" || { echo "❌ badging: paket adı okunamadı"; head -20 "$WORK/badging.txt"; exit 1; }
SDKINT="$(grep -o "sdkVersion:'[0-9]*'" "$WORK/badging.txt" | head -1 || true)"
echo "   $SDKINT"
if grep -qi "targetSdkVersion:'" "$WORK/badging.txt" && ! grep -q "targetSdkVersion:'[0-9]\+'" "$WORK/badging.txt"; then
  echo "❌ targetSdkVersion sayısal değil (Android paketi ayrıştıramaz):"; grep -i target "$WORK/badging.txt"; exit 1
fi
unzip -l "$APK" | grep -q "classes.dex" || { echo "❌ classes.dex yok"; exit 1; }
unzip -l "$APK" | grep -q "assets/index.html" || { echo "❌ assets/index.html yok"; exit 1; }
unzip -l "$APK" | grep -q "AndroidManifest.xml" || { echo "❌ AndroidManifest.xml yok"; exit 1; }
if unzip -l "$APK" | grep -q "lib/.*\.so"; then
  echo "   native lib: $(unzip -l "$APK" | grep -c "lib/.*\.so") dosya (ABI uyumu kontrol edilmeli)"
fi
"$APKSIGNER" verify "$APK" > /dev/null 2>&1 || { echo "❌ imza doğrulanamadı"; exit 1; }
echo "   imza + içerik doğrulandı"

echo "✅ APK hazır: $APK  ($(du -h "$APK" | cut -f1))"
echo "   Yükle:  adb install -r \"$APK\""
echo "   Yayınla: gh release create v$VERSION_NAME \"$APK\" --title \"RainbowASMR001 $VERSION_NAME\""
