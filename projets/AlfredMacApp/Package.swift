// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "AlfredMacApp",
    platforms: [
        .macOS(.v14)
    ],
    products: [
        .executable(name: "AlfredMacApp", targets: ["AlfredMacApp"])
    ],
    targets: [
        .executableTarget(
            name: "AlfredMacApp",
            path: "Sources/AlfredMacApp",
            linkerSettings: [
                .linkedFramework("AppKit"),
                .linkedFramework("WebKit")
            ]
        )
    ]
)
