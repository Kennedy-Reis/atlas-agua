#!/usr/bin/env bash
# Installs the pinned Godot editor and the export templates this project uses.
# Linux x86_64 only.
#
#   godot/tools/install_godot.sh DIRECTORY
#
# The editor ends up in DIRECTORY/godot. A cached DIRECTORY is used as it is.
set -euo pipefail

VERSION="4.8-stable"
EDITOR_SHA512="3b56f9fe8f0ea24c9af9ed820d6f7897664aef4aa0fba5fa8cfc2ed6022782bba1a7a1ca69b940e680b0e942b3e154c651db1609c9eb9c96f31f2fad8352193b"
TEMPLATES_SHA512="1a9f118018565249d83751c9278940b08c1c00bf5c02951a55741a122cefed497fe7178832ec3818b3887f7adab03b0e4f07b0526080325292d2a08679f7e307"
RELEASE="https://github.com/godotengine/godot/releases/download/${VERSION}"
# The whole package has more than 2 GB of files; these are the ones in use.
TEMPLATES=(
  templates/version.txt
  templates/web_nothreads_release.zip
  templates/web_nothreads_debug.zip
  templates/android_debug.apk
  templates/android_release.apk
)

target="${1:?usage: install_godot.sh DIRECTORY}"
mkdir -p "$target"
target="$(cd "$target" && pwd)"

# fetch FILE_NAME SHA512
fetch() {
  curl --fail --location --silent --show-error --retry 3 --output "$target/$1" "$RELEASE/$1"
  echo "$2  $target/$1" | sha512sum --check --quiet
}

if [[ ! -x "$target/godot" ]]; then
  editor="Godot_v${VERSION}_linux.x86_64"
  fetch "$editor.zip" "$EDITOR_SHA512"
  unzip -o -q "$target/$editor.zip" -d "$target"
  rm "$target/$editor.zip"
  mv "$target/$editor" "$target/godot"
  chmod +x "$target/godot"
fi

if [[ ! -f "$target/templates/version.txt" ]]; then
  package="Godot_v${VERSION}_export_templates.tpz"
  fetch "$package" "$TEMPLATES_SHA512"
  unzip -o -q -j "$target/$package" "${TEMPLATES[@]}" -d "$target/templates"
  rm "$target/$package"
fi

installed="${XDG_DATA_HOME:-$HOME/.local/share}/godot/export_templates/$(cat "$target/templates/version.txt")"
mkdir -p "$installed"
cp "$target"/templates/* "$installed/"

"$target/godot" --version
