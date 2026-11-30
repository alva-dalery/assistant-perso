import AVFoundation
import CoreMedia
import Foundation
@preconcurrency import Speech

enum AIProvider: String, CaseIterable, Identifiable, Codable {
    case gemini = "Gemini (Recommandé)"
    case deepseek = "DeepSeek (Transcription Mac)"
    case openai = "OpenAI (Whisper + GPT)"

    var id: String { rawValue }
}

struct RecapResult: Codable, Sendable {
    let title: String
    let transcript: String
    let summary: String
}

enum AIRecapError: LocalizedError {
    case missingAPIKey(String)
    case fileTooLarge
    case apiError(String)
    case invalidResponse

    var errorDescription: String? {
        switch self {
        case .missingAPIKey(let provider):
            return "Clé API \(provider) manquante. Ajoute-la dans les Réglages."
        case .fileTooLarge:
            return "Le fichier audio est trop volumineux."
        case .apiError(let msg):
            return "Erreur API : \(msg)"
        case .invalidResponse:
            return "Réponse invalide reçue de l'IA."
        }
    }
}

actor AIRecapService {
    static let shared = AIRecapService()

    private let recapPrompt = """
    Tu es un assistant spécialisé dans la prise de notes et la synthèse d'appels.
    Analyse cet enregistrement audio d'appel (en français ou dans la langue parlée).
    Retourne STRICTEMENT un objet JSON valide avec les 3 clés suivantes :
    - "title": Un titre court et clair résumant le sujet de l'appel (max 60 caractères).
    - "transcript": La transcription complète et fidèle de la conversation, en distinguant les interlocuteurs (ex: Interlocuteur 1, Interlocuteur 2).
    - "summary": Un récapitulatif structuré en Markdown contenant :
      ### Contexte
      (1-2 phrases)
      ### Points clés
      - ...
      ### Décisions & Accords
      - ...
      ### Actions à suivre
      - [ ] ...
    """

    func generateRecap(
        audioURL: URL,
        micURL: URL? = nil,
        sysURL: URL? = nil,
        contactName: String? = nil,
        provider: AIProvider,
        apiKey: String
    ) async throws -> RecapResult {
        let trimmedKey = apiKey.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedKey.isEmpty else {
            throw AIRecapError.missingAPIKey(provider.rawValue)
        }

        switch provider {
        case .gemini:
            return try await generateWithGemini(audioURL: audioURL, apiKey: trimmedKey)
        case .deepseek:
            let transcript = try await transcribeCallWithAppleSpeech(
                fallbackAudioURL: audioURL,
                micURL: micURL,
                sysURL: sysURL,
                otherSpeakerName: contactName ?? "Interlocuteur"
            )
            return try await summarizeTranscriptOpenAICompatible(
                transcript: transcript,
                endpoint: "https://api.deepseek.com/chat/completions",
                model: "deepseek-chat",
                apiKey: trimmedKey
            )
        case .openai:
            let transcript = try await transcribeWithWhisper(audioURL: audioURL, apiKey: trimmedKey)
            return try await summarizeTranscriptOpenAICompatible(
                transcript: transcript,
                endpoint: "https://api.openai.com/v1/chat/completions",
                model: "gpt-4o-mini",
                apiKey: trimmedKey
            )
        }
    }

    // MARK: - Gemini (Files API + generateContent)

    private func generateWithGemini(audioURL: URL, apiKey: String) async throws -> RecapResult {
        let fileURI = try await uploadToGeminiFiles(audioURL: audioURL, apiKey: apiKey)

        let url = URL(string: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=\(apiKey)")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 300

        let body: [String: Any] = [
            "contents": [
                [
                    "parts": [
                        [
                            "file_data": [
                                "mime_type": "audio/mp4",
                                "file_uri": fileURI
                            ]
                        ],
                        [
                            "text": recapPrompt
                        ]
                    ]
                ]
            ],
            "generationConfig": [
                "responseMimeType": "application/json"
            ]
        ]

        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await URLSession.shared.data(for: request)
        try validateHTTP(response: response, data: data)

        guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let candidates = json["candidates"] as? [[String: Any]],
              let content = candidates.first?["content"] as? [String: Any],
              let parts = content["parts"] as? [[String: Any]],
              let text = parts.first?["text"] as? String,
              let resultData = text.data(using: .utf8) else {
            throw AIRecapError.invalidResponse
        }

        return try JSONDecoder().decode(RecapResult.self, from: resultData)
    }

    private func uploadToGeminiFiles(audioURL: URL, apiKey: String) async throws -> String {
        let audioData = try Data(contentsOf: audioURL)
        let startURL = URL(string: "https://generativelanguage.googleapis.com/upload/v1beta/files?key=\(apiKey)")!

        var initReq = URLRequest(url: startURL)
        initReq.httpMethod = "POST"
        initReq.setValue("resumable", forHTTPHeaderField: "X-Goog-Upload-Protocol")
        initReq.setValue("start", forHTTPHeaderField: "X-Goog-Upload-Command")
        initReq.setValue("\(audioData.count)", forHTTPHeaderField: "X-Goog-Upload-Header-Content-Length")
        initReq.setValue("audio/mp4", forHTTPHeaderField: "X-Goog-Upload-Header-Content-Type")
        initReq.setValue("application/json", forHTTPHeaderField: "Content-Type")
        initReq.httpBody = try JSONSerialization.data(withJSONObject: [
            "file": ["display_name": audioURL.lastPathComponent]
        ])

        let (initData, initResp) = try await URLSession.shared.data(for: initReq)
        try validateHTTP(response: initResp, data: initData)

        guard let httpResp = initResp as? HTTPURLResponse,
              let uploadURLString = httpResp.value(forHTTPHeaderField: "X-Goog-Upload-URL"),
              let uploadURL = URL(string: uploadURLString) else {
            throw AIRecapError.invalidResponse
        }

        var uploadReq = URLRequest(url: uploadURL)
        uploadReq.httpMethod = "POST"
        uploadReq.setValue("\(audioData.count)", forHTTPHeaderField: "Content-Length")
        uploadReq.setValue("0", forHTTPHeaderField: "X-Goog-Upload-Offset")
        uploadReq.setValue("upload, finalize", forHTTPHeaderField: "X-Goog-Upload-Command")
        uploadReq.httpBody = audioData
        uploadReq.timeoutInterval = 300

        let (upData, upResp) = try await URLSession.shared.data(for: uploadReq)
        try validateHTTP(response: upResp, data: upData)

        guard let json = try JSONSerialization.jsonObject(with: upData) as? [String: Any],
              let file = json["file"] as? [String: Any],
              let uri = file["uri"] as? String else {
            throw AIRecapError.invalidResponse
        }
        return uri
    }

    // MARK: - Apple Speech (Local Transcription) + OpenAI-Compatible Summary (DeepSeek / OpenAI)

    private struct TimedUtterance {
        let speaker: String
        let startTime: TimeInterval
        let text: String
    }

    private func transcribeCallWithAppleSpeech(
        fallbackAudioURL: URL,
        micURL: URL?,
        sysURL: URL?,
        otherSpeakerName: String
    ) async throws -> String {
        let authStatus = await withCheckedContinuation { continuation in
            SFSpeechRecognizer.requestAuthorization { status in
                continuation.resume(returning: status)
            }
        }
        guard authStatus == .authorized else {
            throw AIRecapError.apiError("Permission Reconnaissance vocale refusée dans Réglages Système.")
        }

        let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "fr-FR")) ?? SFSpeechRecognizer()
        guard let recognizer, recognizer.isAvailable else {
            throw AIRecapError.apiError("La reconnaissance vocale macOS n'est pas disponible actuellement.")
        }

        let hasMic = micURL.map { FileManager.default.fileExists(atPath: $0.path) } ?? false
        let hasSys = sysURL.map { FileManager.default.fileExists(atPath: $0.path) } ?? false

        if hasMic || hasSys {
            var allUtterances: [TimedUtterance] = []
            if hasMic, let micURL {
                let micUtt = (try? await transcribeTrackUtterances(
                    audioURL: micURL,
                    otherTrackURL: hasSys ? sysURL : nil,
                    isMicTrack: true,
                    speaker: "Moi",
                    recognizer: recognizer
                )) ?? []
                allUtterances.append(contentsOf: micUtt)
            }
            if hasSys, let sysURL {
                let sysUtt = (try? await transcribeTrackUtterances(
                    audioURL: sysURL,
                    otherTrackURL: hasMic ? micURL : nil,
                    isMicTrack: false,
                    speaker: otherSpeakerName,
                    recognizer: recognizer
                )) ?? []
                allUtterances.append(contentsOf: sysUtt)
            }

            allUtterances.sort { $0.startTime < $1.startTime }
            let formatted = formatDialogue(allUtterances)
            if !formatted.isEmpty {
                return formatted
            }
        }

        // Fallback sur le fichier mixé (ex. fichiers importés ou anciens enregistrements)
        let utterances = try await transcribeTrackUtterances(
            audioURL: fallbackAudioURL,
            otherTrackURL: nil,
            isMicTrack: false,
            speaker: "Audio",
            recognizer: recognizer
        )
        let text = utterances.map(\.text).joined(separator: " ").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else {
            throw AIRecapError.apiError("Aucune parole détectée dans l'enregistrement.")
        }
        return text
    }

    private func formatDialogue(_ utterances: [TimedUtterance]) -> String {
        var merged: [TimedUtterance] = []
        for utt in utterances {
            if let last = merged.last, last.speaker == utt.speaker {
                merged[merged.count - 1] = TimedUtterance(
                    speaker: last.speaker,
                    startTime: last.startTime,
                    text: "\(last.text) \(utt.text)"
                )
            } else {
                merged.append(utt)
            }
        }
        return merged.map { utt in
            let s = Int(utt.startTime)
            let ts = String(format: "%02d:%02d", s / 60, s % 60)
            return "\(utt.speaker) (\(ts)) : \(utt.text)"
        }.joined(separator: "\n\n")
    }

    private func transcribeTrackUtterances(
        audioURL: URL,
        otherTrackURL: URL?,
        isMicTrack: Bool,
        speaker: String,
        recognizer: SFSpeechRecognizer
    ) async throws -> [TimedUtterance] {
        // Détecte les vrais intervalles de parole par énergie audio (VAD)
        // en filtrant l'écho du haut-parleur sur le micro grâce à l'autre piste.
        let speechRanges = (try? detectSpeechSegments(in: audioURL, otherTrackURL: otherTrackURL, isMicTrack: isMicTrack)) ?? []

        if !speechRanges.isEmpty {
            let asset = AVURLAsset(url: audioURL)
            var utterances: [TimedUtterance] = []

            for range in speechRanges {
                let segDuration = range.end - range.start
                // Découpe si un tour de parole dépasse 45s
                var offset = range.start
                while offset < range.end {
                    let subEnd = min(offset + 45, range.end)
                    let tempURL = FileManager.default.temporaryDirectory
                        .appendingPathComponent("vad_seg_\(UUID().uuidString).m4a")
                    defer { try? FileManager.default.removeItem(at: tempURL) }

                    if let exporter = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) {
                        exporter.timeRange = CMTimeRange(
                            start: CMTime(seconds: offset, preferredTimescale: 600),
                            duration: CMTime(seconds: max(0.3, subEnd - offset), preferredTimescale: 600)
                        )
                        try? await exporter.export(to: tempURL, as: .m4a)
                        if let text = try? await recognizeRawText(url: tempURL, recognizer: recognizer),
                           !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                            utterances.append(TimedUtterance(
                                speaker: speaker,
                                startTime: offset,
                                text: text.trimmingCharacters(in: .whitespacesAndNewlines)
                            ))
                        }
                    }
                    offset += 45
                    if segDuration <= 45 { break }
                }
            }
            return utterances
        }

        // Fallback si aucun segment VAD détecté
        let text = try await recognizeRawText(url: audioURL, recognizer: recognizer)
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return [] }
        return [TimedUtterance(speaker: speaker, startTime: 0, text: trimmed)]
    }

    private struct SpeechTimeRange {
        let start: TimeInterval
        let end: TimeInterval
    }

    private func detectSpeechSegments(in audioURL: URL, otherTrackURL: URL?, isMicTrack: Bool) throws -> [SpeechTimeRange] {
        let rmsWindows = try readRMSWindows(url: audioURL)
        guard !rmsWindows.isEmpty else { return [] }

        let otherRMS: [Float] = (otherTrackURL.flatMap { try? readRMSWindows(url: $0).map(\.rms) }) ?? []
        var activeWindows: [(start: Double, end: Double)] = []

        for (idx, w) in rmsWindows.enumerated() {
            let other = idx < otherRMS.count ? otherRMS[idx] : 0
            let isActive: Bool
            if isMicTrack {
                // Ignore l'écho du haut-parleur capté par le micro quand l'interlocuteur parle fort
                let threshold: Float = 0.018
                isActive = w.rms > threshold && (other < 0.015 || w.rms > other * 0.75)
            } else {
                isActive = w.rms > 0.006
            }
            if isActive {
                activeWindows.append((w.start, w.end))
            }
        }

        guard !activeWindows.isEmpty else { return [] }

        // Fusionne les fenêtres séparées par moins de 0.9s de silence
        let totalDuration = rmsWindows.last?.end ?? 0
        var merged: [SpeechTimeRange] = []
        var curStart = activeWindows[0].start
        var curEnd = activeWindows[0].end

        for w in activeWindows.dropFirst() {
            if w.start - curEnd <= 0.9 {
                curEnd = w.end
            } else {
                if curEnd - curStart >= 0.15 {
                    merged.append(SpeechTimeRange(
                        start: max(0, curStart - 0.3),
                        end: min(totalDuration, curEnd + 0.45)
                    ))
                }
                curStart = w.start
                curEnd = w.end
            }
        }
        if curEnd - curStart >= 0.15 {
            merged.append(SpeechTimeRange(
                start: max(0, curStart - 0.3),
                end: min(totalDuration, curEnd + 0.45)
            ))
        }
        return merged
    }

    private func readRMSWindows(url: URL) throws -> [(start: Double, end: Double, rms: Float)] {
        let file = try AVAudioFile(forReading: url)
        let format = file.processingFormat
        let sampleRate = format.sampleRate
        guard sampleRate > 0, file.length > 0 else { return [] }

        let windowFrames = AVAudioFrameCount(sampleRate * 0.05) // fenêtres de 50 ms
        guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: windowFrames) else { return [] }

        var result: [(start: Double, end: Double, rms: Float)] = []
        var frameOffset: AVAudioFramePosition = 0

        while frameOffset < file.length {
            buffer.frameLength = 0
            try file.read(into: buffer, frameCount: windowFrames)
            let count = Int(buffer.frameLength)
            if count == 0 { break }

            var maxRMS: Float = 0
            if let channelData = buffer.floatChannelData {
                let channels = Int(format.channelCount)
                for ch in 0..<channels {
                    let samples = channelData[ch]
                    var sumSq: Float = 0
                    for i in 0..<count {
                        let s = samples[i]
                        sumSq += s * s
                    }
                    let rms = sqrtf(sumSq / Float(count))
                    if rms > maxRMS { maxRMS = rms }
                }
            }

            let tStart = Double(frameOffset) / sampleRate
            let tEnd = Double(frameOffset + AVAudioFramePosition(count)) / sampleRate
            result.append((tStart, tEnd, maxRMS))
            frameOffset += AVAudioFramePosition(count)
        }
        return result
    }

    private func recognizeRawText(url: URL, recognizer: SFSpeechRecognizer) async throws -> String {
        let request = SFSpeechURLRecognitionRequest(url: url)
        request.shouldReportPartialResults = true
        request.taskHint = .dictation
        request.addsPunctuation = true
        request.requiresOnDeviceRecognition = false

        return try await withCheckedThrowingContinuation { continuation in
            var didResume = false
            var bestText = ""
            recognizer.recognitionTask(with: request) { result, error in
                guard !didResume else { return }
                if let result {
                    let current = result.bestTranscription.formattedString
                    if current.count >= bestText.count {
                        bestText = current
                    }
                    if result.isFinal {
                        didResume = true
                        continuation.resume(returning: bestText.isEmpty ? current : bestText)
                        return
                    }
                }
                if let error {
                    didResume = true
                    if !bestText.isEmpty {
                        continuation.resume(returning: bestText)
                    } else {
                        continuation.resume(throwing: AIRecapError.apiError("Transcription Mac : \(error.localizedDescription)"))
                    }
                }
            }
        }
    }

    private func summarizeTranscriptOpenAICompatible(
        transcript: String,
        endpoint: String,
        model: String,
        apiKey: String
    ) async throws -> RecapResult {
        let url = URL(string: endpoint)!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")

        let body: [String: Any] = [
            "model": model,
            "response_format": ["type": "json_object"],
            "messages": [
                [
                    "role": "system",
                    "content": """
                    Tu es un assistant de prise de notes d'appels.
                    À partir de la transcription fournie, retourne STRICTEMENT un JSON valide avec ces 2 clés :
                    - "title": titre court (max 60 caractères)
                    - "summary": récapitulatif structuré en Markdown (### Contexte, ### Points clés, ### Décisions & Accords, ### Actions à suivre)
                    """
                ],
                [
                    "role": "user",
                    "content": transcript
                ]
            ]
        ]
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response) = try await URLSession.shared.data(for: request)
        try validateHTTP(response: response, data: data)

        struct ChatResponse: Codable {
            struct Choice: Codable {
                struct Message: Codable { let content: String }
                let message: Message
            }
            let choices: [Choice]
        }
        struct SummaryPayload: Codable {
            let title: String
            let summary: String
        }

        let chatResp = try JSONDecoder().decode(ChatResponse.self, from: data)
        guard let contentData = chatResp.choices.first?.message.content.data(using: .utf8) else {
            throw AIRecapError.invalidResponse
        }
        let payload = try JSONDecoder().decode(SummaryPayload.self, from: contentData)
        return RecapResult(title: payload.title, transcript: transcript, summary: payload.summary)
    }

    private func transcribeWithWhisper(audioURL: URL, apiKey: String) async throws -> String {
        let audioData = try Data(contentsOf: audioURL)
        let boundary = UUID().uuidString
        let url = URL(string: "https://api.openai.com/v1/audio/transcriptions")!

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 300

        var body = Data()
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"model\"\r\n\r\nwhisper-1\r\n".data(using: .utf8)!)
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"file\"; filename=\"\(audioURL.lastPathComponent)\"\r\n".data(using: .utf8)!)
        body.append("Content-Type: audio/mp4\r\n\r\n".data(using: .utf8)!)
        body.append(audioData)
        body.append("\r\n--\(boundary)--\r\n".data(using: .utf8)!)
        request.httpBody = body

        let (data, response) = try await URLSession.shared.data(for: request)
        try validateHTTP(response: response, data: data)

        struct WhisperResponse: Codable { let text: String }
        return try JSONDecoder().decode(WhisperResponse.self, from: data).text
    }

    private func validateHTTP(response: URLResponse, data: Data) throws {
        guard let http = response as? HTTPURLResponse else {
            throw AIRecapError.invalidResponse
        }
        guard (200...299).contains(http.statusCode) else {
            let msg = String(data: data, encoding: .utf8) ?? "HTTP \(http.statusCode)"
            throw AIRecapError.apiError(msg)
        }
    }
}
