// assets/icon.svg 하나로 앱 전체 아이콘(PWA·파비콘·맥 앱)을 생성한다.
// 실행: node scripts/gen-icons.js
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const root = path.join(__dirname, "..");
const svg = fs.readFileSync(path.join(root, "assets", "icon.svg"));

const targets = [
  { out: "app/icon.png", size: 512 }, // Next.js 파비콘
  { out: "app/apple-icon.png", size: 180 }, // iOS 홈 화면
  { out: "public/icon-192.png", size: 192 }, // PWA
  { out: "public/icon-512.png", size: 512 }, // PWA
  { out: "assets/icon.png", size: 1024 }, // electron-builder (mac .icns 원본)
];

(async () => {
  for (const { out, size } of targets) {
    const dest = path.join(root, out);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await sharp(svg, { density: 300 }).resize(size, size).png().toFile(dest);
    console.log(`${out} (${size}x${size})`);
  }

  // PWA maskable: 안전 영역 확보를 위해 80%로 축소 후 배경색 패딩
  const inner = await sharp(svg, { density: 300 }).resize(410, 410).png().toBuffer();
  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: "#18181b",
    },
  })
    .composite([{ input: inner, gravity: "center" }])
    .png()
    .toFile(path.join(root, "public", "icon-maskable-512.png"));
  console.log("public/icon-maskable-512.png (512x512)");
})();
