import AVFoundation
import Foundation

@MainActor
final class AudioPlayerManager: NSObject, ObservableObject, AVAudioPlayerDelegate {
    @Published var isPlaying = false
    @Published var currentTime: TimeInterval = 0
    @Published var duration: TimeInterval = 0
    @Published var playingRecordingID: UUID?

    private var player: AVAudioPlayer?
    private var timer: Timer?

    func togglePlay(url: URL, recordingID: UUID) {
        if playingRecordingID == recordingID, let player {
            if player.isPlaying {
                player.pause()
                isPlaying = false
                timer?.invalidate()
            } else {
                player.play()
                isPlaying = true
                startTimer()
            }
            return
        }

        stop()
        do {
            let newPlayer = try AVAudioPlayer(contentsOf: url)
            newPlayer.delegate = self
            newPlayer.prepareToPlay()
            newPlayer.play()
            self.player = newPlayer
            self.playingRecordingID = recordingID
            self.duration = newPlayer.duration
            self.currentTime = 0
            self.isPlaying = true
            startTimer()
        } catch {
            stop()
        }
    }

    func seek(to time: TimeInterval) {
        player?.currentTime = time
        currentTime = time
    }

    func stop() {
        timer?.invalidate()
        timer = nil
        player?.stop()
        player = nil
        isPlaying = false
        currentTime = 0
        duration = 0
        playingRecordingID = nil
    }

    private func startTimer() {
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { [weak self] _ in
            Task { @MainActor [weak self] in
                guard let self, let player = self.player else { return }
                self.currentTime = player.currentTime
            }
        }
    }

    nonisolated func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        Task { @MainActor [weak self] in
            self?.stop()
        }
    }
}
