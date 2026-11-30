import SwiftUI

@main
struct SideFolderApp: App {
    @StateObject private var sidebarService = FinderSidebarService()
    @StateObject private var iconRegistry = IconRegistryService()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(sidebarService)
                .environmentObject(iconRegistry)
                .frame(minWidth: 820, minHeight: 560)
        }
        .windowStyle(.titleBar)
        .windowToolbarStyle(.unified)
        .commands {
            CommandGroup(replacing: .newItem) {}
        }
    }
}
