import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alfred",
  description: "Assistant de vie personnelle unifié, adapté TDAH & TAG",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Alfred",
  },
  icons: {
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#121316",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#f6f3eb] text-slate-800 antialiased selection:bg-[#f7b5d5]/40 selection:text-slate-900"
      >
        {children}
      </body>
    </html>
  );
}
