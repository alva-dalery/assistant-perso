#!/bin/zsh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_NAME="SideFolder"
APP_BUNDLE="$ROOT_DIR/build/${APP_NAME}.app"

echo "🔨 Compilation de ${APP_NAME} (release)..."
swift build -c release --package-path "$ROOT_DIR"

BIN_PATH="$(swift build -c release --package-path "$ROOT_DIR" --show-bin-path)/${APP_NAME}"

echo "📦 Assemblage de ${APP_BUNDLE}..."
rm -rf "$APP_BUNDLE"
mkdir -p "$APP_BUNDLE/Contents/MacOS"
mkdir -p "$APP_BUNDLE/Contents/Resources"

cp "$BIN_PATH" "$APP_BUNDLE/Contents/MacOS/${APP_NAME}"
cp "$ROOT_DIR/Resources/Info.plist" "$APP_BUNDLE/Contents/Info.plist"

echo "🎨 Génération de l'icône de l'app..."
swift -e '
import AppKit
let iconset = URL(fileURLWithPath: "'"$ROOT_DIR"'/build/AppIcon.iconset")
try? FileManager.default.removeItem(at: iconset)
try FileManager.default.createDirectory(at: iconset, withIntermediateDirectories: true)

let symbol = NSImage(systemSymbolName: "sidebar.left", accessibilityDescription: nil)!
    .withSymbolConfiguration(NSImage.SymbolConfiguration(pointSize: 220, weight: .semibold))!

let specs: [(String, Int)] = [
    ("icon_16x16.png", 16), ("icon_16x16@2x.png", 32),
    ("icon_32x32.png", 32), ("icon_32x32@2x.png", 64),
    ("icon_128x128.png", 128), ("icon_128x128@2x.png", 256),
    ("icon_256x256.png", 256), ("icon_256x256@2x.png", 512),
    ("icon_512x512.png", 512), ("icon_512x512@2x.png", 1024)
]

for (name, px) in specs {
    let s = NSSize(width: px, height: px)
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = s
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)

    let rect = NSRect(origin: .zero, size: s)
    let radius = CGFloat(px) * 0.22
    let path = NSBezierPath(roundedRect: rect.insetBy(dx: CGFloat(px) * 0.06, dy: CGFloat(px) * 0.06), xRadius: radius, yRadius: radius)
    let grad = NSGradient(colors: [NSColor(red: 0.16, green: 0.52, blue: 0.98, alpha: 1), NSColor(red: 0.08, green: 0.34, blue: 0.85, alpha: 1)])!
    grad.draw(in: path, angle: -90)

    let symW = CGFloat(px) * 0.54
    let symH = symW * (symbol.size.height / max(symbol.size.width, 1))
    let symRect = NSRect(x: (CGFloat(px) - symW)/2, y: (CGFloat(px) - symH)/2, width: symW, height: symH)
    let tinted = symbol.copy() as! NSImage
    tinted.lockFocus()
    NSColor.white.set()
    NSRect(origin: .zero, size: tinted.size).fill(using: .sourceAtop)
    tinted.unlockFocus()
    tinted.draw(in: symRect, from: .zero, operation: .sourceOver, fraction: 1.0)

    NSGraphicsContext.restoreGraphicsState()
    try rep.representation(using: .png, properties: [:])!.write(to: iconset.appendingPathComponent(name))
}
'
iconutil -c icns "$ROOT_DIR/build/AppIcon.iconset" -o "$APP_BUNDLE/Contents/Resources/AppIcon.icns"
rm -rf "$ROOT_DIR/build/AppIcon.iconset"

echo "🔏 Signature ad-hoc..."
codesign --force --deep --sign - "$APP_BUNDLE"

echo "✅ Terminé : ${APP_BUNDLE}"
