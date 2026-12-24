import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const DIST_DIR = path.join(ROOT, "dist");
const PUBLIC_DIR = path.join(ROOT, "public");
const PDFJS_DIR = path.join(ROOT, "node_modules", "pdfjs-dist");
const STUDY_DIR = path.join(ROOT, "study-materials");

interface AssetEntry {
  urlKey: string;
  relImport: string;
}

function collectDir(dir: string, urlPrefix: string, out: AssetEntry[]) {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectDir(full, `${urlPrefix}/${entry.name}`, out);
    } else if (entry.isFile()) {
      const relFromDist = path.relative(DIST_DIR, full).split(path.sep).join("/");
      out.push({
        urlKey: `${urlPrefix}/${entry.name}`,
        relImport: relFromDist.startsWith(".") ? relFromDist : `./${relFromDist}`,
      });
    }
  }
}

function collectAssets(): AssetEntry[] {
  const assets: AssetEntry[] = [];
  collectDir(PUBLIC_DIR, "/public", assets);

  for (const buildFile of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
    const full = path.join(PDFJS_DIR, "build", buildFile);
    const relFromDist = path.relative(DIST_DIR, full).split(path.sep).join("/");
    assets.push({
      urlKey: `/vendor/pdfjs/build/${buildFile}`,
      relImport: relFromDist.startsWith(".") ? relFromDist : `./${relFromDist}`,
    });
  }

  for (const sub of ["cmaps", "standard_fonts", "iccs", "wasm"]) {
    collectDir(path.join(PDFJS_DIR, sub), `/vendor/pdfjs/${sub}`, assets);
  }

  if (existsSync(STUDY_DIR)) {
    collectDir(STUDY_DIR, "/study", assets);
  }
  return assets;
}

function compileTarget(bunTarget: "bun-linux-x64" | "bun-windows-x64", outfile: string, entryPath: string) {
  console.log(`Compilando ${bunTarget} -> ${path.relative(ROOT, outfile)}...`);
  const res = Bun.spawnSync(
    [
      "bun",
      "build",
      "--compile",
      `--target=${bunTarget}`,
      "--define",
      "__DEFAULT_OPEN__=true",
      entryPath,
      "--outfile",
      outfile,
    ],
    { cwd: ROOT, stdout: "inherit", stderr: "inherit" }
  );
  if (res.exitCode !== 0) {
    process.exit(res.exitCode || 1);
  }
}

const args = new Set(process.argv.slice(2));
const targetArg = [...args].find((a) => a.startsWith("--target="))?.slice("--target=".length) ?? "all";
const shouldInstall = args.has("--install");

mkdirSync(DIST_DIR, { recursive: true });
const assets = collectAssets();

const assetsModulePath = path.join(DIST_DIR, ".build-assets.ts");
const entryModulePath = path.join(DIST_DIR, ".build-entry.ts");

const imports = assets.map((a, idx) => `import a${idx} from ${JSON.stringify(a.relImport)} with { type: "file" };`).join("\n");
const mapPairs = assets.map((a, idx) => `  [${JSON.stringify(a.urlKey)}, a${idx}],`).join("\n");

writeFileSync(
  assetsModulePath,
  `${imports}

const map = new Map<string, string>([
${mapPairs}
]);
(globalThis as { __EMBEDDED_ASSETS__?: Map<string, string> }).__EMBEDDED_ASSETS__ = map;
`
);

writeFileSync(
  entryModulePath,
  `import "./.build-assets.ts";
import "../index.ts";
`
);

try {
  const linuxOut = path.join(DIST_DIR, "pdf-concursos");
  const winOut = path.join(DIST_DIR, "pdf-concursos.exe");

  if (targetArg === "linux" || targetArg === "all") {
    compileTarget("bun-linux-x64", linuxOut, entryModulePath);
  }
  if (targetArg === "windows" || targetArg === "all") {
    compileTarget("bun-windows-x64", winOut, entryModulePath);
  }

  if (shouldInstall) {
    const hostBin = process.platform === "win32" ? winOut : linuxOut;
    const res = Bun.spawnSync([hostBin, "--install"], { stdout: "inherit", stderr: "inherit" });
    if (res.exitCode !== 0) {
      process.exit(res.exitCode || 1);
    }
  }
} finally {
  rmSync(assetsModulePath, { force: true });
  rmSync(entryModulePath, { force: true });
}
