#!/usr/bin/env bash
# ── Kalıcı Android imza anahtarı üret (tek sefer) ─────────────────────────────
# Amaç: her yeni APK aynı anahtarla imzalansın ki kullanıcı uygulamayı silip
# yeniden kurmak zorunda kalmasın. Android, imzası değişen APK'yı "farklı uygulama"
# sayar ve güncellemeyi reddeder ("paket ayrıştırılamadı" / imza çakışması).
#
# Kullanım:
#   ./scripts/make-keystore.sh                 # ~/.asmr-release.p12 üretir
#   ./scripts/make-keystore.sh /path/key.p12   # başka yere
#
# Sonra: base64 -w0 <dosya>  → GitHub → Settings → Secrets → ANDROID_KEYSTORE_BASE64
# (GitHub Actions bu secret'ı geri yükler, anahtar script'i değiştirmez.)
#
# ⚠️ Bu dosyayı kaybetme: kaybedersen yeni sürümler yeni imza alır, kullanıcı
#    uygulamayı kaldırıp yeniden kurmak zorunda kalır.
set -euo pipefail

OUT="${1:-$HOME/.asmr-release.p12}"
PASS="${KS_PASS:-asmr-release}"
ALIAS="${KEY_ALIAS:-asmr}"

[ -e "$OUT" ] && { echo "❌ $OUT zaten var. Önce yedekle veya başka yol ver."; exit 1; }

if command -v keytool >/dev/null 2>&1; then
  keytool -genkeypair -keystore "${OUT%.p12}.jks" -storetype JKS -alias "$ALIAS" \
    -keyalg RSA -keysize 4096 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=RainbowASMR001, OU=Studio, O=Tardigrad, L=Istanbul, C=TR"
  OUT="${OUT%.p12}.jks"
  echo "✅ JKS anahtar: $OUT"
else
  command -v openssl >/dev/null || { echo "❌ keytool veya openssl gerekli"; exit 1; }
  TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
  openssl req -x509 -newkey rsa:4096 -sha256 -days 10000 -nodes \
    -keyout "$TMP/key.pem" -out "$TMP/cert.pem" \
    -subj "/CN=RainbowASMR001/OU=Studio/O=Tardigrad/L=Istanbul/C=TR" >/dev/null 2>&1
  openssl pkcs12 -export -legacy -inkey "$TMP/key.pem" -in "$TMP/cert.pem" \
    -name "$ALIAS" -out "$OUT" -passout "pass:$PASS" >/dev/null 2>&1 || \
  openssl pkcs12 -export -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1 \
    -inkey "$TMP/key.pem" -in "$TMP/cert.pem" \
    -name "$ALIAS" -out "$OUT" -passout "pass:$PASS" >/dev/null 2>&1
  echo "✅ PKCS#12 anahtar: $OUT"
fi

echo
echo "Şimdi GitHub'a ekle:"
echo "  base64 -w0 \"$OUT\" | pbcopy        # macOS"
echo "  base64 -w0 \"$OUT\"                 # Linux (çıktıyı kopyala)"
echo "  → Settings → Secrets and variables → Actions → New secret → ANDROID_KEYSTORE_BASE64"
echo
echo "Yerel derleme için:"
echo "  KEYSTORE=\"$OUT\" KS_PASS=\"$PASS\" KEY_ALIAS=\"$ALIAS\" ./scripts/make-apk.sh"
