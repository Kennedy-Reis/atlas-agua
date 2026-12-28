#!/usr/bin/env bash
# Points a fresh Godot installation, such as a CI runner, to the JDK and the
# Android SDK, and creates a debug keystore.
#
#   JAVA_HOME=... ANDROID_HOME=... godot/tools/setup_android.sh
#
# It never replaces existing editor settings.
set -euo pipefail

: "${JAVA_HOME:?JAVA_HOME must point to JDK 17}"
: "${ANDROID_HOME:?ANDROID_HOME must point to the Android SDK}"
# The packages that the exporter of Godot 4.8 looks for.
for package in cmdline-tools/latest platform-tools build-tools/36.1.0 platforms/android-36; do
  if [[ ! -d "$ANDROID_HOME/$package" ]]; then
    echo "Missing Android SDK package: $package" >&2
    exit 1
  fi
done

settings="${XDG_CONFIG_HOME:-$HOME/.config}/godot/editor_settings-4.8.tres"
keystore="${XDG_DATA_HOME:-$HOME/.local/share}/godot/keystores/debug.keystore"

if [[ -e "$settings" ]]; then
  echo "$settings already exists: set the Android paths in the editor instead." >&2
  exit 1
fi

mkdir -p "$(dirname "$settings")" "$(dirname "$keystore")"
if [[ ! -f "$keystore" ]]; then
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$keystore" -storepass android \
    -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US"
fi

cat > "$settings" <<SETTINGS
[gd_resource type="EditorSettings" format=3]

[resource]
export/android/java_sdk_path = "$JAVA_HOME"
export/android/android_sdk_path = "$ANDROID_HOME"
export/android/debug_keystore = "$keystore"
export/android/debug_keystore_user = "androiddebugkey"
export/android/debug_keystore_pass = "android"
SETTINGS
echo "Wrote $settings"
