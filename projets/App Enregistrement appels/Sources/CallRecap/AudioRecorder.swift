import AVFoundation
import CoreMedia
import Foundation
@preconcurrency import ScreenCaptureKit

enum RecorderError: LocalizedError {
    case noDisplayFound
    case permissionDenied(String)
    case exportFailed(String)

    var errorDescription: String? {
        switch self {
        case .noDisplayFound:
            return "Aucun écran détecté pour la capture audio."
        case .permissionDenied(let detail):
            return "Permission manquante : \(detail)"
        case .exportFailed(let detail):
            return "Échec du mixage audio : \(detail)"
        }
    }
}

private final class SampleBufferWriter: @unchecked Sendable {
    private let queue: DispatchQueue
    private var writer: AVAssetWriter?
    private var input: AVAssetWriterInput?
    private var started = false
    private(set) var hasWrittenSamples = false
    let outputURL: URL

    init(outputURL: URL, label: String) {
        self.outputURL = outputURL
        self.queue = DispatchQueue(label: "com.local.CallRecap.writer.\(label)")
        try? FileManager.default.removeItem(at: outputURL)
    }

    func append(_ sampleBuffer: CMSampleBuffer) {
        guard CMSampleBufferDataIsReady(sampleBuffer) else { return }
        writeSync(sampleBuffer)
    }

    private func writeSync(_ sampleBuffer: CMSampleBuffer) {
        if writer == nil {
            guard let formatDesc = CMSampleBufferGetFormatDescription(sampleBuffer),
                  let asbd = CMAudioFormatDescriptionGetStreamBasicDescription(formatDesc)?.pointee else {
                return
            }
            do {
                let assetWriter = try AVAssetWriter(outputURL: outputURL, fileType: .m4a)
                let settings: [String: Any] = [
                    AVFormatIDKey: kAudioFormatMPEG4AAC,
                    AVSampleRateKey: asbd.mSampleRate > 0 ? asbd.mSampleRate : 48000,
                    AVNumberOfChannelsKey: max(1, Int(asbd.mChannelsPerFrame)),
                    AVEncoderBitRateKey: 128_000
                ]
                let writerInput = AVAssetWriterInput(mediaType: .audio, outputSettings: settings)
                writerInput.expectsMediaDataInRealTime = true
                if assetWriter.canAdd(writerInput) {
                    assetWriter.add(writerInput)
                    assetWriter.startWriting()
                    let pts = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
                    assetWriter.startSession(atSourceTime: pts)
                    self.writer = assetWriter
                    self.input = writerInput
                    self.started = true
                }
            } catch {
                return
            }
        }

        guard started, let input, input.isReadyForMoreMediaData else { return }
        if input.append(sampleBuffer) {
            hasWrittenSamples = true
        }
    }

    func finish() async -> Bool {
        guard let writer = self.writer, let input = self.input else {
            return false
        }
        input.markAsFinished()
        let wrote = self.hasWrittenSamples
        await writer.finishWriting()
        return wrote && writer.status == .completed
    }
}

private final class StreamOutputHandler: NSObject, SCStreamOutput, @unchecked Sendable {
    let systemWriter: SampleBufferWriter
    let micWriter: SampleBufferWriter

    init(systemWriter: SampleBufferWriter, micWriter: SampleBufferWriter) {
        self.systemWriter = systemWriter
        self.micWriter = micWriter
    }

    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer, of type: SCStreamOutputType) {
        switch type {
        case .audio:
            systemWriter.append(sampleBuffer)
        case .microphone:
            micWriter.append(sampleBuffer)
        default:
            break
        }
    }
}

@MainActor
final class CallAudioRecorder: ObservableObject {
    @Published var isRecording = false
    @Published var elapsedTime: TimeInterval = 0
    @Published var lastError: String?

    private var stream: SCStream?
    private var outputHandler: StreamOutputHandler?
    private var systemWriter: SampleBufferWriter?
    private var micWriter: SampleBufferWriter?
    private var startDate: Date?
    private var timer: Timer?
    private var tempSystemURL: URL?
    private var tempMicURL: URL?
    private var finalOutputURL: URL?

    func startRecording(outputURL: URL, recordMicrophone: Bool = true) async throws {
        lastError = nil

        // Request mic permission if needed
        if recordMicrophone {
            let micStatus = AVCaptureDevice.authorizationStatus(for: .audio)
            if micStatus == .notDetermined {
                _ = await AVCaptureDevice.requestAccess(for: .audio)
            }
        }

        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: false)
        guard let display = content.displays.first else {
            throw RecorderError.noDisplayFound
        }

        let excludedApps = content.applications.filter { $0.bundleIdentifier == Bundle.main.bundleIdentifier }
        let filter = SCContentFilter(display: display, excludingApplications: excludedApps, exceptingWindows: [])

        let config = SCStreamConfiguration()
        // Minimal video footprint since we only need audio
        config.width = 2
        config.height = 2
        config.minimumFrameInterval = CMTime(value: 1, timescale: 1)
        config.showsCursor = false

        config.capturesAudio = true
        config.excludesCurrentProcessAudio = true
        config.sampleRate = 48000
        config.channelCount = 2

        if recordMicrophone && AVCaptureDevice.authorizationStatus(for: .audio) == .authorized {
            config.captureMicrophone = true
        }

        let tempDir = FileManager.default.temporaryDirectory
        let sysURL = tempDir.appendingPathComponent("sys_\(UUID().uuidString).m4a")
        let micURL = tempDir.appendingPathComponent("mic_\(UUID().uuidString).m4a")
        let sysWriter = SampleBufferWriter(outputURL: sysURL, label: "system")
        let mWriter = SampleBufferWriter(outputURL: micURL, label: "mic")
        let handler = StreamOutputHandler(systemWriter: sysWriter, micWriter: mWriter)

        let scStream = SCStream(filter: filter, configuration: config, delegate: nil)
        let audioQueue = DispatchQueue(label: "com.local.CallRecap.scAudio")
        let micQueue = DispatchQueue(label: "com.local.CallRecap.scMic")

        try scStream.addStreamOutput(handler, type: .audio, sampleHandlerQueue: audioQueue)
        if config.captureMicrophone {
            try scStream.addStreamOutput(handler, type: .microphone, sampleHandlerQueue: micQueue)
        }

        try await scStream.startCapture()

        self.stream = scStream
        self.outputHandler = handler
        self.systemWriter = sysWriter
        self.micWriter = mWriter
        self.tempSystemURL = sysURL
        self.tempMicURL = micURL
        self.finalOutputURL = outputURL
        self.startDate = Date()
        self.elapsedTime = 0
        self.isRecording = true

        timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
            Task { @MainActor [weak self] in
                guard let self, let start = self.startDate else { return }
                self.elapsedTime = Date().timeIntervalSince(start)
            }
        }
    }

    func stopRecording(micTrackDestination: URL? = nil, sysTrackDestination: URL? = nil) async throws -> TimeInterval {
        timer?.invalidate()
        timer = nil
        let duration = startDate.map { Date().timeIntervalSince($0) } ?? elapsedTime
        isRecording = false

        if let stream {
            try? await stream.stopCapture()
        }
        stream = nil

        let hasSys = await systemWriter?.finish() ?? false
        let hasMic = await micWriter?.finish() ?? false

        defer {
            if let tempSystemURL { try? FileManager.default.removeItem(at: tempSystemURL) }
            if let tempMicURL { try? FileManager.default.removeItem(at: tempMicURL) }
            outputHandler = nil
            systemWriter = nil
            micWriter = nil
        }

        if hasMic, let tempMicURL, let micTrackDestination {
            try? FileManager.default.removeItem(at: micTrackDestination)
            try? FileManager.default.copyItem(at: tempMicURL, to: micTrackDestination)
        }
        if hasSys, let tempSystemURL, let sysTrackDestination {
            try? FileManager.default.removeItem(at: sysTrackDestination)
            try? FileManager.default.copyItem(at: tempSystemURL, to: sysTrackDestination)
        }

        guard let finalOutputURL else {
            throw RecorderError.exportFailed("Chemin de sortie manquant.")
        }

        try await mergeAudioTracks(
            systemURL: hasSys ? tempSystemURL : nil,
            micURL: hasMic ? tempMicURL : nil,
            outputURL: finalOutputURL
        )

        return duration
    }

    private func mergeAudioTracks(systemURL: URL?, micURL: URL?, outputURL: URL) async throws {
        try? FileManager.default.removeItem(at: outputURL)

        let validURLs = [systemURL, micURL].compactMap { $0 }
        guard !validURLs.isEmpty else {
            throw RecorderError.exportFailed("Aucune piste audio capturée (vérifie les permissions Système / Micro).")
        }

        if validURLs.count == 1, let single = validURLs.first {
            try FileManager.default.copyItem(at: single, to: outputURL)
            return
        }

        let composition = AVMutableComposition()
        for url in validURLs {
            let asset = AVURLAsset(url: url)
            let tracks = try await asset.loadTracks(withMediaType: .audio)
            if let sourceTrack = tracks.first,
               let compTrack = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) {
                let duration = try await asset.load(.duration)
                try compTrack.insertTimeRange(CMTimeRange(start: .zero, duration: duration), of: sourceTrack, at: .zero)
            }
        }

        guard let exporter = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetAppleM4A) else {
            throw RecorderError.exportFailed("Impossible d'initialiser AVAssetExportSession.")
        }
        try await exporter.export(to: outputURL, as: .m4a)
    }
}
