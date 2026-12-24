#!/usr/bin/env bash
# Construit et signe l'APK.
#   ANDROID_HOME  SDK Android avec « platforms;android-34 » et « build-tools;35.0.0 »
#   CLE           fichier de signature, créé s'il n'existe pas. À conserver : sans lui, une nouvelle
#                 version ne peut pas remplacer l'ancienne sur le téléphone.
#   URL_API       (tests seulement) autre adresse que celle d'Anthropic
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Indique le dossier du SDK Android dans ANDROID_HOME}"
CLE=${CLE:-$PWD/chineur.keystore}
MDP=${MDP:-chineur}
URL_API=${URL_API:-https://api.anthropic.com}
VERSION=$(node -p 'require("../package.json").version')
IFS=. read -r a b c <<<"$VERSION"
OUTILS=$ANDROID_HOME/build-tools/35.0.0
PLATEFORME=$ANDROID_HOME/platforms/android-34/android.jar
T=$PWD/construction
rm -rf "$T"; mkdir -p "$T"/{assets,res/values,res/drawable-nodpi,gen,classes}

cp -r ../public "$T/assets/public"
rm "$T/assets/public/sw.js"
cp -r res/. "$T/res/"
cp ../public/icones/icone-512.png "$T/res/drawable-nodpi/icone_avant.png"
echo "<resources><string name=\"csp\">default-src 'self'; connect-src $URL_API; img-src 'self' blob: data:; media-src 'self' blob:; object-src 'none'; base-uri 'none'</string></resources>" \
  | sed "s/'/\\\\'/g" > "$T/res/values/csp.xml"
npx esbuild ia-locale.js --bundle --format=esm --minify --target=chrome100 --platform=browser \
  --external:node:* --define:URL_API="\"$URL_API\"" --outfile="$T/assets/public/ia-locale.js" --log-level=warning

"$OUTILS/aapt2" compile --dir "$T/res" -o "$T/res.zip"
"$OUTILS/aapt2" link "$T/res.zip" -I "$PLATEFORME" --manifest AndroidManifest.xml -A "$T/assets" --java "$T/gen" \
  --min-sdk-version 29 --target-sdk-version 34 --version-code $((a * 10000 + b * 100 + c)) --version-name "$VERSION" -o "$T/base.apk"
javac -nowarn --release 11 -cp "$PLATEFORME" -d "$T/classes" $(find src "$T/gen" -name '*.java')
"$OUTILS/d8" --release --min-api 29 --lib "$PLATEFORME" --output "$T" $(find "$T/classes" -name '*.class')
(cd "$T" && zip -q base.apk classes.dex)
"$OUTILS/zipalign" -f 4 "$T/base.apk" "$T/aligne.apk"
[ -f "$CLE" ] || keytool -genkeypair -keystore "$CLE" -storetype PKCS12 -alias chineur -keyalg RSA -keysize 3072 \
  -validity 10000 -storepass "$MDP" -dname CN=Chineur
"$OUTILS/apksigner" sign --ks "$CLE" --ks-pass "pass:$MDP" --out chineur.apk "$T/aligne.apk"
rm -f chineur.apk.idsig
echo "APK prêt : $PWD/chineur.apk ($VERSION)"
