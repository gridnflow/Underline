"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "수집", icon: "✏️" },
  { href: "/library", label: "서재", icon: "📚" },
  { href: "/studio", label: "스튜디오", icon: "✨" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <>
      {/* 데스크톱: 왼쪽 사이드바 */}
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-64 flex-col border-r border-line bg-surface px-5 py-8 md:flex">
        <Link href="/" className="flex items-center gap-3 px-2">
          <Image
            src="/icon-192.png"
            alt=""
            width={40}
            height={40}
            className="rounded-xl shadow-sm"
          />
          <div>
            <p className="font-cute text-xl leading-tight tracking-tight">
              Underline
            </p>
            <p className="text-[11px] tracking-wide text-faint">
              독서 기록 아카이브
            </p>
          </div>
        </Link>

        <nav className="mt-10 flex flex-col gap-1.5">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`group relative flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] transition-colors ${
                  active
                    ? "bg-accent/10 font-semibold text-foreground"
                    : "text-muted hover:bg-foreground/5 hover:text-foreground"
                }`}
              >
                {active && (
                  <span className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-full bg-accent" />
                )}
                <span className="text-base leading-none">{tab.icon}</span>
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto px-2">
          <div className="h-px w-10 bg-accent/60" />
          <p className="quote-serif mt-3 text-[15px] leading-relaxed text-muted italic">
            &ldquo;밑줄 친 문장이
            <br />
            당신의 서재가 됩니다.&rdquo;
          </p>
        </div>
      </aside>

      {/* 모바일: 하단 탭바 */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/90 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs ${
                  active ? "font-semibold text-foreground" : "text-faint"
                }`}
              >
                <span className="text-lg leading-none">{tab.icon}</span>
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
