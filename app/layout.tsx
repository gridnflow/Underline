import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "Underline — 독서 기록 아카이브",
  description:
    "책에서 만난 문장을 모으고, 인스타그램 카드 문구로 만듭니다.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0D0D0D",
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
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-background text-foreground">
        <AuthProvider>
          <Nav />
          <main className="md:pl-64">
            <div className="mx-auto w-full max-w-md px-4 pt-6 pb-24 md:max-w-5xl md:px-12 md:pt-12 md:pb-16">
              {children}
            </div>
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
