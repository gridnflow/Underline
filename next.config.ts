import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Electron 맥 앱에 서버를 내장하기 위해 standalone 빌드 사용
  output: "standalone",
};

export default nextConfig;
