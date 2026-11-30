import AppKit
import Contacts
import CoreAudio
import CoreGraphics
import Foundation

struct DetectedCall: Equatable, Sendable {
    let source: String      // "WhatsApp" ou "Phone"
    let bundleID: String
    let pid: pid_t
    let contactName: String?
    let phoneNumber: String?
}

@MainActor
final class CallMonitor: ObservableObject {
    @Published var isEnabled: Bool = false {
        didSet {
            if isEnabled {
                startMonitoring()
            } else {
                stopMonitoring()
            }
        }
    }
    @Published private(set) var activeCall: DetectedCall?

    var onCallStarted: ((DetectedCall) -> Void)?
    var onCallEnded: (() -> Void)?

    private var timer: Timer?

    private func startMonitoring() {
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 1.5, repeats: true) { [weak self] _ in
            Task { @MainActor [weak self] in
                self?.pollActiveCall()
            }
        }
        pollActiveCall()
    }

    private func stopMonitoring() {
        timer?.invalidate()
        timer = nil
        activeCall = nil
    }

    private func pollActiveCall() {
        let detected = Self.detectCurrentCallProcess()
        if let detected {
            if activeCall == nil {
                activeCall = detected
                onCallStarted?(detected)
            } else if activeCall?.contactName == nil, let newName = detected.contactName {
                // Met à jour le nom si la fenêtre d'appel vient d'apparaître
                let newPhone = Self.resolvePhoneNumber(for: newName)
                activeCall = DetectedCall(
                    source: detected.source,
                    bundleID: detected.bundleID,
                    pid: detected.pid,
                    contactName: newName,
                    phoneNumber: newPhone
                )
            }
        } else if activeCall != nil {
            activeCall = nil
            onCallEnded?()
        }
    }

    private static func detectCurrentCallProcess() -> DetectedCall? {
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioHardwarePropertyProcessObjectList,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )

        var dataSize: UInt32 = 0
        let status = AudioObjectGetPropertyDataSize(
            AudioObjectID(kAudioObjectSystemObject),
            &address,
            0,
            nil,
            &dataSize
        )
        guard status == noErr, dataSize > 0 else { return nil }

        let count = Int(dataSize) / MemoryLayout<AudioObjectID>.size
        var processIDs = [AudioObjectID](repeating: 0, count: count)
        let fetchStatus = AudioObjectGetPropertyData(
            AudioObjectID(kAudioObjectSystemObject),
            &address,
            0,
            nil,
            &dataSize,
            &processIDs
        )
        guard fetchStatus == noErr else { return nil }

        for objID in processIDs {
            guard isRunningInput(processObject: objID) else { continue }
            guard let bundleID = bundleID(for: objID) else { continue }
            let lower = bundleID.lowercased()

            let source: String?
            if lower.contains("whatsapp") {
                source = "WhatsApp"
            } else if lower.contains("facetime") || lower.contains("phone") || lower.contains("telephonyutilities") || lower == "com.apple.avconferenced" {
                source = "Phone"
            } else {
                source = nil
            }

            if let source {
                let pid = pid(for: objID)
                let contact = pid > 0 ? windowContactName(for: pid, excluding: source) : nil
                let phone = contact.flatMap { resolvePhoneNumber(for: $0) }
                return DetectedCall(source: source, bundleID: bundleID, pid: pid, contactName: contact, phoneNumber: phone)
            }
        }
        return nil
    }

    private static func isRunningInput(processObject: AudioObjectID) -> Bool {
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioProcessPropertyIsRunningInput,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        var running: UInt32 = 0
        var size = UInt32(MemoryLayout<UInt32>.size)
        let status = AudioObjectGetPropertyData(processObject, &address, 0, nil, &size, &running)
        return status == noErr && running != 0
    }

    private static func bundleID(for processObject: AudioObjectID) -> String? {
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioProcessPropertyBundleID,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        var cfStr: Unmanaged<CFString>?
        var size = UInt32(MemoryLayout<Unmanaged<CFString>?>.size)
        let status = AudioObjectGetPropertyData(processObject, &address, 0, nil, &size, &cfStr)
        guard status == noErr, let str = cfStr?.takeRetainedValue() else { return nil }
        return str as String
    }

    private static func pid(for processObject: AudioObjectID) -> pid_t {
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioProcessPropertyPID,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain
        )
        var pid: pid_t = 0
        var size = UInt32(MemoryLayout<pid_t>.size)
        let status = AudioObjectGetPropertyData(processObject, &address, 0, nil, &size, &pid)
        return status == noErr ? pid : 0
    }

    private static func windowContactName(for pid: pid_t, excluding source: String) -> String? {
        guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
            return nil
        }
        let genericNames: Set<String> = [
            "whatsapp", "facetime", "phone", "téléphone", "appel whatsapp",
            "whatsapp call", "appel audio", "appel vidéo", "audio call", "video call", ""
        ]
        for info in list {
            guard let ownerPID = info[kCGWindowOwnerPID as String] as? pid_t, ownerPID == pid else { continue }
            if let name = info[kCGWindowName as String] as? String {
                var cleaned = name
                    .replacingOccurrences(of: "\u{200E}", with: "")
                    .replacingOccurrences(of: "\u{200F}", with: "")
                    .trimmingCharacters(in: .whitespacesAndNewlines)

                let suffixes = [
                    " - Appel vocal WhatsApp",
                    " - Appel vidéo WhatsApp",
                    " - WhatsApp Audio Call",
                    " - WhatsApp Video Call",
                    " - WhatsApp Call"
                ]
                for suffix in suffixes where cleaned.hasSuffix(suffix) {
                    cleaned = String(cleaned.dropLast(suffix.count)).trimmingCharacters(in: .whitespacesAndNewlines)
                }

                if !genericNames.contains(cleaned.lowercased()) && cleaned.lowercased() != source.lowercased() {
                    return cleaned
                }
            }
        }
        return nil
    }

    private static func resolvePhoneNumber(for contactName: String) -> String? {
        // 1. Si le titre de la fenêtre est déjà un numéro de téléphone
        let digitsOnly = contactName.filter { $0.isNumber || $0 == "+" }
        if digitsOnly.count >= 6 && contactName.rangeOfCharacter(from: .letters) == nil {
            return contactName
        }

        // 2. Sinon, recherche dans Contacts macOS si autorisé
        let status = CNContactStore.authorizationStatus(for: .contacts)
        let store = CNContactStore()
        if status == .notDetermined {
            store.requestAccess(for: .contacts) { _, _ in }
            return nil
        }
        guard status == .authorized else { return nil }

        let keys: [CNKeyDescriptor] = [
            CNContactGivenNameKey as CNKeyDescriptor,
            CNContactFamilyNameKey as CNKeyDescriptor,
            CNContactPhoneNumbersKey as CNKeyDescriptor
        ]
        let predicate = CNContact.predicateForContacts(matchingName: contactName)
        guard let contacts = try? store.unifiedContacts(matching: predicate, keysToFetch: keys),
              let first = contacts.first,
              let phone = first.phoneNumbers.first?.value.stringValue else {
            return nil
        }
        return phone
    }
}
