import SwiftUI
import AppKit

struct ContentView: View {
    @EnvironmentObject private var sidebarService: FinderSidebarService
    @EnvironmentObject private var iconRegistry: IconRegistryService

    @State private var selectedID: UInt32?
    @State private var selectedCategoryID: String = "all"
    @State private var searchText: String = ""
    @State private var statusMessage: String?
    @State private var isErrorStatus: Bool = false

    private var selectedFavorite: SidebarFavorite? {
        sidebarService.favorites.first(where: { $0.id == selectedID })
    }

    private var filteredIcons: [IconPreset] {
        let terms = FrenchSearchHelper.expandedTerms(for: searchText)
        return iconRegistry.allIcons.filter { preset in
            let matchesCategory = selectedCategoryID == "all" || preset.categories.contains(selectedCategoryID)
            guard !terms.isEmpty else { return matchesCategory }
            let haystackTitle = FrenchSearchHelper.normalize(preset.title)
            let matchesSearch = terms.contains { term in
                haystackTitle.contains(term)
                    || preset.symbolName.contains(term)
                    || preset.searchKeywords.contains(term)
            }
            return matchesCategory && matchesSearch
        }
    }

    var body: some View {
        NavigationSplitView {
            favoritesList
                .navigationSplitViewColumnWidth(min: 250, ideal: 280, max: 340)
        } detail: {
            if let favorite = selectedFavorite {
                detailView(for: favorite)
            } else {
                emptySelectionView
            }
        }
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                Button {
                    sidebarService.loadFavorites()
                    showStatus("Liste des Favoris actualisée.", isError: false)
                } label: {
                    Label("Actualiser", systemImage: "arrow.clockwise")
                }
                .help("Recharger les Favoris du Finder")

                Button {
                    sidebarService.restartFinder()
                    showStatus("Finder relancé — les icônes de la barre latérale sont à jour.", isError: false)
                } label: {
                    Label("Relancer Finder", systemImage: "macwindow.on.rectangle")
                }
                .help("Relancer le Finder pour rafraîchir immédiatement la barre latérale")
            }
        }
        .onAppear {
            if selectedID == nil {
                selectedID = sidebarService.favorites.first?.id
            }
        }
    }

    // MARK: - Left Sidebar (Finder Favorites)

    private var favoritesList: some View {
        List(sidebarService.favorites, selection: $selectedID) { item in
            HStack(spacing: 10) {
                favoriteIconView(for: item)
                    .frame(width: 18, height: 18)

                VStack(alignment: .leading, spacing: 2) {
                    Text(item.displayName)
                        .font(.body)
                        .lineLimit(1)

                    if let osType = item.currentOSType {
                        Text(iconRegistry.label(for: osType))
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                }

                Spacer()

                if item.currentOSType != nil {
                    Circle()
                        .fill(Color.accentColor)
                        .frame(width: 6, height: 6)
                }
            }
            .padding(.vertical, 3)
            .tag(item.id)
        }
        .listStyle(.sidebar)
        .navigationTitle("Favoris Finder")
    }

    @ViewBuilder
    private func favoriteIconView(for item: SidebarFavorite) -> some View {
        if let osType = item.currentOSType,
           let img = iconRegistry.previewImage(for: osType) {
            Image(nsImage: img)
                .resizable()
                .aspectRatio(contentMode: .fit)
                .foregroundStyle(Color.accentColor)
        } else {
            Image(systemName: "folder")
                .foregroundStyle(.secondary)
        }
    }

    // MARK: - Detail View

    private func detailView(for favorite: SidebarFavorite) -> some View {
        VStack(spacing: 0) {
            headerCard(for: favorite)
                .padding(.horizontal, 20)
                .padding(.top, 16)
                .padding(.bottom, 12)

            Divider()

            controlsBar
                .padding(.horizontal, 20)
                .padding(.vertical, 12)

            ScrollView {
                LazyVGrid(
                    columns: [GridItem(.adaptive(minimum: 104, maximum: 130), spacing: 10)],
                    spacing: 10
                ) {
                    ForEach(filteredIcons) { preset in
                        presetCard(preset, for: favorite)
                    }
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 20)
            }

            if let message = statusMessage ?? sidebarService.lastError {
                statusBanner(message: message, isError: isErrorStatus || sidebarService.lastError != nil)
            }
        }
        .navigationTitle(favorite.displayName)
    }

    private func headerCard(for favorite: SidebarFavorite) -> some View {
        HStack(spacing: 16) {
            HStack(spacing: 10) {
                favoriteIconView(for: favorite)
                    .frame(width: 22, height: 22)
                Text(favorite.displayName)
                    .font(.system(size: 14, weight: .medium))
                    .lineLimit(1)
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
            .background(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .fill(.quaternary.opacity(0.6))
            )

            VStack(alignment: .leading, spacing: 4) {
                Text(favorite.path.isEmpty ? "Élément système" : favorite.path)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
                    .truncationMode(.middle)

                if let osType = favorite.currentOSType {
                    Text("Icône active : \(iconRegistry.label(for: osType)) (\(osType))")
                        .font(.caption)
                        .foregroundStyle(Color.accentColor)
                } else {
                    Text("Icône par défaut du Finder • \(filteredIcons.count) symboles disponibles")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }

            Spacer()

            if favorite.currentOSType != nil {
                Button(role: .destructive) {
                    resetIcon(for: favorite)
                } label: {
                    Label("Réinitialiser", systemImage: "arrow.uturn.backward")
                }
            }
        }
    }

    private var controlsBar: some View {
        VStack(spacing: 10) {
            HStack {
                Image(systemName: "magnifyingglass")
                    .foregroundStyle(.secondary)
                TextField("Rechercher en français ou anglais (ex: livre, dossier, facture, musique)...", text: $searchText)
                    .textFieldStyle(.plain)
                if !searchText.isEmpty {
                    Button {
                        searchText = ""
                    } label: {
                        Image(systemName: "xmark.circle.fill")
                            .foregroundStyle(.secondary)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(8)
            .background(
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(.quaternary.opacity(0.5))
            )

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(iconRegistry.categories) { category in
                        categoryChip(category)
                    }
                }
            }
        }
    }

    private func categoryChip(_ category: IconCategoryItem) -> some View {
        let isSelected = selectedCategoryID == category.id
        return Button {
            selectedCategoryID = category.id
        } label: {
            HStack(spacing: 5) {
                Image(systemName: category.iconName)
                    .font(.caption2)
                Text(category.title)
                    .font(.caption)
                    .fontWeight(isSelected ? .semibold : .regular)
            }
            .padding(.horizontal, 11)
            .padding(.vertical, 6)
            .background(
                Capsule()
                    .fill(isSelected ? Color.accentColor : Color.secondary.opacity(0.15))
            )
            .foregroundStyle(isSelected ? Color.white : Color.primary)
        }
        .buttonStyle(.plain)
    }

    private func presetCard(_ preset: IconPreset, for favorite: SidebarFavorite) -> some View {
        let isCurrent = (preset.coreOSType != nil && favorite.currentOSType == preset.coreOSType)
            || (preset.coreOSType == nil && favorite.currentOSType.flatMap { iconRegistry.customMappings[$0]?.symbolName } == preset.symbolName)

        return Button {
            applyPreset(preset, to: favorite)
        } label: {
            VStack(spacing: 6) {
                Image(systemName: preset.symbolName)
                    .font(.system(size: 22))
                    .foregroundStyle(isCurrent ? Color.accentColor : Color.primary)
                    .frame(height: 28)

                Text(preset.title)
                    .font(.caption2)
                    .lineLimit(1)
                    .truncationMode(.middle)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 10)
            .padding(.horizontal, 6)
            .background(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .fill(isCurrent ? Color.accentColor.opacity(0.14) : Color.secondary.opacity(0.08))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .strokeBorder(isCurrent ? Color.accentColor : Color.clear, lineWidth: 1.5)
            )
        }
        .buttonStyle(.plain)
        .help(preset.symbolName)
    }

    private func statusBanner(message: String, isError: Bool) -> some View {
        HStack(spacing: 10) {
            Image(systemName: isError ? "exclamationmark.triangle.fill" : "checkmark.circle.fill")
                .foregroundStyle(isError ? .red : .green)
            Text(message)
                .font(.caption)
            Spacer()
            if !isError {
                Button("Relancer Finder") {
                    sidebarService.restartFinder()
                }
                .font(.caption)
                .buttonStyle(.bordered)
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 10)
        .background(.bar)
        .overlay(alignment: .top) { Divider() }
    }

    private var emptySelectionView: some View {
        ContentUnavailableView(
            "Sélectionnez un dossier",
            systemImage: "sidebar.left",
            description: Text("Choisissez un dossier dans vos Favoris Finder à gauche pour personnaliser son icône.")
        )
    }

    // MARK: - Actions

    private func applyPreset(_ preset: IconPreset, to favorite: SidebarFavorite) {
        if let coreCode = preset.coreOSType {
            if sidebarService.setOverrideOSType(coreCode, for: favorite) {
                showStatus("Icône « \(preset.title) » appliquée à \(favorite.displayName).", isError: false)
            }
        } else {
            do {
                let code = try iconRegistry.registerSymbolIcon(symbolName: preset.symbolName)
                if sidebarService.setOverrideOSType(code, for: favorite) {
                    showStatus("Icône « \(preset.title) » appliquée à \(favorite.displayName).", isError: false)
                }
            } catch {
                showStatus(error.localizedDescription, isError: true)
            }
        }
    }

    private func resetIcon(for favorite: SidebarFavorite) {
        if sidebarService.setOverrideOSType(nil, for: favorite) {
            showStatus("Icône par défaut restaurée pour \(favorite.displayName).", isError: false)
        }
    }

    private func showStatus(_ message: String, isError: Bool) {
        statusMessage = message
        isErrorStatus = isError
    }
}
