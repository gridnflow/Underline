const { app, BrowserWindow, shell, utilityProcess } = require("electron");
const fs = require("fs");
const http = require("http");
const net = require("net");
const path = require("path");

const DEV_URL = "http://localhost:3000";

let serverProcess = null;
let serverUrl = null;
let mainWindow = null;
let logStream = null;

// 두 번째 실행은 새 인스턴스를 띄우지 않고 기존 창을 앞으로 가져온다
if (!app.requestSingleInstanceLock()) {
  try {
    fs.appendFileSync(
      path.join(app.getPath("logs"), "main.log"),
      `[${new Date().toISOString()}] duplicate launch: another instance holds the lock, quitting\n`,
    );
  } catch {}
  app.quit();
}
app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

/** ~/Library/Logs/Underline/main.log 에 진단 로그를 남긴다 */
function log(...args) {
  const line = `[${new Date().toISOString()}] ${args.join(" ")}\n`;
  try {
    if (!logStream) {
      const dir = app.getPath("logs");
      fs.mkdirSync(dir, { recursive: true });
      logStream = fs.createWriteStream(path.join(dir, "main.log"), {
        flags: "a",
      });
    }
    logStream.write(line);
  } catch {
    // 로깅 실패는 무시
  }
}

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

/** 비어 있는 포트를 OS에서 할당받는다 (고정 포트 충돌 방지) */
function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const poll = () => {
      http
        .get(url, (res) => {
          res.resume();
          resolve();
        })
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
  const port = await getFreePort();
  const env = {
    ...process.env,
    ...parseEnvFile(path.join(serverDir, ".env.local")),
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    NODE_ENV: "production",
  };

  log(`starting server on port ${port} (dir: ${serverDir})`);
  serverProcess = utilityProcess.fork(path.join(serverDir, "server.js"), [], {
    cwd: serverDir,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  serverProcess.stdout?.on("data", (d) => log("[server]", String(d).trim()));
  serverProcess.stderr?.on("data", (d) => log("[server:err]", String(d).trim()));
  serverProcess.on("exit", (code) => log(`server exited (code ${code})`));

  // 페이지 주소는 localhost 사용 — Firebase Auth의 기본 승인 도메인에
  // localhost는 포함되지만 127.0.0.1은 포함되지 않는다 (로그인 팝업이 즉시 닫히는 원인).
  serverUrl = `http://localhost:${port}`;
  await waitForServer(`http://127.0.0.1:${port}`);
  log(`server ready at ${serverUrl}`);
  return serverUrl;
}

/** 서버가 죽어 있으면 되살린다 */
async function ensureServer() {
  if (serverUrl) {
    try {
      await waitForServer(serverUrl.replace("localhost", "127.0.0.1"), 3000);
      return serverUrl;
    } catch {
      log("server unreachable, restarting");
    }
  }
  serverProcess?.kill();
  return startBundledServer();
}

function chromeUserAgent(win) {
  // UA에 Electron/앱 이름 토큰이 있으면 Google OAuth가 로그인 팝업을 차단하므로 제거
  return win.webContents
    .getUserAgent()
    .replace(/\sElectron\/[\d.]+/, "")
    .replace(new RegExp(`\\s${app.getName()}\\/[\\d.]+`), "");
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
  mainWindow = win;
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  // 렌더러/자식 프로세스 비정상 종료를 로그로 남긴다
  win.webContents.on("render-process-gone", (_e, details) => {
    log("renderer gone:", JSON.stringify(details));
  });

  // 세션 전체에 적용해야 로그인 팝업의 첫 요청부터 Chrome UA로 나간다
  const ua = chromeUserAgent(win);
  win.webContents.session.setUserAgent(ua);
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

  if (!app.isPackaged) {
    await win.loadURL(DEV_URL);
    return;
  }

  // 로드 실패(서버가 죽었거나 아직 준비 전) 시 서버를 살리고 재시도
  let retries = 0;
  win.webContents.on("did-fail-load", async (_e, code, desc, url) => {
    log(`did-fail-load (${code} ${desc}) url=${url} retry=${retries}`);
    if (retries++ >= 5 || win.isDestroyed()) return;
    try {
      const target = await ensureServer();
      setTimeout(() => {
        if (!win.isDestroyed()) win.loadURL(target);
      }, 500);
    } catch (err) {
      log("recovery failed:", String(err));
    }
  });

  try {
    const url = await startBundledServer();
    await win.loadURL(url);
  } catch (err) {
    log("startup failed:", String(err));
    await win.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(
        `<body style="font-family:sans-serif;padding:40px"><h3>서버 시작 실패</h3><pre>${String(err)}</pre><p>로그: ~/Library/Logs/Underline/main.log</p></body>`,
      )}`,
    );
  }
}

process.on("uncaughtException", (err) => {
  log("uncaughtException:", err?.stack || String(err));
});

app.on("child-process-gone", (_e, details) => {
  log("child process gone:", JSON.stringify(details));
});

app.whenReady().then(() => {
  log(
    `app ready v${app.getVersion()} packaged=${app.isPackaged} exe=${app.getPath("exe")}`,
  );
  createWindow();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("window-all-closed", () => {
  app.quit();
});

app.on("before-quit", () => {
  serverProcess?.kill();
});
