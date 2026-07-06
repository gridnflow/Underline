// 디버그용: 로그인 버튼을 눌러 팝업이 정상적으로 열리고 유지되는지 확인한다.
// 사용: npx electron scripts/login-probe.js <url>
const { app, BrowserWindow } = require("electron");

const [, , url] = process.argv;

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 900, height: 700, show: false });
  const ua = win.webContents
    .getUserAgent()
    .replace(/\sElectron\/[\d.]+/, "")
    .replace(new RegExp(`\\s${app.getName()}\\/[\\d.]+`), "");
  win.webContents.session.setUserAgent(ua);
  win.webContents.setUserAgent(ua);

  let popup = null;
  win.webContents.setWindowOpenHandler(() => ({ action: "allow" }));
  win.webContents.on("did-create-window", (child) => {
    popup = child;
    console.log("popup opened");
    child.on("closed", () => console.log("popup closed"));
  });

  await win.loadURL(url);
  await new Promise((r) => setTimeout(r, 2500));

  await win.webContents.executeJavaScript(`
    [...document.querySelectorAll("button")]
      .find((b) => b.textContent.includes("구글로 시작하기"))?.click();
  `);

  await new Promise((r) => setTimeout(r, 6000));
  if (popup && !popup.isDestroyed()) {
    console.log("popup URL:", popup.webContents.getURL().slice(0, 120));
  } else {
    console.log("popup state: closed or never opened");
  }
  const errText = await win.webContents
    .executeJavaScript(
      `document.body.innerText.match(/로그인 실패[^\\n]*/)?.[0] ?? "(no error shown)"`,
    )
    .catch(() => "(exec failed)");
  console.log("page error:", errText);
  app.quit();
});
