import AppKit
import SwiftUI
import WebKit

@main
struct AlfredMacApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup("Alfred") {
            AlfredWebViewContainer()
                .frame(minWidth: 1080, minHeight: 720)
        }
        .windowStyle(.titleBar)
        .windowToolbarStyle(.unifiedCompact)
        .commands {
            CommandGroup(after: .toolbar) {
                Button("Actualiser") {
                    NotificationCenter.default.post(name: .alfredReload, object: nil)
                }
                .keyboardShortcut("r", modifiers: .command)
            }
        }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }
}

extension Notification.Name {
    static let alfredReload = Notification.Name("alfredReload")
}

struct AlfredWebViewContainer: View {
    private let targetURL: URL = {
        if let custom = Bundle.main.object(forInfoDictionaryKey: "AlfredURL") as? String,
           let url = URL(string: custom), !custom.isEmpty {
            return url
        }
        return URL(string: "http://localhost:3000")!
    }()

    var body: some View {
        AlfredWebView(url: targetURL)
            .ignoresSafeArea(.container, edges: .bottom)
    }
}

struct AlfredWebView: NSViewRepresentable {
    let url: URL

    func makeCoordinator() -> Coordinator {
        Coordinator(baseURL: url)
    }

    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.preferences.javaScriptCanOpenWindowsAutomatically = true

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.setValue(false, forKey: "drawsBackground")

        context.coordinator.webView = webView
        context.coordinator.observeReload()
        webView.load(URLRequest(url: url))
        return webView
    }

    func updateNSView(_ nsView: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        let baseURL: URL
        weak var webView: WKWebView?

        init(baseURL: URL) {
            self.baseURL = baseURL
        }

        func observeReload() {
            NotificationCenter.default.addObserver(
                self,
                selector: #selector(handleReload),
                name: .alfredReload,
                object: nil
            )
        }

        @objc private func handleReload() {
            webView?.reload()
        }

        // Open target="_blank" or external Google Drive links outside the app window
        func webView(
            _ webView: WKWebView,
            createWebViewWith configuration: WKWebViewConfiguration,
            for navigationAction: WKNavigationAction,
            windowFeatures: WKWindowFeatures
        ) -> WKWebView? {
            if let url = navigationAction.request.url {
                if url.host == baseURL.host && url.port == baseURL.port {
                    webView.load(URLRequest(url: url))
                } else {
                    NSWorkspace.shared.open(url)
                }
            }
            return nil
        }

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
        ) {
            if let url = navigationAction.request.url,
               let host = url.host,
               host.contains("drive.google.com") || host.contains("docs.google.com") {
                NSWorkspace.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let html = """
            <!doctype html><html lang="fr"><head><meta charset="utf-8">
            <style>
              body { font-family: -apple-system, sans-serif; background: #f6f3eb; color: #121316; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
              .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 24px; padding: 32px; max-width: 420px; text-align: center; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
              h2 { margin: 0 0 8px; font-size: 20px; }
              p { color: #64748b; font-size: 13px; line-height: 1.5; margin: 0 0 20px; }
              button { background: #121316; color: #fff; border: none; border-radius: 999px; padding: 10px 20px; font-weight: 700; font-size: 13px; cursor: pointer; }
            </style></head>
            <body><div class="card">
              <h2>Alfred n'est pas encore démarré</h2>
              <p>Lance le serveur local (<code>lancer.command</code> ou <code>npm run dev</code>) puis clique sur Réessayer.</p>
              <button onclick="window.location.href='\(baseURL.absoluteString)'">Réessayer</button>
            </div></body></html>
            """
            webView.loadHTMLString(html, baseURL: nil)
        }
    }
}
