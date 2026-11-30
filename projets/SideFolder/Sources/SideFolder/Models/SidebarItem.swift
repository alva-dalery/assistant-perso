import Foundation
import AppKit

/// Represents an item pinned in the Finder Favorites sidebar.
struct SidebarFavorite: Identifiable, Hashable {
    let id: UInt32
    let displayName: String
    let url: URL?
    let currentOSType: String?
    let rawItem: LSSharedFileListItem

    var path: String {
        url?.path ?? ""
    }

    func hash(into hasher: inout Hasher) {
        hasher.combine(id)
        hasher.combine(displayName)
        hasher.combine(currentOSType)
    }

    static func == (lhs: SidebarFavorite, rhs: SidebarFavorite) -> Bool {
        lhs.id == rhs.id &&
        lhs.displayName == rhs.displayName &&
        lhs.currentOSType == rhs.currentOSType &&
        lhs.url == rhs.url
    }
}

/// Category tab for filtering icons.
struct IconCategoryItem: Identifiable, Hashable {
    let id: String
    let title: String
    let iconName: String
}

/// Represents a selectable icon (either a built-in macOS CoreTypes OSType or an Apple SF Symbol).
struct IconPreset: Identifiable, Hashable {
    let id: String
    let title: String
    let symbolName: String
    let coreOSType: String?
    let categories: Set<String>
    let searchKeywords: String

    init(
        title: String,
        symbolName: String,
        coreOSType: String? = nil,
        categories: Set<String> = [],
        searchKeywords: String = ""
    ) {
        self.id = coreOSType ?? "sf:\(symbolName)"
        self.title = title
        self.symbolName = symbolName
        self.coreOSType = coreOSType
        self.categories = categories
        self.searchKeywords = searchKeywords
    }
}
