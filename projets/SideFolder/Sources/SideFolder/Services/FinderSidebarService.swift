import Foundation
import AppKit
import CoreServices

/// Manages reading and updating Finder's Favorites sidebar items via LSSharedFileList.
@MainActor
final class FinderSidebarService: ObservableObject {
    @Published var favorites: [SidebarFavorite] = []
    @Published var lastError: String?

    private let favoriteItemsKey = "com.apple.LSSharedFileList.FavoriteItems" as CFString
    private let overrideIconKey = "com.apple.LSSharedFileList.OverrideIcon.OSType" as CFString

    init() {
        loadFavorites()
    }

    func loadFavorites() {
        lastError = nil
        guard let list = LSSharedFileListCreate(
            nil,
            favoriteItemsKey,
            nil
        )?.takeRetainedValue() else {
            lastError = "Impossible d'accéder aux Favoris du Finder."
            favorites = []
            return
        }

        var seed: UInt32 = 0
        guard let snapshot = LSSharedFileListCopySnapshot(list, &seed)?.takeRetainedValue() as? [LSSharedFileListItem] else {
            favorites = []
            return
        }

        favorites = snapshot.map { item in
            let itemID = LSSharedFileListItemGetID(item)
            let name = LSSharedFileListItemCopyDisplayName(item).takeRetainedValue() as String
            let resolvedURL = LSSharedFileListItemCopyResolvedURL(item, UInt32(kLSSharedFileListNoUserInteraction | kLSSharedFileListDoNotMountVolumes), nil)?.takeRetainedValue() as URL?
            let overrideVal = LSSharedFileListItemCopyProperty(item, overrideIconKey)?.takeRetainedValue() as? String

            return SidebarFavorite(
                id: itemID,
                displayName: name,
                url: resolvedURL,
                currentOSType: overrideVal,
                rawItem: item
            )
        }
    }

    /// Applies an OSType override code to a Finder sidebar favorite item.
    func setOverrideOSType(_ ostype: String?, for favorite: SidebarFavorite) -> Bool {
        lastError = nil
        let status: OSStatus
        if let ostype {
            status = LSSharedFileListItemSetProperty(
                favorite.rawItem,
                overrideIconKey,
                ostype as CFString
            )
        } else {
            // Passing kCFNull clears the property on LSSharedFileListItem.
            status = LSSharedFileListItemSetProperty(
                favorite.rawItem,
                overrideIconKey,
                kCFNull
            )
        }

        if status != noErr {
            lastError = "Erreur macOS (\(status)) lors de la modification de l'icône."
            return false
        }

        loadFavorites()
        return true
    }

    /// Restarts iconservicesagent and Finder so the sidebar immediately reloads updated icons.
    func restartFinder() {
        let killIcons = Process()
        killIcons.executableURL = URL(fileURLWithPath: "/usr/bin/killall")
        killIcons.arguments = ["iconservicesagent"]
        try? killIcons.run()
        killIcons.waitUntilExit()

        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/usr/bin/killall")
        task.arguments = ["Finder"]
        try? task.run()
        task.waitUntilExit()
    }
}
