import Foundation
import AppKit
import CoreServices
import UniformTypeIdentifiers

/// Manages SF Symbol icons by generating a registered helper bundle
/// (`SideFolderIcons.app`) with UTExportedTypeDeclarations and `.icns` resources.
@MainActor
final class IconRegistryService: ObservableObject {
    @Published private(set) var customMappings: [String: CustomIconEntry] = [:]
    @Published private(set) var categories: [IconCategoryItem] = []
    @Published private(set) var allIcons: [IconPreset] = []

    struct CustomIconEntry: Codable, Hashable {
        let osType: String
        let label: String
        let symbolName: String?
        let icnsFileName: String
    }

    private let appSupportDir: URL
    private let helperAppURL: URL
    private let mappingsFileURL: URL
    private var previewCache: [String: NSImage] = [:]

    init() {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        self.appSupportDir = base.appendingPathComponent("SideFolder", isDirectory: true)
        self.helperAppURL = appSupportDir.appendingPathComponent("SideFolderIcons.app", isDirectory: true)
        self.mappingsFileURL = appSupportDir.appendingPathComponent("mappings.json")
        loadMappings()
        loadCatalog()
    }

    // MARK: - Public API

    /// Registers (or updates) a custom SF Symbol icon and returns its 4-character OSType code.
    func registerSymbolIcon(symbolName: String) throws -> String {
        let code: String
        if let existing = customMappings.values.first(where: { $0.symbolName == symbolName }) {
            code = existing.osType
        } else {
            code = allocateNextOSType()
        }

        guard let image = renderSFSymbol(named: symbolName) else {
            throw RegistryError.invalidSymbol(symbolName)
        }

        try ensureHelperStructure()
        let icnsName = "\(code).icns"
        let icnsURL = helperResourcesURL.appendingPathComponent(icnsName)
        try writeICNS(from: image, to: icnsURL)

        let entry = CustomIconEntry(
            osType: code,
            label: symbolName,
            symbolName: symbolName,
            icnsFileName: icnsName
        )
        customMappings[code] = entry
        previewCache.removeValue(forKey: code)
        try saveMappings()
        try rebuildHelperPlistAndRegister()
        return code
    }

    /// Resolves a cached preview NSImage for any OSType (CoreTypes or custom).
    func previewImage(for osType: String) -> NSImage? {
        if let cached = previewCache[osType] {
            return cached
        }

        var resolved: NSImage?
        if let custom = customMappings[osType],
           let sym = custom.symbolName,
           let img = NSImage(systemSymbolName: sym, accessibilityDescription: custom.label) {
            resolved = img
        } else if let preset = Self.systemPresets.first(where: { $0.coreOSType == osType }),
                  let img = NSImage(systemSymbolName: preset.symbolName, accessibilityDescription: preset.title) {
            resolved = img
        } else if let ut = UTType(tag: osType, tagClass: UTTagClass(rawValue: "com.apple.ostype"), conformingTo: nil) {
            resolved = NSWorkspace.shared.icon(for: ut)
        }

        if let resolved {
            previewCache[osType] = resolved
        }
        return resolved
    }

    /// Human-readable label for a given OSType.
    func label(for osType: String) -> String {
        if let custom = customMappings[osType] {
            return custom.label
        }
        if let preset = Self.systemPresets.first(where: { $0.coreOSType == osType }) {
            return preset.title
        }
        return osType
    }

    // MARK: - Catalog Loading (All macOS SF Symbols from CoreGlyphs)

    private func loadCatalog() {
        let resourcesPath = "/System/Library/CoreServices/CoreGlyphs.bundle/Contents/Resources"
        let orderURL = URL(fileURLWithPath: "\(resourcesPath)/symbol_order.plist")
        let categoriesURL = URL(fileURLWithPath: "\(resourcesPath)/categories.plist")
        let symbolCatsURL = URL(fileURLWithPath: "\(resourcesPath)/symbol_categories.plist")
        let searchURL = URL(fileURLWithPath: "\(resourcesPath)/symbol_search.plist")

        var builtCategories: [IconCategoryItem] = [
            IconCategoryItem(id: "all", title: "Toutes", iconName: "square.grid.2x2"),
            IconCategoryItem(id: "system", title: "Système macOS", iconName: "macwindow")
        ]

        if let catData = try? Data(contentsOf: categoriesURL),
           let rawCats = try? PropertyListSerialization.propertyList(from: catData, format: nil) as? [[String: String]] {
            for entry in rawCats {
                guard let key = entry["key"], let icon = entry["icon"],
                      key != "all", key != "whatsnew", key != "variable", key != "multicolor", key != "draw" else {
                    continue
                }
                builtCategories.append(
                    IconCategoryItem(id: key, title: Self.localizedCategoryTitle(for: key), iconName: icon)
                )
            }
        }
        categories = builtCategories

        let symbolCats = (try? Data(contentsOf: symbolCatsURL))
            .flatMap { try? PropertyListSerialization.propertyList(from: $0, format: nil) as? [String: [String]] } ?? [:]
        let searchDict = (try? Data(contentsOf: searchURL))
            .flatMap { try? PropertyListSerialization.propertyList(from: $0, format: nil) as? [String: [String]] } ?? [:]

        var icons: [IconPreset] = Self.systemPresets

        if let orderData = try? Data(contentsOf: orderURL),
           let orderedNames = try? PropertyListSerialization.propertyList(from: orderData, format: nil) as? [String] {
            let scriptSuffixes: Set<String> = [
                "ar", "hi", "ja", "ko", "zh", "th", "he", "el", "ru",
                "bn", "gu", "kn", "ml", "mr", "or", "pa", "ta", "te", "km", "my", "si"
            ]

            for name in orderedNames {
                let components = name.split(separator: ".")
                if components.contains("fill") {
                    continue
                }
                if let lastComponent = components.last,
                   scriptSuffixes.contains(String(lastComponent)) {
                    continue
                }
                let cats = Set(symbolCats[name] ?? [])
                let keywords = (searchDict[name] ?? []).joined(separator: " ").lowercased()
                icons.append(
                    IconPreset(
                        title: name,
                        symbolName: name,
                        categories: cats,
                        searchKeywords: keywords
                    )
                )
            }
        }

        allIcons = icons
    }

    private static func localizedCategoryTitle(for key: String) -> String {
        switch key {
        case "communication": return "Communication"
        case "weather": return "Météo"
        case "objectsandtools": return "Objets & Outils"
        case "devices": return "Appareils"
        case "gaming": return "Jeux"
        case "connectivity": return "Connectivité"
        case "transportation": return "Transport"
        case "automotive": return "Automobile"
        case "accessibility": return "Accessibilité"
        case "privacyandsecurity": return "Sécurité"
        case "human": return "Personnes"
        case "home": return "Maison"
        case "fitness": return "Sport & Forme"
        case "nature": return "Nature"
        case "editing": return "Édition"
        case "textformatting": return "Texte"
        case "media": return "Médias"
        case "keyboard": return "Clavier"
        case "commerce": return "Commerce"
        case "time": return "Temps"
        case "health": return "Santé"
        case "shapes": return "Formes"
        case "arrows": return "Flèches"
        case "indices": return "Indices"
        case "math": return "Maths"
        case "maps": return "Cartes"
        case "cameraandphotos": return "Photo & Caméra"
        default: return key.capitalized
        }
    }

    // MARK: - Helper Bundle Generation

    private var helperContentsURL: URL { helperAppURL.appendingPathComponent("Contents", isDirectory: true) }
    private var helperMacOSURL: URL { helperContentsURL.appendingPathComponent("MacOS", isDirectory: true) }
    private var helperResourcesURL: URL { helperContentsURL.appendingPathComponent("Resources", isDirectory: true) }

    private func ensureHelperStructure() throws {
        let fm = FileManager.default
        try fm.createDirectory(at: appSupportDir, withIntermediateDirectories: true)
        try fm.createDirectory(at: helperMacOSURL, withIntermediateDirectories: true)
        try fm.createDirectory(at: helperResourcesURL, withIntermediateDirectories: true)

        let execURL = helperMacOSURL.appendingPathComponent("SideFolderIcons")
        if !fm.fileExists(atPath: execURL.path) {
            try "#!/bin/sh\nexit 0\n".write(to: execURL, atomically: true, encoding: .utf8)
            try fm.setAttributes([.posixPermissions: 0o755], ofItemAtPath: execURL.path)
        }
    }

    private func rebuildHelperPlistAndRegister() throws {
        var declarations: [[String: Any]] = []
        for entry in customMappings.values.sorted(by: { $0.osType < $1.osType }) {
            var utIcons: [String: Any] = [
                "UTTypeIconFile": entry.icnsFileName,
                "_UTTypeTemplateIconFile": entry.icnsFileName
            ]
            if let sym = entry.symbolName {
                utIcons["UTTypeSymbolName"] = sym
                utIcons["ISFolderIconConfiguration"] = [
                    "ISSymbolName": sym
                ]
            }

            let decl: [String: Any] = [
                "UTTypeIdentifier": "com.sidefolder.icon.\(entry.osType.lowercased())",
                "UTTypeDescription": "SideFolder Icon (\(entry.label))",
                "UTTypeConformsTo": ["public.folder"],
                "UTTypeIconFile": entry.icnsFileName,
                "UTTypeIcons": utIcons,
                "UTTypeTagSpecification": [
                    "com.apple.ostype": [entry.osType]
                ]
            ]
            declarations.append(decl)
        }

        let plist: [String: Any] = [
            "CFBundleIdentifier": "com.alvadalery.SideFolderIcons",
            "CFBundleName": "SideFolderIcons",
            "CFBundleExecutable": "SideFolderIcons",
            "CFBundleVersion": "1.0",
            "CFBundleShortVersionString": "1.0",
            "CFBundlePackageType": "APPL",
            "LSUIElement": true,
            "LSBackgroundOnly": true,
            "UTExportedTypeDeclarations": declarations
        ]

        let data = try PropertyListSerialization.data(fromPropertyList: plist, format: .xml, options: 0)
        try data.write(to: helperContentsURL.appendingPathComponent("Info.plist"))

        let sign = Process()
        sign.executableURL = URL(fileURLWithPath: "/usr/bin/codesign")
        sign.arguments = ["--force", "--deep", "--sign", "-", helperAppURL.path]
        try? sign.run()
        sign.waitUntilExit()

        _ = LSRegisterURL(helperAppURL as CFURL, true)
        let lsregister = Process()
        lsregister.executableURL = URL(fileURLWithPath: "/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister")
        lsregister.arguments = ["-f", helperAppURL.path]
        try? lsregister.run()
        lsregister.waitUntilExit()

        let killIconServices = Process()
        killIconServices.executableURL = URL(fileURLWithPath: "/usr/bin/killall")
        killIconServices.arguments = ["iconservicesagent"]
        try? killIconServices.run()
        killIconServices.waitUntilExit()
    }

    private func allocateNextOSType() -> String {
        let alphabet = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ")
        for a in alphabet {
            for b in alphabet {
                let candidate = "SF\(a)\(b)"
                if customMappings[candidate] == nil {
                    return candidate
                }
            }
        }
        return "SFZZ"
    }

    // MARK: - SF Symbol ICNS Rendering

    private func renderSFSymbol(named name: String) -> NSImage? {
        let config = NSImage.SymbolConfiguration(pointSize: 256, weight: .medium)
        guard let symbol = NSImage(systemSymbolName: name, accessibilityDescription: nil)?
            .withSymbolConfiguration(config) else {
            return nil
        }

        let canvasSize = NSSize(width: 512, height: 512)
        let rendered = NSImage(size: canvasSize)
        rendered.lockFocus()
        NSColor.black.set()
        let symSize = symbol.size
        let scale = min((canvasSize.width * 0.72) / max(symSize.width, 1),
                        (canvasSize.height * 0.72) / max(symSize.height, 1))
        let drawSize = NSSize(width: symSize.width * scale, height: symSize.height * scale)
        let drawRect = NSRect(
            x: (canvasSize.width - drawSize.width) / 2,
            y: (canvasSize.height - drawSize.height) / 2,
            width: drawSize.width,
            height: drawSize.height
        )
        symbol.draw(in: drawRect, from: .zero, operation: .sourceOver, fraction: 1.0)
        rendered.unlockFocus()
        rendered.isTemplate = true
        return rendered
    }

    private func writeICNS(from image: NSImage, to destinationURL: URL) throws {
        let iconsetURL = FileManager.default.temporaryDirectory
            .appendingPathComponent("SideFolder-\(UUID().uuidString).iconset", isDirectory: true)
        try FileManager.default.createDirectory(at: iconsetURL, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: iconsetURL) }

        let specs: [(String, Int)] = [
            ("icon_16x16.png", 16),
            ("icon_16x16@2x.png", 32),
            ("icon_18x18.png", 18),
            ("icon_18x18@2x.png", 36),
            ("icon_24x24.png", 24),
            ("icon_24x24@2x.png", 48),
            ("icon_32x32.png", 32),
            ("icon_32x32@2x.png", 64),
            ("icon_128x128.png", 128),
            ("icon_128x128@2x.png", 256),
            ("icon_256x256.png", 256),
            ("icon_256x256@2x.png", 512),
            ("icon_[selected]16x16.png", 16),
            ("icon_[selected]16x16@2x.png", 32),
            ("icon_[selected]18x18.png", 18),
            ("icon_[selected]18x18@2x.png", 36),
            ("icon_[selected]24x24.png", 24),
            ("icon_[selected]24x24@2x.png", 48),
            ("icon_[selected]32x32.png", 32),
            ("icon_[selected]32x32@2x.png", 64)
        ]

        for (filename, px) in specs {
            guard let pngData = pngRepresentation(of: image, pixelSize: px) else {
                throw RegistryError.icnsFailed
            }
            try pngData.write(to: iconsetURL.appendingPathComponent(filename))
        }

        let iconutil = Process()
        iconutil.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
        iconutil.arguments = ["-c", "icns", iconsetURL.path, "-o", destinationURL.path]
        try iconutil.run()
        iconutil.waitUntilExit()

        if iconutil.terminationStatus != 0 {
            throw RegistryError.icnsFailed
        }
    }

    private func pngRepresentation(of image: NSImage, pixelSize: Int) -> Data? {
        guard let rep = NSBitmapImageRep(
            bitmapDataPlanes: nil,
            pixelsWide: pixelSize,
            pixelsHigh: pixelSize,
            bitsPerSample: 8,
            samplesPerPixel: 4,
            hasAlpha: true,
            isPlanar: false,
            colorSpaceName: .deviceRGB,
            bytesPerRow: 0,
            bitsPerPixel: 0
        ) else { return nil }

        rep.size = NSSize(width: pixelSize, height: pixelSize)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
        image.draw(in: NSRect(x: 0, y: 0, width: pixelSize, height: pixelSize),
                   from: .zero,
                   operation: .copy,
                   fraction: 1.0)
        NSGraphicsContext.restoreGraphicsState()
        return rep.representation(using: .png, properties: [:])
    }

    // MARK: - Persistence

    private func loadMappings() {
        guard let data = try? Data(contentsOf: mappingsFileURL),
              let decoded = try? JSONDecoder().decode([String: CustomIconEntry].self, from: data) else {
            return
        }
        customMappings = decoded
    }

    private func saveMappings() throws {
        let data = try JSONEncoder().encode(customMappings)
        try data.write(to: mappingsFileURL)
    }

    enum RegistryError: LocalizedError {
        case invalidSymbol(String)
        case icnsFailed

        var errorDescription: String? {
            switch self {
            case .invalidSymbol(let name): return "Symbole SF introuvable : \(name)"
            case .icnsFailed: return "Échec de la génération du fichier .icns."
            }
        }
    }

    // MARK: - Native macOS System Sidebar Icons (CoreTypes)

    static let systemPresets: [IconPreset] = [
        IconPreset(title: "Vidéos", symbolName: "film", coreOSType: "sbMv", categories: ["system"]),
        IconPreset(title: "Musique", symbolName: "music.note", coreOSType: "sbMs", categories: ["system"]),
        IconPreset(title: "Images", symbolName: "photo", coreOSType: "sbPc", categories: ["system"]),
        IconPreset(title: "Documents", symbolName: "doc", coreOSType: "sbDc", categories: ["system"]),
        IconPreset(title: "Téléchargements", symbolName: "arrow.down.circle", coreOSType: "sbDl", categories: ["system"]),
        IconPreset(title: "Bureau", symbolName: "menubar.dock.rectangle", coreOSType: "sbDt", categories: ["system"]),
        IconPreset(title: "Applications", symbolName: "app.dashed", coreOSType: "sbAp", categories: ["system"]),
        IconPreset(title: "Maison", symbolName: "house", coreOSType: "sbHm", categories: ["system"])
    ]
}
