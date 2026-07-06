import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Underline — 독서 기록 아카이브",
    short_name: "Underline",
    description: "책에서 만난 문장을 모으고, 인스타그램 카드 문구로 만듭니다.",
    start_url: "/",
    display: "standalone",
    background_color: "#141416",
    theme_color: "#18181b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
