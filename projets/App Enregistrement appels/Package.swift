// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "CallRecap",
    platforms: [
        .macOS(.v15)
    ],
    products: [
        .executable(name: "CallRecap", targets: ["CallRecap"])
    ],
    targets: [
        .executableTarget(
            name: "CallRecap",
            path: "Sources/CallRecap",
            linkerSettings: [
                .linkedFramework("ScreenCaptureKit"),
                .linkedFramework("AVFoundation"),
                .linkedFramework("CoreMedia"),
                .linkedFramework("CoreAudio"),
                .linkedFramework("Contacts"),
                .linkedFramework("Speech"),
                .linkedFramework("AppKit")
            ]
        )
    ]
)
