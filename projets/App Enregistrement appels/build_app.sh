#!/bin/zsh
set -euo pipefail

APP_NAME="CallRecap"
BUILD_DIR=".build/release"
APP_BUNDLE="${APP_NAME}.app"

echo "Building ${APP_NAME}..."
swift build -c release

echo "Packaging ${APP_BUNDLE}..."
rm -rf "${APP_BUNDLE}"
mkdir -p "${APP_BUNDLE}/Contents/MacOS"
mkdir -p "${APP_BUNDLE}/Contents/Resources"

cp "${BUILD_DIR}/${APP_NAME}" "${APP_BUNDLE}/Contents/MacOS/${APP_NAME}"
cp "Resources/Info.plist" "${APP_BUNDLE}/Contents/Info.plist"
cp "Resources/AppIcon.icns" "${APP_BUNDLE}/Contents/Resources/AppIcon.icns"

# Ad-hoc sign so macOS permissions (Microphone / Screen & System Audio) persist cleanly
codesign --force --deep --sign - "${APP_BUNDLE}"

echo "✅ Built ${APP_BUNDLE} successfully!"
echo "Tu peux le lancer avec : open ${APP_BUNDLE}"
