// 디버그용: 주어진 URL을 오프스크린 창에 로드해 PNG로 캡처한다.
// 사용: npx electron scripts/snap.js <url> <출력.png> [width] [height]
const { app, BrowserWindow } = require("electron");
const fs = require("fs");

const [, , url, out, w, h] = process.argv;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: Number(w) || 1100,
    height: Number(h) || 800,
    show: false,
  });
  win.webContents.on("did-fail-load", (_e, code, desc, failedUrl) => {
    console.log(`did-fail-load: ${code} ${desc} url=${failedUrl}`);
  });
  win.webContents.on("console-message", (_e, level, msg) => {
    console.log(`console[${level}]: ${msg}`);
  });
  win.webContents.on("render-process-gone", (_e, d) => {
    console.log("renderer gone:", JSON.stringify(d));
  });
  await win.loadURL(url).catch((err) => console.log("loadURL:", String(err)));
  await new Promise((r) => setTimeout(r, 3000));
  console.log("currentURL:", win.webContents.getURL());
  console.log("title:", win.webContents.getTitle());
  const text = await win.webContents
    .executeJavaScript("document.body ? document.body.innerText.slice(0,300) : '(no body)'")
    .catch((e) => `execJS failed: ${e}`);
  console.log("bodyText:", JSON.stringify(text));
  const image = await win.webContents.capturePage();
  fs.writeFileSync(out, image.toPNG());
  app.quit();
});
