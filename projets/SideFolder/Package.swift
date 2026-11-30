// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "SideFolder",
    platforms: [
        .macOS(.v14)
    ],
    products: [
        .executable(name: "SideFolder", targets: ["SideFolder"])
    ],
    targets: [
        .executableTarget(
            name: "SideFolder",
            path: "Sources/SideFolder",
            linkerSettings: [
                .linkedFramework("AppKit"),
                .linkedFramework("CoreServices"),
                .linkedFramework("UniformTypeIdentifiers")
            ]
        )
    ]
)
