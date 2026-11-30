import AppKit
import SwiftUI
import UniformTypeIdentifiers

@main
struct CallRecapApp: App {
    @StateObject private var appState = AppState()
    @Environment(\.openWindow) private var openWindow

    var body: some Scene {
        Window("CallRecap — Historique & Récaps", id: "main") {
            MainHistoryView(appState: appState)
                .frame(minWidth: 780, minHeight: 520)
        }

        MenuBarExtra {
            MenuBarContentView(appState: appState, openMainWindow: {
                NSApp.activate(ignoringOtherApps: true)
                openWindow(id: "main")
            })
        } label: {
            MenuBarLabelView(recorder: appState.recorder)
        }
        .menuBarExtraStyle(.window)

        Settings {
            SettingsView(appState: appState)
                .frame(width: 480, height: 370)
        }
    }
}

// MARK: - Menu Bar

struct MenuBarLabelView: View {
    @ObservedObject var recorder: CallAudioRecorder

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: recorder.isRecording ? "record.circle.fill" : "waveform.circle")
                .symbolRenderingMode(.palette)
                .foregroundStyle(recorder.isRecording ? .red : .primary, .primary)
            if recorder.isRecording {
                Text(formatTime(recorder.elapsedTime))
                    .monospacedDigit()
            }
        }
    }

    private func formatTime(_ interval: TimeInterval) -> String {
        let total = Int(interval)
        return String(format: "%02d:%02d", total / 60, total % 60)
    }
}

struct MenuBarContentView: View {
    @ObservedObject var appState: AppState
    let openMainWindow: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("CallRecap")
                        .font(.headline)
                    Text(appState.recorder.isRecording ? "Enregistrement en cours..." : "Prêt pour WhatsApp & Appels")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                if appState.recorder.isRecording {
                    Text(formatTime(appState.recorder.elapsedTime))
                        .font(.system(.title3, design: .monospaced))
                        .foregroundStyle(.red)
                }
            }

            Button {
                Task { await appState.toggleRecording() }
            } label: {
                HStack {
                    Image(systemName: appState.recorder.isRecording ? "stop.fill" : "record.circle")
                    Text(appState.recorder.isRecording ? "Arrêter & Générer le récap" : "Enregistrer un appel")
                        .fontWeight(.semibold)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 6)
            }
            .buttonStyle(.borderedProminent)
            .tint(appState.recorder.isRecording ? .red : .accentColor)

            if let err = appState.errorMessage {
                Text(err)
                    .font(.caption)
                    .foregroundStyle(.red)
                    .lineLimit(3)
            }

            Divider()

            if appState.recordings.isEmpty {
                Text("Aucun appel enregistré pour l'instant.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else {
                Text("Derniers appels")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                ForEach(appState.recordings.prefix(3)) { rec in
                    Button {
                        appState.selectedRecordingID = rec.id
                        openMainWindow()
                    } label: {
                        HStack {
                            Image(systemName: statusIcon(rec.status))
                                .foregroundStyle(statusColor(rec.status))
                            Text(rec.title)
                                .lineLimit(1)
                            Spacer()
                            Text(rec.formattedDuration)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .buttonStyle(.plain)
                }
            }

            Divider()

            HStack {
                Button("Ouvrir l'historique") {
                    openMainWindow()
                }
                Spacer()
                SettingsLink {
                    Text("Réglages")
                }
                Button("Quitter") {
                    NSApplication.shared.terminate(nil)
                }
            }
            .font(.caption)
        }
        .padding(14)
        .frame(width: 310)
    }

    private func formatTime(_ interval: TimeInterval) -> String {
        let total = Int(interval)
        return String(format: "%02d:%02d", total / 60, total % 60)
    }

    private func statusIcon(_ status: CallRecording.RecordingStatus) -> String {
        switch status {
        case .recorded: return "waveform"
        case .transcribing: return "sparkles"
        case .completed: return "checkmark.circle.fill"
        case .failed: return "exclamationmark.triangle.fill"
        }
    }

    private func statusColor(_ status: CallRecording.RecordingStatus) -> Color {
        switch status {
        case .recorded: return .secondary
        case .transcribing: return .orange
        case .completed: return .green
        case .failed: return .red
        }
    }
}

// MARK: - Main History & Recap Window

struct MainHistoryView: View {
    @ObservedObject var appState: AppState
    @State private var searchText = ""
    @State private var showImporter = false
    @State private var recordingPendingDelete: CallRecording?

    var filteredRecordings: [CallRecording] {
        if searchText.trimmingCharacters(in: .whitespaces).isEmpty {
            return appState.recordings
        }
        let query = searchText.lowercased()
        return appState.recordings.filter {
            $0.title.lowercased().contains(query) ||
            ($0.summary?.lowercased().contains(query) ?? false) ||
            ($0.transcript?.lowercased().contains(query) ?? false)
        }
    }

    var body: some View {
        NavigationSplitView {
            VStack(spacing: 0) {
                // Bouton d'enregistrement toujours visible en haut de la colonne
                VStack(spacing: 8) {
                    Button {
                        Task { await appState.toggleRecording() }
                    } label: {
                        HStack {
                            Image(systemName: appState.recorder.isRecording ? "stop.fill" : "record.circle.fill")
                            Text(appState.recorder.isRecording ? "Arrêter l'enregistrement" : "Enregistrer un appel")
                                .fontWeight(.semibold)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(appState.recorder.isRecording ? .red : .accentColor)
                    .controlSize(.large)

                    if appState.recorder.isRecording {
                        HStack {
                            Circle()
                                .fill(.red)
                                .frame(width: 8, height: 8)
                            Text("Enregistrement : \(formatTimer(appState.recorder.elapsedTime))")
                                .font(.caption.monospacedDigit())
                                .foregroundStyle(.red)
                        }
                    } else if appState.autoRecordCalls {
                        HStack(spacing: 6) {
                            Circle()
                                .fill(.green)
                                .frame(width: 7, height: 7)
                            Text("Détection auto Phone / WhatsApp active")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                    }

                    if let err = appState.errorMessage {
                        Text(err)
                            .font(.caption)
                            .foregroundStyle(.red)
                            .lineLimit(3)
                    }
                }
                .padding(12)

                Divider()

                List(filteredRecordings, selection: $appState.selectedRecordingID) { rec in
                    RecordingRowView(recording: rec)
                        .tag(rec.id)
                        .contextMenu {
                            Button("Générer / Régénérer le récap") {
                                Task { await appState.generateRecap(for: rec.id) }
                            }
                            Button("Afficher dans le Finder") {
                                let url = StorageManager.shared.audioURL(for: rec)
                                NSWorkspace.shared.activateFileViewerSelecting([url])
                            }
                            Divider()
                            Button("Supprimer...", role: .destructive) {
                                recordingPendingDelete = rec
                            }
                        }
                }
                .searchable(text: $searchText, prompt: "Rechercher un appel ou mot-clé")
            }
            .navigationSplitViewColumnWidth(min: 240, ideal: 270)
            .toolbar {
                ToolbarItem {
                    Button {
                        showImporter = true
                    } label: {
                        Label("Importer audio", systemImage: "square.and.arrow.down")
                    }
                }
            }
        } detail: {
            if let recording = appState.selectedRecording {
                RecordingDetailView(appState: appState, recording: recording)
            } else {
                VStack(spacing: 16) {
                    ContentUnavailableView(
                        "Aucun appel sélectionné",
                        systemImage: "waveform.and.mic",
                        description: Text("Clique sur « Enregistrer un appel » pour capturer le son de ton appel et ton micro.")
                    )
                    Button {
                        Task { await appState.toggleRecording() }
                    } label: {
                        Label(
                            appState.recorder.isRecording ? "Arrêter l'enregistrement" : "Enregistrer un appel",
                            systemImage: appState.recorder.isRecording ? "stop.fill" : "record.circle.fill"
                        )
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(appState.recorder.isRecording ? .red : .accentColor)
                    .controlSize(.large)
                }
            }
        }
        .fileImporter(
            isPresented: $showImporter,
            allowedContentTypes: [.audio],
            allowsMultipleSelection: false
        ) { result in
            if case .success(let urls) = result, let url = urls.first {
                Task { await appState.importAudio(from: url) }
            }
        }
        .confirmationDialog(
            "Supprimer cet enregistrement ?",
            isPresented: Binding(
                get: { recordingPendingDelete != nil },
                set: { if !$0 { recordingPendingDelete = nil } }
            ),
            presenting: recordingPendingDelete
        ) { rec in
            Button("Mettre à la Corbeille", role: .destructive) {
                appState.deleteRecording(rec)
                recordingPendingDelete = nil
            }
            Button("Annuler", role: .cancel) {
                recordingPendingDelete = nil
            }
        } message: { rec in
            Text("« \(rec.title) » sera déplacé dans la Corbeille.")
        }
        .overlay(alignment: .bottom) {
            if let deleted = appState.recentlyDeleted {
                HStack(spacing: 12) {
                    Image(systemName: "trash")
                        .foregroundStyle(.secondary)
                    Text("« \(deleted.recording.title) » déplacé dans la Corbeille")
                        .lineLimit(1)
                    Button("Annuler") {
                        appState.undoDelete()
                    }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.small)
                    Button {
                        appState.dismissUndoBanner()
                    } label: {
                        Image(systemName: "xmark")
                    }
                    .buttonStyle(.plain)
                    .foregroundStyle(.secondary)
                }
                .padding(.horizontal, 14)
                .padding(.vertical, 10)
                .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))
                .shadow(radius: 8)
                .padding(.bottom, 16)
                .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
        .animation(.easeInOut(duration: 0.2), value: appState.recentlyDeleted != nil)
    }

    private func formatTimer(_ interval: TimeInterval) -> String {
        let total = Int(interval)
        return String(format: "%02d:%02d", total / 60, total % 60)
    }
}

struct SourceIconView: View {
    let source: String?
    var iconSize: CGFloat = 18

    var body: some View {
        switch source {
        case "WhatsApp":
            WhatsAppLogoView(size: iconSize)
                .help("WhatsApp")
        case "Phone":
            ZStack {
                Circle()
                    .fill(Color.blue)
                Circle()
                    .stroke(Color.white.opacity(0.9), lineWidth: 1.5)
                Image(systemName: "phone.fill")
                    .font(.system(size: iconSize * 0.52, weight: .bold))
                    .foregroundStyle(.white)
            }
            .frame(width: iconSize, height: iconSize)
            .help("Téléphone")
        default:
            Image(systemName: "waveform")
                .foregroundStyle(.secondary)
                .frame(width: iconSize, height: iconSize)
        }
    }
}

struct WhatsAppLogoView: View {
    let size: CGFloat

    var body: some View {
        ZStack {
            // Bulle WhatsApp verte avec contour blanc pour rester lisible sur fond bleu
            WhatsAppBubbleShape()
                .fill(Color(red: 0.145, green: 0.827, blue: 0.40))
            WhatsAppBubbleShape()
                .stroke(Color.white.opacity(0.92), lineWidth: max(1.2, size * 0.08))
            Image(systemName: "phone.fill")
                .font(.system(size: size * 0.48, weight: .bold))
                .foregroundStyle(.white)
                .rotationEffect(.degrees(6))
                .offset(x: size * 0.02, y: -size * 0.02)
        }
        .frame(width: size, height: size)
    }
}

struct WhatsAppBubbleShape: Shape {
    func path(in rect: CGRect) -> Path {
        let r = min(rect.width, rect.height) / 2
        let center = CGPoint(x: rect.midX, y: rect.midY)
        var path = Path()
        // Cercle principal avec petite pointe en bas à gauche (style logo WhatsApp)
        path.addArc(
            center: center,
            radius: r * 0.92,
            startAngle: .degrees(145),
            endAngle: .degrees(115),
            clockwise: false
        )
        path.addLine(to: CGPoint(x: rect.minX + rect.width * 0.06, y: rect.maxY - rect.height * 0.06))
        path.closeSubpath()
        return path
    }
}

struct RecordingRowView: View {
    let recording: CallRecording

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 6) {
                SourceIconView(source: recording.source)
                Text(recording.title)
                    .font(.headline)
                    .lineLimit(1)
                if let phone = recording.phoneNumber, !phone.isEmpty {
                    Text(phone)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }
                Spacer()
                if recording.status == .transcribing {
                    ProgressView()
                        .controlSize(.small)
                } else if recording.status == .completed {
                    Image(systemName: "sparkles")
                        .foregroundStyle(.green)
                        .font(.caption)
                }
            }
            HStack {
                Text(recording.formattedDate(long: false))
                Spacer()
                Text(recording.formattedDuration)
                    .monospacedDigit()
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .padding(.vertical, 2)
    }
}

struct RecordingDetailView: View {
    @ObservedObject var appState: AppState
    let recording: CallRecording
    @State private var selectedTab = 0

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            // Header + Actions
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .firstTextBaseline, spacing: 8) {
                        SourceIconView(source: recording.source, iconSize: 24)
                            .alignmentGuide(.firstTextBaseline) { d in d[.bottom] - 3 }
                        TextField("Titre", text: Binding(
                            get: { recording.title },
                            set: { appState.updateTitle(for: recording.id, newTitle: $0) }
                        ))
                        .font(.title2.bold())
                        .textFieldStyle(.plain)
                        .fixedSize(horizontal: true, vertical: false)

                        TextField("Numéro", text: Binding(
                            get: { recording.phoneNumber ?? "" },
                            set: { appState.updatePhoneNumber(for: recording.id, newPhone: $0) }
                        ))
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .textFieldStyle(.plain)
                    }

                    Text("\(recording.formattedDate(long: true)) • \(recording.formattedDuration)")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                Spacer()

                Button {
                    Task { await appState.generateRecap(for: recording.id) }
                } label: {
                    if recording.status == .transcribing {
                        ProgressView().controlSize(.small)
                    } else {
                        Label(recording.summary == nil ? "Générer le récap" : "Régénérer", systemImage: "sparkles")
                    }
                }
                .disabled(recording.status == .transcribing)
                .buttonStyle(.borderedProminent)
            }

            // Audio Player Bar
            AudioPlayerBar(player: appState.player, recording: recording)

            if let err = appState.errorMessage {
                Text(err)
                    .font(.caption)
                    .foregroundStyle(.red)
            }

            // Tabs: Recap vs Transcript + Copier sur la même ligne
            HStack {
                Picker("", selection: $selectedTab) {
                    Text("Récapitulatif").tag(0)
                    Text("Transcription").tag(1)
                }
                .pickerStyle(.segmented)
                .frame(width: 260)

                Spacer()

                if selectedTab == 0, let summary = recording.summary, !summary.isEmpty {
                    Button {
                        NSPasteboard.general.clearContents()
                        NSPasteboard.general.setString(summary, forType: .string)
                    } label: {
                        Label("Copier le récap", systemImage: "doc.on.doc")
                    }
                    .buttonStyle(.bordered)
                    .controlSize(.small)
                } else if selectedTab == 1, let transcript = recording.transcript, !transcript.isEmpty {
                    Button {
                        NSPasteboard.general.clearContents()
                        NSPasteboard.general.setString(transcript, forType: .string)
                    } label: {
                        Label("Copier la transcription", systemImage: "doc.on.doc")
                    }
                    .buttonStyle(.bordered)
                    .controlSize(.small)
                }
            }

            ScrollView {
                if selectedTab == 0 {
                    if let summary = recording.summary, !summary.isEmpty {
                        RecapFormattedView(markdown: summary)
                    } else {
                        ContentUnavailableView(
                            "Pas encore de récap",
                            systemImage: "text.badge.star",
                            description: Text("Configure ta clé API dans Réglages puis clique sur « Générer le récap ».")
                        )
                        .padding(.top, 40)
                    }
                } else {
                    if let transcript = recording.transcript, !transcript.isEmpty {
                        TranscriptFormattedView(transcript: transcript)
                    } else {
                        ContentUnavailableView(
                            "Pas encore de transcription",
                            systemImage: "text.bubble",
                            description: Text("La transcription apparaîtra ici après l'analyse IA.")
                        )
                        .padding(.top, 40)
                    }
                }
            }
            .padding()
            .background(Color(nsColor: .controlBackgroundColor))
            .clipShape(RoundedRectangle(cornerRadius: 10))
        }
        .padding(20)
    }
}

struct RecapSection: Identifiable {
    let id = UUID()
    let title: String
    var lines: [String]
}

struct RecapFormattedView: View {
    let markdown: String

    private var sections: [RecapSection] {
        var result: [RecapSection] = []
        var currentTitle: String?
        var currentLines: [String] = []

        for rawLine in markdown.components(separatedBy: .newlines) {
            let line = rawLine.trimmingCharacters(in: .whitespaces)
            if line.isEmpty { continue }

            if line.hasPrefix("#") {
                if let title = currentTitle {
                    result.append(RecapSection(title: title, lines: currentLines))
                } else if !currentLines.isEmpty {
                    result.append(RecapSection(title: "Résumé", lines: currentLines))
                }
                currentTitle = line.drop(while: { $0 == "#" || $0 == " " }).trimmingCharacters(in: .whitespaces)
                currentLines = []
            } else {
                currentLines.append(line)
            }
        }

        if let title = currentTitle {
            result.append(RecapSection(title: title, lines: currentLines))
        } else if !currentLines.isEmpty {
            result.append(RecapSection(title: "Résumé", lines: currentLines))
        }
        return result
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(sections) { section in
                VStack(alignment: .leading, spacing: 5) {
                    HStack(spacing: 6) {
                        Image(systemName: icon(for: section.title))
                            .foregroundStyle(color(for: section.title))
                            .font(.subheadline)
                        Text(section.title)
                            .font(.subheadline.weight(.semibold))
                    }

                    VStack(alignment: .leading, spacing: 3) {
                        ForEach(Array(section.lines.enumerated()), id: \.offset) { _, line in
                            lineView(for: line)
                        }
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 9)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.primary.opacity(0.035))
                .clipShape(RoundedRectangle(cornerRadius: 8))
            }
        }
        .textSelection(.enabled)
    }

    @ViewBuilder
    private func lineView(for line: String) -> some View {
        if line.hasPrefix("- [ ] ") || line.hasPrefix("- [x] ") || line.hasPrefix("- [X] ") {
            let checked = line.hasPrefix("- [x] ") || line.hasPrefix("- [X] ")
            let text = String(line.dropFirst(6))
            HStack(alignment: .top, spacing: 8) {
                Image(systemName: checked ? "checkmark.square.fill" : "square")
                    .foregroundStyle(checked ? .green : .orange)
                    .padding(.top, 2)
                inlineMarkdownText(text)
            }
        } else if line.hasPrefix("- ") || line.hasPrefix("• ") {
            let text = String(line.dropFirst(2))
            HStack(alignment: .top, spacing: 8) {
                Text("•")
                    .fontWeight(.bold)
                    .foregroundStyle(.secondary)
                inlineMarkdownText(text)
            }
        } else {
            inlineMarkdownText(line)
        }
    }

    private func inlineMarkdownText(_ text: String) -> Text {
        if let attr = try? AttributedString(markdown: text) {
            return Text(attr)
        }
        return Text(text)
    }

    private func icon(for title: String) -> String {
        let lower = title.lowercased()
        if lower.contains("contexte") { return "info.circle.fill" }
        if lower.contains("point") { return "list.bullet.circle.fill" }
        if lower.contains("décision") || lower.contains("accord") { return "checkmark.seal.fill" }
        if lower.contains("action") || lower.contains("suivre") { return "arrow.right.circle.fill" }
        return "doc.text.fill"
    }

    private func color(for title: String) -> Color {
        let lower = title.lowercased()
        if lower.contains("contexte") { return .blue }
        if lower.contains("point") { return .indigo }
        if lower.contains("décision") || lower.contains("accord") { return .green }
        if lower.contains("action") || lower.contains("suivre") { return .orange }
        return .accentColor
    }
}

struct TranscriptTurn: Identifiable {
    let id = UUID()
    let speaker: String?
    let timestamp: String?
    let text: String
}

struct TranscriptFormattedView: View {
    let transcript: String

    private var turns: [TranscriptTurn] {
        let blocks = transcript
            .components(separatedBy: "\n\n")
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty }

        return blocks.map { block in
            // Format attendu : "Speaker (00:02) : Texte..."
            if let colonRange = block.range(of: ") : ") {
                let prefix = String(block[..<colonRange.lowerBound])
                let text = String(block[colonRange.upperBound...])
                if let parenOpen = prefix.lastIndex(of: "(") {
                    let speaker = String(prefix[..<parenOpen]).trimmingCharacters(in: .whitespaces)
                    let time = String(prefix[prefix.index(after: parenOpen)...]).trimmingCharacters(in: .whitespaces)
                    return TranscriptTurn(speaker: speaker, timestamp: time, text: text)
                }
            }
            return TranscriptTurn(speaker: nil, timestamp: nil, text: block)
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(turns) { turn in
                VStack(alignment: .leading, spacing: 4) {
                    if let speaker = turn.speaker {
                        HStack(spacing: 6) {
                            Image(systemName: "person.fill")
                                .font(.caption)
                                .foregroundStyle(speaker == "Moi" ? Color.accentColor : Color.green)
                            Text(speaker)
                                .font(.subheadline.weight(.semibold))
                                .foregroundStyle(speaker == "Moi" ? Color.accentColor : Color.green)
                            if let ts = turn.timestamp {
                                Text(ts)
                                    .font(.caption.monospacedDigit())
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                    Text(turn.text)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 9)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color.primary.opacity(0.035))
                .clipShape(RoundedRectangle(cornerRadius: 8))
            }
        }
        .textSelection(.enabled)
    }
}

struct AudioPlayerBar: View {
    @ObservedObject var player: AudioPlayerManager
    let recording: CallRecording

    private var isThisPlaying: Bool {
        player.playingRecordingID == recording.id
    }

    var body: some View {
        HStack(spacing: 12) {
            Button {
                let url = StorageManager.shared.audioURL(for: recording)
                player.togglePlay(url: url, recordingID: recording.id)
            } label: {
                Image(systemName: (isThisPlaying && player.isPlaying) ? "pause.circle.fill" : "play.circle.fill")
                    .font(.title)
            }
            .buttonStyle(.plain)

            Slider(
                value: Binding(
                    get: { isThisPlaying ? player.currentTime : 0 },
                    set: { if isThisPlaying { player.seek(to: $0) } }
                ),
                in: 0...max(isThisPlaying ? player.duration : recording.duration, 1)
            )

            Text(formatTime(isThisPlaying ? player.currentTime : 0))
                .font(.caption.monospacedDigit())
                .foregroundStyle(.secondary)
        }
        .padding(10)
        .background(Color(nsColor: .windowBackgroundColor))
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    private func formatTime(_ t: TimeInterval) -> String {
        let s = Int(t)
        return String(format: "%02d:%02d", s / 60, s % 60)
    }
}

// MARK: - Settings

struct SettingsView: View {
    @ObservedObject var appState: AppState

    var body: some View {
        Form {
            Section("Fournisseur IA (Transcription & Récap)") {
                Picker("Modèle", selection: $appState.aiProvider) {
                    ForEach(AIProvider.allCases) { provider in
                        Text(provider.rawValue).tag(provider)
                    }
                }

                switch appState.aiProvider {
                case .gemini:
                    SecureField("Clé API Gemini (AI Studio)", text: $appState.geminiAPIKey)
                case .openai:
                    SecureField("Clé API OpenAI", text: $appState.openAIAPIKey)
                case .deepseek:
                    SecureField("Clé API DeepSeek", text: $appState.deepSeekAPIKey)
                }
            }

            Section("Enregistrement") {
                Toggle("Enregistrer automatiquement les appels (Phone / WhatsApp)", isOn: $appState.autoRecordCalls)
                Toggle("Enregistrer aussi mon micro", isOn: $appState.recordMicrophone)
                Toggle("Générer le récap automatiquement après l'arrêt", isOn: $appState.autoSummarize)
            }

            Section("Stockage (ex. Google Drive)") {
                VStack(alignment: .leading, spacing: 8) {
                    Text(appState.storageDirectoryPath)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineLimit(2)
                        .textSelection(.enabled)

                    HStack {
                        Button("Choisir un dossier...") {
                            let panel = NSOpenPanel()
                            panel.canChooseFiles = false
                            panel.canChooseDirectories = true
                            panel.canCreateDirectories = true
                            panel.prompt = "Utiliser ce dossier"
                            panel.message = "Un sous-dossier « CallRecap » sera créé dans le dossier choisi (ex. Mon Drive)."
                            let cloudStorage = FileManager.default.homeDirectoryForCurrentUser
                                .appendingPathComponent("Library/CloudStorage")
                            if FileManager.default.fileExists(atPath: cloudStorage.path) {
                                panel.directoryURL = cloudStorage
                            }
                            if panel.runModal() == .OK, let url = panel.url {
                                appState.setStorageDirectory(url)
                            }
                        }

                        Button("Ouvrir") {
                            NSWorkspace.shared.open(StorageManager.shared.baseDirectory)
                        }

                        Spacer()

                        Button("Par défaut") {
                            appState.resetStorageDirectory()
                        }
                        .font(.caption)
                    }
                }
            }
        }
        .formStyle(.grouped)
        .padding()
    }
}
