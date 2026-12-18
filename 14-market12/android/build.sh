#!/usr/bin/env bash
# Usage: ANDROID_JAR=... BUILD_TOOLS=... BUNDLETOOL_JAR=... bash android/build.sh OUTPUT_DIRECTORY
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.."; pwd)
OUT=$(realpath -m "${1:-$ROOT/android-output}")
mkdir -p "$OUT"
TMP=$(mktemp -d);trap 'rm -rf "$TMP"' EXIT
ART="$ROOT/android/src/main"
mkdir -p "$TMP"/{classes,dex,bundle/{manifest,dex}}
"$BUILD_TOOLS/aapt2" compile --dir "$ART/res" -o "$TMP/res.zip"
if command -v javac >/dev/null; then
 javac -source 8 -target 8 -Xlint:-options -classpath "$ANDROID_JAR" -d "$TMP/classes" "$ART/java/com/market12/sim/MainActivity.java"
else
 java -jar "${ECJ_JAR:?Set ECJ_JAR or install a JDK}" -8 -nowarn -proc:none -classpath "$ANDROID_JAR" -d "$TMP/classes" "$ART/java/com/market12/sim/MainActivity.java"
fi
(cd "$TMP/classes"; zip -qr "$TMP/classes.jar" .)
"$BUILD_TOOLS/d8" --min-api 26 --lib "$ANDROID_JAR" --output "$TMP/dex" "$TMP/classes.jar"
"$BUILD_TOOLS/aapt2" link --proto-format -I "$ANDROID_JAR" --manifest "$ART/AndroidManifest.xml" -A "$ROOT/dist" -R "$TMP/res.zip" -o "$TMP/proto.zip"
unzip -qo "$TMP/proto.zip" -d "$TMP/bundle"
mv "$TMP/bundle/AndroidManifest.xml" "$TMP/bundle/manifest/"
cp "$TMP/dex/classes.dex" "$TMP/bundle/dex/"
(cd "$TMP/bundle"; zip -qr "$TMP/base.zip" .)
java -jar "$BUNDLETOOL_JAR" build-bundle --modules="$TMP/base.zip" --output="$OUT/Market12-Play-unsigned.aab" --overwrite
java -jar "$BUNDLETOOL_JAR" validate --bundle="$OUT/Market12-Play-unsigned.aab"
"$BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest "$ART/AndroidManifest.xml" -A "$ROOT/dist" -R "$TMP/res.zip" -o "$TMP/base.apk"
(cd "$TMP/dex"; zip -q "$TMP/base.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f 4 "$TMP/base.apk" "$TMP/aligned.apk"
if [[ -n "${TEST_KEYSTORE:-}" ]]; then
 "$BUILD_TOOLS/apksigner" sign --ks "$TEST_KEYSTORE" --ks-key-alias market12-test --ks-pass pass:android --out "$OUT/Market12-test.apk" "$TMP/aligned.apk"
 "$BUILD_TOOLS/apksigner" verify --verbose "$OUT/Market12-test.apk"
 "$BUILD_TOOLS/aapt2" dump badging "$OUT/Market12-test.apk" | grep -E "^(package:|sdkVersion:|targetSdkVersion:|launchable-activity:)"
fi
