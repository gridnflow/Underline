// 디버그용: 샘플 데이터를 심고 수집/서재/스튜디오 세 페이지를 캡처한다.
// 사용: npx electron scripts/preview.js <baseUrl> <출력디렉토리>
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const [, , base, outDir] = process.argv;

const SAMPLE_QUOTES = [
  {
    id: "1",
    text: "우리는 반복적으로 행하는 것의 결과물이다. 그러므로 탁월함은 행동이 아니라 습관이다.",
    bookTitle: "니코마코스 윤리학",
    author: "아리스토텔레스",
    page: "43",
    createdAt: Date.now() - 86400000,
  },
  {
    id: "2",
    text: "삶이 있는 한 희망은 있다.",
    bookTitle: "돈키호테",
    author: "세르반테스",
    page: "112",
    createdAt: Date.now() - 172800000,
  },
  {
    id: "3",
    text: "완벽함이란 더 이상 보탤 것이 없을 때가 아니라, 더 이상 뺄 것이 없을 때 완성된다.",
    bookTitle: "인간의 대지",
    author: "생텍쥐페리",
    page: "88",
    createdAt: Date.now() - 259200000,
  },
];

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1280, height: 850, show: false });

  await win.loadURL(base);
  await win.webContents.executeJavaScript(
    `localStorage.setItem("ul_quotes", ${JSON.stringify(JSON.stringify(SAMPLE_QUOTES))}); true;`,
  );

  for (const [name, route] of [
    ["capture", "/"],
    ["library", "/library"],
    ["studio", "/studio"],
  ]) {
    await win.loadURL(base + route);
    await new Promise((r) => setTimeout(r, 2500));
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, `${name}.png`), img.toPNG());
    console.log(`captured ${name}`);
  }
  app.quit();
});
