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
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-60 flex-col border-r border-zinc-200 bg-white px-4 py-6 md:flex dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5 px-2">
          <Image src="/icon-192.png" alt="" width={32} height={32} className="rounded-lg" />
          <span className="text-lg font-bold tracking-tight">Underline</span>
        </div>
        <nav className="mt-8 flex flex-col gap-1">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                  active
                    ? "bg-zinc-100 font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                }`}
              >
                <span className="text-base leading-none">{tab.icon}</span>
                {tab.label}
              </Link>
            );
          })}
        </nav>
        <p className="mt-auto px-3 text-xs text-zinc-300 dark:text-zinc-600">
          독서 기록 아카이브
        </p>
      </aside>

      {/* 모바일: 하단 탭바 */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-200 bg-white/90 backdrop-blur md:hidden dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="mx-auto flex max-w-md">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs ${
                  active
                    ? "font-semibold text-zinc-900 dark:text-white"
                    : "text-zinc-400"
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
