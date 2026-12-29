import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const WEB_SRC = path.join(ROOT, "web", "src");
const PUBLIC_DIR = path.join(ROOT, "public");
const isProd = process.argv.includes("--prod") || process.env.NODE_ENV === "production";

async function buildCss() {
  const twBin = path.join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "tailwindcss.cmd" : "tailwindcss");
  const args = [
    twBin,
    "-i",
    path.join(WEB_SRC, "styles.css"),
    "-o",
    path.join(PUBLIC_DIR, "styles.css"),
  ];
  if (isProd) args.push("--minify");

  const proc = Bun.spawnSync(args, { cwd: ROOT, stdout: "inherit", stderr: "inherit" });
  if (proc.exitCode !== 0) {
    throw new Error(`Tailwind CSS build failed with exit code ${proc.exitCode}`);
  }
}

async function buildJs() {
  const res = await Bun.build({
    entrypoints: [path.join(WEB_SRC, "app.ts")],
    outdir: PUBLIC_DIR,
    target: "browser",
    format: "esm",
    splitting: false,
    minify: isProd,
    sourcemap: isProd ? "none" : "linked",
    external: ["/vendor/*"],
  });

  if (!res.success) {
    for (const log of res.logs) {
      console.error(log);
    }
    throw new Error("Frontend TypeScript bundle failed");
  }
}

await Promise.all([buildCss(), buildJs()]);
console.log(`Built web frontend (TypeScript + Tailwind CSS v4) -> public/ [${isProd ? "prod" : "dev"}]`);
