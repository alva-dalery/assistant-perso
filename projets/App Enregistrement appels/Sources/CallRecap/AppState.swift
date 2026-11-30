import AppKit
import Foundation
import SwiftUI

@MainActor
final class AppState: ObservableObject {
    struct RecentlyDeleted {
        let recording: CallRecording
        let originalIndex: Int
        let trashedURLs: StorageManager.TrashedTrackURLs
    }

    @Published var recordings: [CallRecording] = []
    @Published var selectedRecordingID: UUID?
    @Published var errorMessage: String?
    @Published var recentlyDeleted: RecentlyDeleted?
    private var undoDismissTask: Task<Void, Never>?

    @Published var aiProvider: AIProvider {
        didSet { UserDefaults.standard.set(aiProvider.rawValue, forKey: "aiProvider") }
    }
    @Published var geminiAPIKey: String {
        didSet { UserDefaults.standard.set(geminiAPIKey, forKey: "geminiAPIKey") }
    }
    @Published var openAIAPIKey: String {
        didSet { UserDefaults.standard.set(openAIAPIKey, forKey: "openAIAPIKey") }
    }
    @Published var deepSeekAPIKey: String {
        didSet { UserDefaults.standard.set(deepSeekAPIKey, forKey: "deepSeekAPIKey") }
    }
    @Published var recordMicrophone: Bool {
        didSet { UserDefaults.standard.set(recordMicrophone, forKey: "recordMicrophone") }
    }
    @Published var autoSummarize: Bool {
        didSet { UserDefaults.standard.set(autoSummarize, forKey: "autoSummarize") }
    }
    @Published var autoRecordCalls: Bool {
        didSet {
            UserDefaults.standard.set(autoRecordCalls, forKey: "autoRecordCalls")
            callMonitor.isEnabled = autoRecordCalls
        }
    }
    @Published var storageDirectoryPath: String = StorageManager.shared.baseDirectory.path

    let recorder = CallAudioRecorder()
    let player = AudioPlayerManager()
    let callMonitor = CallMonitor()

    private var activeRecordingID: UUID?
    private var activeAudioFileName: String?
    private var activeCallSource: String?
    private var activeContactName: String?
    private var activePhoneNumber: String?
    private var activeStartDate: Date?
    private var startedAutomatically = false

    init() {
        let savedProvider = UserDefaults.standard.string(forKey: "aiProvider") ?? ""
        self.aiProvider = AIProvider(rawValue: savedProvider) ?? .gemini
        self.geminiAPIKey = UserDefaults.standard.string(forKey: "geminiAPIKey") ?? ""
        self.openAIAPIKey = UserDefaults.standard.string(forKey: "openAIAPIKey") ?? ""
        self.deepSeekAPIKey = UserDefaults.standard.string(forKey: "deepSeekAPIKey") ?? ""
        self.recordMicrophone = UserDefaults.standard.object(forKey: "recordMicrophone") as? Bool ?? true
        self.autoSummarize = UserDefaults.standard.object(forKey: "autoSummarize") as? Bool ?? true
        let autoRec = UserDefaults.standard.object(forKey: "autoRecordCalls") as? Bool ?? true
        self.autoRecordCalls = autoRec

        self.recordings = StorageManager.shared.loadRecordings().sorted { $0.date > $1.date }
        self.selectedRecordingID = recordings.first?.id

        setupCallMonitor()
        self.callMonitor.isEnabled = autoRec
    }

    private func setupCallMonitor() {
        callMonitor.onCallStarted = { [weak self] call in
            guard let self, !self.recorder.isRecording else { return }
            Task {
                await self.startRecording(
                    source: call.source,
                    contactName: call.contactName,
                    phoneNumber: call.phoneNumber,
                    automatic: true
                )
            }
        }
        callMonitor.onCallEnded = { [weak self] in
            guard let self, self.recorder.isRecording, self.startedAutomatically else { return }
            if let latestName = self.callMonitor.activeCall?.contactName, self.activeContactName == nil {
                self.activeContactName = latestName
            }
            if let latestPhone = self.callMonitor.activeCall?.phoneNumber, self.activePhoneNumber == nil {
                self.activePhoneNumber = latestPhone
            }
            Task {
                // Délai de grâce pour ne pas couper le tout dernier mot au raccrochage
                try? await Task.sleep(for: .milliseconds(800))
                guard self.recorder.isRecording, self.startedAutomatically else { return }
                await self.stopRecording()
            }
        }
    }

    var currentAPIKey: String {
        switch aiProvider {
        case .gemini: return geminiAPIKey
        case .openai: return openAIAPIKey
        case .deepseek: return deepSeekAPIKey
        }
    }

    var selectedRecording: CallRecording? {
        recordings.first { $0.id == selectedRecordingID }
    }

    func toggleRecording() async {
        if recorder.isRecording {
            await stopRecording()
        } else {
            await startRecording()
        }
    }

    func startRecording(
        source: String? = nil,
        contactName: String? = nil,
        phoneNumber: String? = nil,
        automatic: Bool = false
    ) async {
        errorMessage = nil
        let id = UUID()
        let now = Date()
        let fileName = Self.makeFileName(date: now, source: source, contactName: contactName)
        let outputURL = StorageManager.shared.baseDirectory.appendingPathComponent(fileName)

        do {
            try await recorder.startRecording(outputURL: outputURL, recordMicrophone: recordMicrophone)
            activeRecordingID = id
            activeAudioFileName = fileName
            activeCallSource = source
            activeContactName = contactName
            activePhoneNumber = phoneNumber
            activeStartDate = now
            startedAutomatically = automatic
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func stopRecording() async {
        guard let id = activeRecordingID, let fileName = activeAudioFileName else { return }
        let startDate = activeStartDate ?? Date()
        let source = activeCallSource ?? callMonitor.activeCall?.source
        let contact = activeContactName ?? callMonitor.activeCall?.contactName
        let phone = activePhoneNumber ?? callMonitor.activeCall?.phoneNumber
        let wasAutomatic = startedAutomatically

        let micTrackURL = StorageManager.shared.micTrackURL(for: id)
        let sysTrackURL = StorageManager.shared.sysTrackURL(for: id)

        do {
            let duration = try await recorder.stopRecording(
                micTrackDestination: micTrackURL,
                sysTrackDestination: sysTrackURL
            )
            activeRecordingID = nil
            activeAudioFileName = nil
            activeCallSource = nil
            activeContactName = nil
            activePhoneNumber = nil
            activeStartDate = nil
            startedAutomatically = false

            // Ignore les faux positifs très courts (< 5s) en mode automatique
            if wasAutomatic && duration < 5 {
                let url = StorageManager.shared.baseDirectory.appendingPathComponent(fileName)
                try? FileManager.default.removeItem(at: url)
                try? FileManager.default.removeItem(at: micTrackURL)
                try? FileManager.default.removeItem(at: sysTrackURL)
                return
            }

            let title = Self.makeDisplayTitle(source: source, contactName: contact)
            let newRec = CallRecording(
                id: id,
                title: title,
                phoneNumber: phone,
                source: source,
                date: startDate,
                timeZoneIdentifier: TimeZone.current.identifier,
                duration: duration,
                audioFileName: fileName,
                transcript: nil,
                summary: nil,
                status: .recorded
            )
            recordings.insert(newRec, at: 0)
            selectedRecordingID = newRec.id
            StorageManager.shared.saveRecordings(recordings)

            if autoSummarize && !currentAPIKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                await generateRecap(for: newRec.id)
            }
        } catch {
            errorMessage = error.localizedDescription
            activeRecordingID = nil
            activeAudioFileName = nil
            activeCallSource = nil
            activeContactName = nil
            activePhoneNumber = nil
            activeStartDate = nil
            startedAutomatically = false
        }
    }

    private static func makeDisplayTitle(source: String?, contactName: String?) -> String {
        if let contactName, !contactName.isEmpty {
            return contactName
        }
        if let source, !source.isEmpty {
            return "Appel \(source)"
        }
        return "Nouvel appel"
    }

    private static func makeFileName(date: Date, source: String?, contactName: String?) -> String {
        let df = DateFormatter()
        df.dateFormat = "yyyy-MM-dd_HH-mm-ss"
        var parts = [df.string(from: date)]
        if let source, !source.isEmpty { parts.append(source) }
        if let contactName, !contactName.isEmpty { parts.append(contactName) }
        let raw = parts.joined(separator: "_")
        let sanitized = raw.replacingOccurrences(of: "[^A-Za-z0-9_\\-À-ÿ]", with: "_", options: .regularExpression)
        return "\(sanitized).m4a"
    }

    func importAudio(from sourceURL: URL) async {
        errorMessage = nil
        let id = UUID()
        let ext = sourceURL.pathExtension.isEmpty ? "m4a" : sourceURL.pathExtension
        let fileName = "import_\(id.uuidString.prefix(8)).\(ext)"
        let destURL = StorageManager.shared.baseDirectory.appendingPathComponent(fileName)

        do {
            let accessing = sourceURL.startAccessingSecurityScopedResource()
            defer { if accessing { sourceURL.stopAccessingSecurityScopedResource() } }
            try FileManager.default.copyItem(at: sourceURL, to: destURL)

            let asset = AVURLAsset(url: destURL)
            let durationCM = try await asset.load(.duration)
            let duration = CMTimeGetSeconds(durationCM)

            let newRec = CallRecording(
                id: id,
                title: sourceURL.deletingPathExtension().lastPathComponent,
                date: Date(),
                timeZoneIdentifier: TimeZone.current.identifier,
                duration: duration.isFinite ? duration : 0,
                audioFileName: fileName,
                transcript: nil,
                summary: nil,
                status: .recorded
            )
            recordings.insert(newRec, at: 0)
            selectedRecordingID = newRec.id
            StorageManager.shared.saveRecordings(recordings)

            if autoSummarize && !currentAPIKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                await generateRecap(for: newRec.id)
            }
        } catch {
            errorMessage = "Impossible d'importer le fichier : \(error.localizedDescription)"
        }
    }

    func generateRecap(for recordingID: UUID) async {
        guard let index = recordings.firstIndex(where: { $0.id == recordingID }) else { return }
        recordings[index].status = .transcribing
        StorageManager.shared.saveRecordings(recordings)

        let rec = recordings[index]
        let audioURL = StorageManager.shared.audioURL(for: rec)
        let micURL = StorageManager.shared.micTrackURL(for: rec.id)
        let sysURL = StorageManager.shared.sysTrackURL(for: rec.id)

        do {
            let result = try await AIRecapService.shared.generateRecap(
                audioURL: audioURL,
                micURL: micURL,
                sysURL: sysURL,
                contactName: rec.source != nil ? rec.title : nil,
                provider: aiProvider,
                apiKey: currentAPIKey
            )
            if let idx = recordings.firstIndex(where: { $0.id == recordingID }) {
                if recordings[idx].source == nil && recordings[idx].title == "Nouvel appel" {
                    recordings[idx].title = result.title
                }
                recordings[idx].transcript = result.transcript
                recordings[idx].summary = result.summary
                recordings[idx].status = .completed
                StorageManager.shared.saveRecordings(recordings)
            }
        } catch {
            if let idx = recordings.firstIndex(where: { $0.id == recordingID }) {
                recordings[idx].status = .failed
                StorageManager.shared.saveRecordings(recordings)
            }
            errorMessage = error.localizedDescription
        }
    }

    func deleteRecording(_ recording: CallRecording) {
        if player.playingRecordingID == recording.id {
            player.stop()
        }
        let index = recordings.firstIndex(where: { $0.id == recording.id }) ?? 0
        let trashed = StorageManager.shared.trashRecording(recording)
        recordings.removeAll { $0.id == recording.id }
        if selectedRecordingID == recording.id {
            selectedRecordingID = recordings.first?.id
        }
        StorageManager.shared.saveRecordings(recordings)

        recentlyDeleted = RecentlyDeleted(recording: recording, originalIndex: index, trashedURLs: trashed)
        undoDismissTask?.cancel()
        undoDismissTask = Task { [weak self] in
            try? await Task.sleep(for: .seconds(8))
            guard !Task.isCancelled else { return }
            self?.recentlyDeleted = nil
        }
    }

    func undoDelete() {
        guard let item = recentlyDeleted else { return }
        undoDismissTask?.cancel()
        recentlyDeleted = nil

        StorageManager.shared.restoreRecording(item.recording, from: item.trashedURLs)
        let insertIndex = min(item.originalIndex, recordings.count)
        recordings.insert(item.recording, at: insertIndex)
        selectedRecordingID = item.recording.id
        StorageManager.shared.saveRecordings(recordings)
    }

    func dismissUndoBanner() {
        undoDismissTask?.cancel()
        recentlyDeleted = nil
    }

    func updateTitle(for recordingID: UUID, newTitle: String) {
        guard let idx = recordings.firstIndex(where: { $0.id == recordingID }) else { return }
        recordings[idx].title = newTitle
        StorageManager.shared.saveRecordings(recordings)
    }

    func updatePhoneNumber(for recordingID: UUID, newPhone: String) {
        guard let idx = recordings.firstIndex(where: { $0.id == recordingID }) else { return }
        let trimmed = newPhone.trimmingCharacters(in: .whitespacesAndNewlines)
        recordings[idx].phoneNumber = trimmed.isEmpty ? nil : trimmed
        StorageManager.shared.saveRecordings(recordings)
    }

    func setStorageDirectory(_ folderURL: URL) {
        errorMessage = nil
        do {
            try StorageManager.shared.setStorageDirectory(folderURL)
            storageDirectoryPath = StorageManager.shared.baseDirectory.path
            recordings = StorageManager.shared.loadRecordings().sorted { $0.date > $1.date }
            selectedRecordingID = recordings.first?.id
        } catch {
            errorMessage = "Impossible de changer le dossier : \(error.localizedDescription)"
        }
    }

    func resetStorageDirectory() {
        errorMessage = nil
        do {
            try StorageManager.shared.resetToDefaultDirectory()
            storageDirectoryPath = StorageManager.shared.baseDirectory.path
            recordings = StorageManager.shared.loadRecordings().sorted { $0.date > $1.date }
            selectedRecordingID = recordings.first?.id
        } catch {
            errorMessage = "Impossible de réinitialiser le dossier : \(error.localizedDescription)"
        }
    }
}

import AVFoundation
