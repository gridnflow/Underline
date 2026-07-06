import type { Metadata, Viewport } from "next";
import { Gaegu, Jua } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import Nav from "@/components/Nav";

// 귀여운 한글 폰트 — 제목: 주아체, 문장(필사): 개구체 손글씨
const jua = Jua({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-jua",
});

const gaegu = Gaegu({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-gaegu",
});

export const metadata: Metadata = {
  title: "Underline — 독서 기록 아카이브",
  description:
    "책에서 만난 문장을 모으고, 인스타그램 카드 문구로 만듭니다.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#161210",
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
    <html
      lang="ko"
      className={`${jua.variable} ${gaegu.variable} h-full antialiased`}
    >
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
