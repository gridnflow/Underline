const { app, BrowserWindow, shell, utilityProcess } = require("electron");
const fs = require("fs");
const http = require("http");
const path = require("path");

const DEV_URL = "http://localhost:3000";
const PROD_PORT = 41733;
const PROD_URL = `http://127.0.0.1:${PROD_PORT}`;

let serverProcess = null;
let mainWindow = null;

// 두 번째 실행은 새 인스턴스를 띄우지 않고 기존 창을 앞으로 가져온다
// (포트 경합으로 죽은 서버를 바라보는 창이 생기는 것을 방지)
if (!app.requestSingleInstanceLock()) {
  app.quit();
}
app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

/** .env.local 을 파싱해 내장 Next 서버에 넘길 환경변수로 만든다 */
function parseEnvFile(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  for (const line of fs.readFileSync(filePath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

function waitForServer(url, timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      http
        .get(url, () => resolve())
        .on("error", () => {
          if (Date.now() - started > timeoutMs) {
            reject(new Error("Next server did not start in time"));
          } else {
            setTimeout(poll, 300);
          }
        });
    };
    poll();
  });
}

/** 패키징된 앱에서 번들된 Next standalone 서버를 Electron 내장 Node로 실행 */
async function startBundledServer() {
  const serverDir = path.join(process.resourcesPath, "app-server");
  const env = {
    ...process.env,
    ...parseEnvFile(path.join(serverDir, ".env.local")),
    PORT: String(PROD_PORT),
    HOSTNAME: "127.0.0.1",
    NODE_ENV: "production",
  };
  serverProcess = utilityProcess.fork(path.join(serverDir, "server.js"), [], {
    cwd: serverDir,
    env,
  });
  await waitForServer(PROD_URL);
}

function chromeUserAgent(win) {
  // UA에 Electron/앱 이름 토큰이 있으면 Google OAuth가 로그인 팝업을 차단하므로 제거
  return win.webContents
    .getUserAgent()
    .replace(/\sElectron\/[\d.]+/, "")
    .replace(new RegExp(`\\s${app.getName()}\\/[\\d.]+`), "");
}

/** 서버가 죽어 있으면 되살린다 */
async function ensureServer() {
  try {
    await waitForServer(PROD_URL, 3000);
  } catch {
    serverProcess?.kill();
    await startBundledServer();
  }
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 480,
    minHeight: 600,
    titleBarStyle: "hiddenInset",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const ua = chromeUserAgent(win);
  win.webContents.setUserAgent(ua);

  // 구글 로그인 팝업은 허용, 그 외 외부 링크는 기본 브라우저로
  win.webContents.setWindowOpenHandler(({ url }) => {
    const host = new URL(url).hostname;
    const isAuthPopup =
      host.endsWith("google.com") ||
      host.endsWith("firebaseapp.com") ||
      host.endsWith("web.app") ||
      host === "127.0.0.1" ||
      host === "localhost";
    if (isAuthPopup) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          webPreferences: { contextIsolation: true, nodeIntegration: false },
        },
      };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("did-create-window", (child) => {
    child.webContents.setUserAgent(ua);
  });

  mainWindow = win;
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  // 로드 실패(서버가 죽었거나 아직 준비 전) 시 서버를 살리고 재시도
  if (app.isPackaged) {
    let retries = 0;
    win.webContents.on("did-fail-load", async () => {
      if (retries++ >= 5) return;
      await ensureServer().catch(() => {});
      setTimeout(() => win.loadURL(PROD_URL), 500);
    });
  }

  if (app.isPackaged) {
    try {
      await startBundledServer();
      await win.loadURL(PROD_URL);
    } catch (err) {
      await win.loadURL(
        `data:text/html;charset=utf-8,${encodeURIComponent(
          `<body style="font-family:sans-serif;padding:40px"><h3>서버 시작 실패</h3><pre>${String(err)}</pre></body>`,
        )}`,
      );
    }
  } else {
    await win.loadURL(DEV_URL);
  }
}

app.whenReady().then(createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("window-all-closed", () => {
  app.quit();
});

app.on("before-quit", () => {
  serverProcess?.kill();
});
