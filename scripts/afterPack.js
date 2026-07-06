// electron-builder가 extraResources에서 node_modules를 제외하는 문제가 있어
// Next standalone 서버 번들을 여기서 직접 복사한다.
const fs = require("fs");
const path = require("path");

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== "darwin") return;

  const root = context.packager.projectDir;
  const appName = context.packager.appInfo.productFilename;
  const dest = path.join(
    context.appOutDir,
    `${appName}.app`,
    "Contents",
    "Resources",
    "app-server",
  );

  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(path.join(root, ".next", "standalone"), dest, { recursive: true });
  fs.cpSync(
    path.join(root, ".next", "static"),
    path.join(dest, ".next", "static"),
    { recursive: true },
  );
  fs.cpSync(path.join(root, "public"), path.join(dest, "public"), {
    recursive: true,
  });

  const envFile = path.join(root, ".env.local");
  if (fs.existsSync(envFile)) {
    fs.cpSync(envFile, path.join(dest, ".env.local"));
  }
};
