#!/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ARCHIVE="${1:?Usage: attach-ios-symbols.sh /path/to/app.xcarchive}"
APP="$ARCHIVE/Products/Applications/nib.app"
[[ -d "$APP/Frameworks" && -d "$ARCHIVE/dSYMs" ]] || { echo "Invalid archive" >&2; exit 1; }
RN_VERSION="$(cd "$ROOT" && node -p "require('react-native/package.json').version")"
HERMES_VERSION="$(sed -n 's/^HERMES_VERSION_NAME=//p' "$ROOT/node_modules/react-native/sdks/hermes-engine/version.properties")"
CACHE="$HOME/Library/Caches/nib-ios-symbols/$RN_VERSION-$HERMES_VERSION"
mkdir -p "$CACHE"
BASE="https://repo.maven.apache.org/maven2/com/facebook"
fetch_symbols() {
  local name="$1" url="$2" member="$3"
  local tarball="$CACHE/$name.tar.gz" extracted="$CACHE/$name"
  if [[ ! -f "$tarball" ]]; then
    curl -fLsS --retry 3 "$url" -o "$tarball.partial"
    curl -fLsS --retry 3 "$url.sha1" -o "$tarball.sha1"
    local expected actual
    expected="$(awk '{print $1}' "$tarball.sha1")"
    actual="$(shasum -a 1 "$tarball.partial" | awk '{print $1}')"
    [[ "$expected" == "$actual" ]] || { echo "Checksum mismatch: $name" >&2; exit 1; }
    mv "$tarball.partial" "$tarball"
  fi
  if [[ ! -d "$extracted/$member" ]]; then
    mkdir -p "$extracted"
    tar -xzf "$tarball" -C "$extracted" "./$member"
  fi
}
fetch_symbols react "$BASE/react/react-native-artifacts/$RN_VERSION/react-native-artifacts-$RN_VERSION-reactnative-core-dSYM-release.tar.gz" "ios-arm64/React.framework.dSYM"
fetch_symbols dependencies "$BASE/react/react-native-artifacts/$RN_VERSION/react-native-artifacts-$RN_VERSION-reactnative-dependencies-dSYM-release.tar.gz" "ios-arm64/ReactNativeDependencies.framework.dSYM"
fetch_symbols hermes "$BASE/hermes/hermes-ios/$HERMES_VERSION/hermes-ios-$HERMES_VERSION-hermes-framework-dSYM-release.tar.gz" "iphoneos/hermesvm.framework.dSYM"
uuid() { xcrun dwarfdump --uuid "$1" | awk '{print $2}' | sort; }
names=(React ReactNativeDependencies hermesvm)
sources=("$CACHE/react/ios-arm64/React.framework.dSYM" "$CACHE/dependencies/ios-arm64/ReactNativeDependencies.framework.dSYM" "$CACHE/hermes/iphoneos/hermesvm.framework.dSYM")
for i in 0 1 2; do
  name="${names[$i]}"
  binary="$APP/Frameworks/$name.framework/$name"
  [[ -f "$binary" ]] || { echo "Missing framework: $name" >&2; exit 1; }
  binary_uuid="$(uuid "$binary")"
  symbol_uuid="$(uuid "${sources[$i]}")"
  [[ -n "$binary_uuid" && "$binary_uuid" == "$symbol_uuid" ]] || { echo "UUID mismatch: $name" >&2; exit 1; }
done
for i in 0 1 2; do
  name="${names[$i]}"
  dest="$ARCHIVE/dSYMs/$name.framework.dSYM"
  if [[ -d "$dest" ]]; then
    [[ "$(uuid "$dest")" == "$(uuid "${sources[$i]}")" ]] || { echo "Existing dSYM mismatch: $name" >&2; exit 1; }
  else
    ditto "${sources[$i]}" "$dest"
  fi
  echo "Verified $name $(uuid "$dest")"
done
