import Foundation

struct CallRecording: Identifiable, Codable, Equatable, Sendable {
    let id: UUID
    var title: String
    var phoneNumber: String?
    var source: String?
    let date: Date
    var timeZoneIdentifier: String?
    var duration: TimeInterval
    let audioFileName: String
    var transcript: String?
    var summary: String?
    var status: RecordingStatus

    enum RecordingStatus: String, Codable, Sendable {
        case recorded
        case transcribing
        case completed
        case failed
    }

    func formattedDate(long: Bool = false) -> String {
        let tz = timeZoneIdentifier.flatMap { TimeZone(identifier: $0) } ?? TimeZone.current
        let df = DateFormatter()
        df.locale = Locale(identifier: "fr_FR")
        df.timeZone = tz
        df.dateFormat = long ? "d MMMM yyyy 'à' HH:mm" : "d MMM yyyy 'à' HH:mm"

        let seconds = tz.secondsFromGMT(for: date)
        let hours = seconds / 3600
        let mins = abs(seconds % 3600) / 60
        let offsetStr: String
        if mins == 0 {
            offsetStr = String(format: "UTC%+d", hours)
        } else {
            offsetStr = String(format: "UTC%+d:%02d", hours, mins)
        }
        return "\(df.string(from: date)) (\(offsetStr))"
    }

    var formattedDuration: String {
        let totalSeconds = Int(duration)
        let hours = totalSeconds / 3600
        let minutes = (totalSeconds % 3600) / 60
        let seconds = totalSeconds % 60
        if hours > 0 {
            return String(format: "%d:%02d:%02d", hours, minutes, seconds)
        }
        return String(format: "%02d:%02d", minutes, seconds)
    }
}

@MainActor
final class StorageManager {
    static let shared = StorageManager()

    static let defaultDirectory: URL = {
        let docs = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first!
        return docs.appendingPathComponent("CallRecap", isDirectory: true)
    }()

    private(set) var baseDirectory: URL
    var tracksDirectory: URL {
        baseDirectory.appendingPathComponent(".tracks", isDirectory: true)
    }
    private var metadataFileURL: URL {
        baseDirectory.appendingPathComponent("recordings.json")
    }

    private init() {
        if let savedPath = UserDefaults.standard.string(forKey: "storageDirectoryPath"), !savedPath.isEmpty {
            baseDirectory = URL(fileURLWithPath: savedPath, isDirectory: true)
        } else {
            baseDirectory = Self.defaultDirectory
        }
        ensureDirectoriesExist()
    }

    private func ensureDirectoriesExist() {
        try? FileManager.default.createDirectory(at: baseDirectory, withIntermediateDirectories: true)
        try? FileManager.default.createDirectory(at: tracksDirectory, withIntermediateDirectories: true)
    }

    func setStorageDirectory(_ newURL: URL) throws {
        let fm = FileManager.default
        let targetDir = newURL.appendingPathComponent("CallRecap", isDirectory: true)
        let oldDir = baseDirectory

        try fm.createDirectory(at: targetDir, withIntermediateDirectories: true)
        let targetTracks = targetDir.appendingPathComponent(".tracks", isDirectory: true)
        try fm.createDirectory(at: targetTracks, withIntermediateDirectories: true)

        if oldDir.standardizedFileURL != targetDir.standardizedFileURL {
            // Copie les enregistrements existants vers le nouveau dossier s'il n'y a pas déjà de conflit
            if let items = try? fm.contentsOfDirectory(at: oldDir, includingPropertiesForKeys: nil) {
                for item in items {
                    let dest = targetDir.appendingPathComponent(item.lastPathComponent)
                    if item.lastPathComponent == ".tracks" {
                        if let trackItems = try? fm.contentsOfDirectory(at: item, includingPropertiesForKeys: nil) {
                            for t in trackItems {
                                let tDest = targetTracks.appendingPathComponent(t.lastPathComponent)
                                if !fm.fileExists(atPath: tDest.path) {
                                    try? fm.copyItem(at: t, to: tDest)
                                }
                            }
                        }
                    } else if !fm.fileExists(atPath: dest.path) {
                        try? fm.copyItem(at: item, to: dest)
                    }
                }
            }
        }

        baseDirectory = targetDir
        UserDefaults.standard.set(targetDir.path, forKey: "storageDirectoryPath")
        ensureDirectoriesExist()
    }

    func resetToDefaultDirectory() throws {
        let fm = FileManager.default
        try fm.createDirectory(at: Self.defaultDirectory, withIntermediateDirectories: true)
        baseDirectory = Self.defaultDirectory
        UserDefaults.standard.removeObject(forKey: "storageDirectoryPath")
        ensureDirectoriesExist()
    }

    func audioURL(for recording: CallRecording) -> URL {
        baseDirectory.appendingPathComponent(recording.audioFileName)
    }

    func micTrackURL(for id: UUID) -> URL {
        tracksDirectory.appendingPathComponent("\(id.uuidString)_mic.m4a")
    }

    func sysTrackURL(for id: UUID) -> URL {
        tracksDirectory.appendingPathComponent("\(id.uuidString)_sys.m4a")
    }

    func loadRecordings() -> [CallRecording] {
        guard let data = try? Data(contentsOf: metadataFileURL) else { return [] }
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        return (try? decoder.decode([CallRecording].self, from: data)) ?? []
    }

    func saveRecordings(_ recordings: [CallRecording]) {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        encoder.dateEncodingStrategy = .iso8601
        guard let data = try? encoder.encode(recordings) else { return }
        try? data.write(to: metadataFileURL, options: .atomic)
    }

    struct TrashedTrackURLs: Sendable {
        let audioTrashURL: URL?
        let micTrashURL: URL?
        let sysTrashURL: URL?
    }

    func trashRecording(_ recording: CallRecording) -> TrashedTrackURLs {
        let audioTrash = moveToTrash(audioURL(for: recording))
        let micTrash = moveToTrash(micTrackURL(for: recording.id))
        let sysTrash = moveToTrash(sysTrackURL(for: recording.id))
        return TrashedTrackURLs(audioTrashURL: audioTrash, micTrashURL: micTrash, sysTrashURL: sysTrash)
    }

    func restoreRecording(_ recording: CallRecording, from trashed: TrashedTrackURLs) {
        restoreFromTrash(trashed.audioTrashURL, to: audioURL(for: recording))
        restoreFromTrash(trashed.micTrashURL, to: micTrackURL(for: recording.id))
        restoreFromTrash(trashed.sysTrashURL, to: sysTrackURL(for: recording.id))
    }

    private func moveToTrash(_ url: URL) -> URL? {
        guard FileManager.default.fileExists(atPath: url.path) else { return nil }
        var resultingURL: NSURL?
        try? FileManager.default.trashItem(at: url, resultingItemURL: &resultingURL)
        return resultingURL as URL?
    }

    private func restoreFromTrash(_ trashURL: URL?, to destinationURL: URL) {
        guard let trashURL, FileManager.default.fileExists(atPath: trashURL.path) else { return }
        try? FileManager.default.moveItem(at: trashURL, to: destinationURL)
    }
}
