#!/bin/sh
# Builds the Android app without Gradle, using the tools in ../.android-tools. Everything it makes stays in .build here.
#   ./run-android.sh           build .build/android/BikeStuntCity.apk
#   ./run-android.sh install   build, then install and open it on a phone connected by USB
set -e
cd "$(dirname "$0")"
X=${ANDROID_TOOLS:-$PWD/../.android-tools/x}; BT=$X/bt/android-16; JAR=$X/pf/android-36/android.jar; O=$PWD/.build/android; ID=com.craigdanj.bmxcity
JAVA_HOME=$(ls -d "$X"/jdk/*/Contents/Home | head -1); HOME=$PWD/.build/home; ANDROID_USER_HOME=$HOME/.android; export JAVA_HOME HOME ANDROID_USER_HOME; PATH=$JAVA_HOME/bin:$PATH
KEY=android/debug.keystore # stays on this Mac: updates only install over a copy signed with the same key
rm -rf "$O"; mkdir -p "$O/gen" "$O/classes" "$O/dex" "$O/assets" "$ANDROID_USER_HOME"
cp -R game "$O/assets/game"; find "$O/assets" -name .DS_Store -delete
"$BT/aapt2" compile --dir android/res -o "$O/res.zip"
"$BT/aapt2" link -o "$O/base.apk" -I "$JAR" --manifest android/AndroidManifest.xml --java "$O/gen" -A "$O/assets" --auto-add-overlay "$O/res.zip"
javac -nowarn -Xlint:-options -source 11 -target 11 -encoding utf-8 -classpath "$JAR" -d "$O/classes" $(find android/src "$O/gen" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$O/dex" $(find "$O/classes" -name '*.class')
(cd "$O/dex" && zip -q -X "$O/base.apk" classes.dex)
"$BT/zipalign" -f -P 16 4 "$O/base.apk" "$O/aligned.apk"
[ -f $KEY ] || keytool -genkeypair -keystore $KEY -storepass android -keypass android -alias debug -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Bike Stunt City debug" 2>/dev/null
"$BT/apksigner" sign --ks $KEY --ks-pass pass:android --key-pass pass:android --out "$O/BikeStuntCity.apk" "$O/aligned.apk"
rm -f "$O/base.apk" "$O/aligned.apk"; ls -lh "$O/BikeStuntCity.apk" | awk '{print "Built " $9 " (" $5 ")"}'
if [ "$1" = install ]; then "$X/pt/platform-tools/adb" install -r "$O/BikeStuntCity.apk" && "$X/pt/platform-tools/adb" shell am start -n $ID/.GameActivity; fi
