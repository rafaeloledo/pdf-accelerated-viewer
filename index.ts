import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

declare global {
  var __EMBEDDED_ASSETS__: Map<string, string> | undefined;
}
declare const __DEFAULT_OPEN__: boolean | undefined;

const EMBEDDED_ASSETS = globalThis.__EMBEDDED_ASSETS__;

function parseCliArgs(argv: string[]) {
  let rootArg: string | undefined;
  let openFlag: boolean | undefined;
  let help = false;
  let install = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--help" || arg === "-h") help = true;
    else if (arg === "--install") install = true;
    else if (arg === "--open") openFlag = true;
    else if (arg === "--no-open" || arg === "--serve") openFlag = false;
    else if (arg === "--root" || arg === "--dir") {
      rootArg = argv[i + 1];
      i++;
    } else if (arg.startsWith("--root=")) {
      rootArg = arg.slice("--root=".length);
    } else if (arg.startsWith("--dir=")) {
      rootArg = arg.slice("--dir=".length);
    } else if (!arg.startsWith("-") && !rootArg) {
      rootArg = arg;
    }
  }

  return { rootArg, openFlag, help, install };
}

const CLI = parseCliArgs(process.argv.slice(2));

function expandHome(rawPath: string): string {
  return path.resolve(rawPath.replace(/^~(?=\/|$)/, os.homedir()));
}

function isRunningFromBunCli(): boolean {
  const base = path.basename(process.execPath).toLowerCase();
  return base === "bun" || base === "bun.exe";
}

function resolveAppRoot(): string {
  const fromEnv = process.env.PDF_VIEWER_ROOT?.trim();
  if (fromEnv) {
    return expandHome(fromEnv);
  }

  const candidates = [
    import.meta.dir,
    path.dirname(process.execPath),
    path.join(os.homedir(), "repos", "pdf-accelerated-viewer"),
  ];

  return candidates.find((dir) => existsSync(path.join(dir, "public", "index.html"))) ?? import.meta.dir;
}

const APP_ROOT = resolveAppRoot();
const USE_EMBEDDED_ASSETS = Boolean(EMBEDDED_ASSETS && !process.env.PDF_VIEWER_ROOT?.trim());

function resolvePdfRoot(): string {
  const fromCli = CLI.rootArg?.trim();
  if (fromCli) {
    return expandHome(fromCli);
  }

  const fromEnv = process.env.PDF_ROOT?.trim();
  if (fromEnv) {
    return expandHome(fromEnv);
  }

  const candidates = [
    !isRunningFromBunCli() ? path.join(path.dirname(process.execPath), "provas_concursos_ti") : "",
    path.join(process.cwd(), "provas_concursos_ti"),
    path.join(os.homedir(), "provas_concursos_ti"),
    path.join(os.homedir(), "Documents", "provas_concursos_ti"),
    path.join(os.homedir(), "Documentos", "provas_concursos_ti"),
    path.resolve(APP_ROOT, "..", "provas_concursos_ti"),
  ].filter(Boolean);

  return candidates.find((dir) => existsSync(dir)) ?? path.join(os.homedir(), "provas_concursos_ti");
}

const PDF_ROOT = resolvePdfRoot();
const PUBLIC_DIR = path.join(APP_ROOT, "public");
const PDFJS_DIR = path.join(APP_ROOT, "node_modules", "pdfjs-dist");
const STUDY_DIR = path.join(APP_ROOT, "study-materials");

function resolveStateDir(): string {
  const fromEnv = process.env.STATE_DIR?.trim();
  if (fromEnv) return expandHome(fromEnv);
  if (existsSync(path.join(APP_ROOT, "package.json"))) {
    return path.join(APP_ROOT, "state");
  }
  const repoFallback = path.join(os.homedir(), "repos", "pdf-accelerated-viewer");
  if (existsSync(path.join(repoFallback, "package.json"))) {
    return path.join(repoFallback, "state");
  }
  if (!isRunningFromBunCli()) {
    return path.join(path.dirname(process.execPath), "state");
  }
  return path.join(process.cwd(), "state");
}

const STATE_DIR = resolveStateDir();
const STATE_FILE = path.join(STATE_DIR, "state.json");
const DRAWINGS_FILE = path.join(STATE_DIR, "drawings.json");

type JsonObj = Record<string, unknown>;

const DEFAULT_APP_STATE: JsonObj = {
  sidebarOpen: true,
  activePane: "primary",
  splitOpen: false,
  primaryDoc: null,
  secondaryDoc: null,
  pages: {},
  view: {
    layoutMode: "stream",
    shaderMode: 0,
    sharpen: 0.25,
    hudOpen: false,
    tool: "select",
    optionsOpen: false,
  },
  search: {
    catalogQuery: "",
    category: "all",
  },
  draw: {
    penColor: "#000000",
    penWidth: 2.0,
    highlighterColor: "#fde047",
    highlighterWidth: 14.0,
    penStyle: "fountain",
    penOnlyMode: true,
  },
  study: {
    open: false,
    expanded: false,
    groupId: null,
    checks: {},
  },
  updatedAt: 0,
};

function isPlainObject(v: unknown): v is JsonObj {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

function deepMerge(base: JsonObj, patch: JsonObj): JsonObj {
  const out: JsonObj = { ...base };
  for (const [k, val] of Object.entries(patch)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    if (isPlainObject(val) && isPlainObject(out[k])) {
      out[k] = deepMerge(out[k] as JsonObj, val);
    } else {
      out[k] = val;
    }
  }
  return out;
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!existsSync(filePath)) return fallback;
    const raw = readFileSync(filePath, "utf8");
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown) {
  mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  writeFileSync(tmp, JSON.stringify(data));
  renameSync(tmp, filePath);
}

let appState: JsonObj = deepMerge(DEFAULT_APP_STATE, readJsonFile<JsonObj>(STATE_FILE, {}));
let drawingsStore: Record<string, unknown[]> = readJsonFile<Record<string, unknown[]>>(DRAWINGS_FILE, {});

interface SseClient {
  controller: ReadableStreamDefaultController<Uint8Array>;
  closed: boolean;
}
const sseClients = new Set<SseClient>();
const encoder = new TextEncoder();

function broadcastEvent(event: string, payload: unknown) {
  const msg = encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  for (const client of sseClients) {
    if (client.closed) {
      sseClients.delete(client);
      continue;
    }
    try {
      client.controller.enqueue(msg);
    } catch {
      client.closed = true;
      sseClients.delete(client);
    }
  }
}

let stateSaveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSaveState() {
  if (stateSaveTimer) clearTimeout(stateSaveTimer);
  stateSaveTimer = setTimeout(() => {
    stateSaveTimer = null;
    try {
      writeJsonAtomic(STATE_FILE, appState);
    } catch (err) {
      console.warn("Falha ao salvar state.json:", err);
    }
  }, 40);
}

let drawingsSaveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSaveDrawings() {
  if (drawingsSaveTimer) clearTimeout(drawingsSaveTimer);
  drawingsSaveTimer = setTimeout(() => {
    drawingsSaveTimer = null;
    try {
      writeJsonAtomic(DRAWINGS_FILE, drawingsStore);
    } catch (err) {
      console.warn("Falha ao salvar drawings.json:", err);
    }
  }, 120);
}

type FileCategory = "edital" | "prova" | "gabarito" | "discursiva" | "outros";

interface CatalogFile {
  name: string;
  title: string;
  category: FileCategory;
  sizeBytes: number;
  url: string;
}

interface CatalogGroup {
  id: string;
  order: number;
  title: string;
  year: string;
  banca: string;
  hasStudyMaterial: boolean;
  files: CatalogFile[];
}

function hasStudyAsset(groupId: string): boolean {
  if (!groupId || groupId.includes("/") || groupId.includes("\\") || groupId.includes("..")) {
    return false;
  }
  const fileName = `${groupId}.md`;
  if (USE_EMBEDDED_ASSETS) {
    return EMBEDDED_ASSETS?.has(`/study/${fileName}`) ?? false;
  }
  return existsSync(path.join(STUDY_DIR, fileName));
}

function classifyFile(filename: string): FileCategory {
  const lower = filename.toLowerCase();
  if (lower.includes("gabarito") || lower.includes("alteracoes_gabaritos")) return "gabarito";
  if (lower.includes("padrao_resposta") || lower.includes("espelho_discursiva") || lower.includes("discursiva") || lower.includes("pratica")) {
    // Files that are specifically answer keys/standards or essay exams
    if (lower.includes("padrao") || lower.includes("espelho")) return "gabarito";
    if (lower.includes("prova_discursiva") || lower.includes("prova_pratica")) return "discursiva";
    if (lower.includes("convocacao_discursiva")) return "edital";
    return "discursiva";
  }
  if (lower.includes("edital") || lower.includes("cronograma") || lower.includes("anexo")) return "edital";
  if (lower.includes("prova") || lower.includes("caderno")) return "prova";
  return "outros";
}

function prettifyFilename(filename: string): string {
  return filename
    .replace(/\.pdf$/i, "")
    .replace(/^\d+_/, "")
    .replace(/_/g, " ")
    .replace(/\bti\b/gi, "TI")
    .replace(/\btic\b/gi, "TIC")
    .replace(/\bcnu\b/gi, "CNU")
    .replace(/\baffc\b/gi, "AFFC")
    .replace(/\btbn\b/gi, "TBN")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseGroupMeta(dirName: string): { order: number; title: string; year: string; banca: string } {
  const match = dirName.match(/^(\d+)_(.+)$/);
  const order = match ? parseInt(match[1]!, 10) : 999;
  const rest = match ? match[2]! : dirName;
  const parts = rest.split("_");

  const yearMatch = rest.match(/(20\d{2})/);
  const year = yearMatch ? yearMatch[1]! : "—";

  const knownBancas = ["FGV", "Cebraspe", "Cesgranrio", "FCC", "Quadrix", "Consulplan", "Avalia"];
  let banca = knownBancas.find((b) => rest.toLowerCase().includes(b.toLowerCase())) ?? "";
  if (!banca && rest.includes("CNU2024")) banca = "Cesgranrio (CNU)";

  const titleParts = parts.filter(
    (p) => !knownBancas.some((b) => b.toLowerCase() === p.toLowerCase()) && p !== year
  );
  const title = titleParts
    .join(" ")
    .replace(/CNU(\d{4})/i, "CNU $1")
    .replace(/\bTRF1\b/i, "TRF-1")
    .replace(/\bSEFAZ BA\b/i, "SEFAZ-BA")
    .replace(/\bTCE BA\b/i, "TCE-BA");

  return { order, title, year, banca: banca || "Banca Oficial" };
}

async function buildCatalog(): Promise<{ root: string; totalFiles: number; totalBytes: number; groups: CatalogGroup[] }> {
  if (!existsSync(PDF_ROOT)) {
    return { root: PDF_ROOT, totalFiles: 0, totalBytes: 0, groups: [] };
  }

  const entries = await readdir(PDF_ROOT, { withFileTypes: true });
  const groups: CatalogGroup[] = [];
  let totalFiles = 0;
  let totalBytes = 0;

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dirPath = path.join(PDF_ROOT, entry.name);
    const dirFiles = await readdir(dirPath, { withFileTypes: true });
    const pdfs: CatalogFile[] = [];

    for (const f of dirFiles) {
      if (!f.isFile() || !f.name.toLowerCase().endsWith(".pdf")) continue;
      const fullPath = path.join(dirPath, f.name);
      const info = await stat(fullPath);
      pdfs.push({
        name: f.name,
        title: prettifyFilename(f.name),
        category: classifyFile(f.name),
        sizeBytes: info.size,
        url: `/pdfs/${encodeURIComponent(entry.name)}/${encodeURIComponent(f.name)}`,
      });
      totalFiles++;
      totalBytes += info.size;
    }

    if (pdfs.length === 0) continue;
    pdfs.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    const meta = parseGroupMeta(entry.name);
    groups.push({
      id: entry.name,
      order: meta.order,
      title: meta.title,
      year: meta.year,
      banca: meta.banca,
      hasStudyMaterial: hasStudyAsset(entry.name),
      files: pdfs,
    });
  }

  groups.sort((a, b) => a.order - b.order);
  return { root: PDF_ROOT, totalFiles, totalBytes, groups };
}

function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html": return "text/html; charset=utf-8";
    case ".css": return "text/css; charset=utf-8";
    case ".js":
    case ".mjs": return "application/javascript; charset=utf-8";
    case ".json": return "application/json; charset=utf-8";
    case ".md": return "text/markdown; charset=utf-8";
    case ".pdf": return "application/pdf";
    case ".wasm": return "application/wasm";
    case ".svg": return "image/svg+xml";
    case ".png": return "image/png";
    case ".bcmap":
    case ".pfb":
    case ".ttf":
    case ".otf":
    case ".icc": return "application/octet-stream";
    default: return "application/octet-stream";
  }
}

function safeResolve(baseDir: string, relativeParts: string[]): string | null {
  const decoded = relativeParts.map((p) => decodeURIComponent(p));
  const resolved = path.resolve(baseDir, ...decoded);
  const baseWithSep = baseDir.endsWith(path.sep) ? baseDir : baseDir + path.sep;
  if (!resolved.startsWith(baseWithSep) && resolved !== baseDir) {
    return null;
  }
  return resolved;
}

async function serveFileWithRanges(req: Request, filePath: string): Promise<Response> {
  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return new Response("Not Found", { status: 404 });
  }

  const size = file.size;
  const contentType = getContentType(filePath);
  const rangeHeader = req.headers.get("range");

  if (req.method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(size),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const spec = rangeHeader.slice(6).split(",")[0]?.trim() ?? "";
    const [startStr, endStr] = spec.split("-");
    let start = startStr ? parseInt(startStr, 10) : 0;
    let end = endStr ? parseInt(endStr, 10) : size - 1;

    if (Number.isNaN(start)) {
      // suffix-byte-range-spec: -N
      const suffix = parseInt(endStr ?? "0", 10);
      start = Math.max(0, size - suffix);
      end = size - 1;
    }
    if (Number.isNaN(end) || end >= size) {
      end = size - 1;
    }
    if (start < 0 || start > end || start >= size) {
      return new Response("Range Not Satisfiable", {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    const slice = file.slice(start, end + 1);
    return new Response(slice, {
      status: 206,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(end - start + 1),
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  return new Response(file, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

function resolveAsset(prefix: "/public" | "/vendor/pdfjs" | "/study", diskBase: string, parts: string[]): string | null {
  let decoded: string[];
  try {
    decoded = parts.map((p) => decodeURIComponent(p));
  } catch {
    return null;
  }

  if (decoded.some((seg) => !seg || seg === "." || seg === ".." || seg.includes("/") || seg.includes("\\"))) {
    return null;
  }

  if (USE_EMBEDDED_ASSETS) {
    const key = `${prefix}/${decoded.join("/")}`;
    return EMBEDDED_ASSETS?.get(key) ?? null;
  }

  return safeResolve(diskBase, parts);
}

const preferredHost = process.env.HOST?.trim() || "0.0.0.0";
const preferredPort = Number(process.env.PORT || 3737);

function startServer(port: number) {
  return Bun.serve({
    port,
    hostname: preferredHost,
    idleTimeout: 0,
    async fetch(req) {
      const url = new URL(req.url);
      const pathname = url.pathname;

      if (pathname === "/api/catalog") {
        const catalog = await buildCatalog();
        return Response.json(catalog);
      }

      if (pathname === "/api/health") {
        return Response.json({ ok: true, pdfRoot: PDF_ROOT, stateDir: STATE_DIR });
      }

      if (pathname === "/api/events") {
        let clientRef: SseClient | null = null;
        let pingTimer: ReturnType<typeof setInterval> | null = null;
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            clientRef = { controller, closed: false };
            sseClients.add(clientRef);
            console.log(`[sync] SSE conectado (${sseClients.size} cliente(s))`);
            controller.enqueue(encoder.encode(`event: connected\ndata: ${JSON.stringify({ updatedAt: appState.updatedAt })}\n\n`));
            pingTimer = setInterval(() => {
              if (!clientRef || clientRef.closed) return;
              try {
                clientRef.controller.enqueue(encoder.encode(": ping\n\n"));
              } catch {
                clientRef.closed = true;
                sseClients.delete(clientRef);
                if (pingTimer) clearInterval(pingTimer);
              }
            }, 25000);
          },
          cancel() {
            if (clientRef) {
              clientRef.closed = true;
              sseClients.delete(clientRef);
            }
            if (pingTimer) clearInterval(pingTimer);
          },
        });
        req.signal.addEventListener("abort", () => {
          if (clientRef) {
            clientRef.closed = true;
            sseClients.delete(clientRef);
          }
          if (pingTimer) clearInterval(pingTimer);
        });
        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
          },
        });
      }

      if (pathname === "/api/state" && req.method === "GET") {
        return Response.json(appState, { headers: { "Cache-Control": "no-store" } });
      }

      if (pathname === "/api/state" && (req.method === "PATCH" || req.method === "POST")) {
        let body: unknown;
        try {
          body = await req.json();
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }
        if (!isPlainObject(body)) return new Response("Invalid body", { status: 400 });
        const patch = isPlainObject(body.patch) ? body.patch : body;
        const clientId = typeof body.clientId === "string" ? body.clientId : "";
        appState = deepMerge(appState, patch);
        appState.updatedAt = Date.now();
        scheduleSaveState();
        broadcastEvent("state", { state: appState, patch, clientId });
        return Response.json(appState, { headers: { "Cache-Control": "no-store" } });
      }

      if (pathname.startsWith("/api/drawings/")) {
        let docKey: string;
        try {
          docKey = decodeURIComponent(pathname.slice("/api/drawings/".length));
        } catch {
          return new Response("Bad Request", { status: 400 });
        }
        if (!docKey) return new Response("Bad Request", { status: 400 });

        if (req.method === "GET") {
          const strokes = Array.isArray(drawingsStore[docKey]) ? drawingsStore[docKey] : [];
          return Response.json({ docKey, strokes }, { headers: { "Cache-Control": "no-store" } });
        }

        if (req.method === "PUT" || req.method === "POST") {
          let body: unknown;
          try {
            body = await req.json();
          } catch {
            return new Response("Invalid JSON", { status: 400 });
          }
          if (!isPlainObject(body) || !Array.isArray(body.strokes)) {
            return new Response("Invalid body", { status: 400 });
          }
          const clientId = typeof body.clientId === "string" ? body.clientId : "";
          if (body.strokes.length === 0) {
            delete drawingsStore[docKey];
          } else {
            drawingsStore[docKey] = body.strokes;
          }
          scheduleSaveDrawings();
          console.log(`[sync] PUT drawings ${docKey}: ${body.strokes.length} traço(s) de ${clientId || "?"} -> ${sseClients.size} SSE`);
          broadcastEvent("drawings", { docKey, strokes: body.strokes, clientId });
          return Response.json({ ok: true, count: body.strokes.length }, { headers: { "Cache-Control": "no-store" } });
        }
      }

      if (pathname.startsWith("/api/study/")) {
        const rawId = pathname.slice("/api/study/".length);
        let groupId: string;
        try {
          groupId = decodeURIComponent(rawId);
        } catch {
          return new Response("Bad Request", { status: 400 });
        }
        const target = resolveAsset("/study", STUDY_DIR, [`${groupId}.md`]);
        if (!target) {
          return Response.json({ error: "Material de estudo não encontrado." }, { status: 404 });
        }
        const file = Bun.file(target);
        if (!(await file.exists())) {
          return Response.json({ error: "Material de estudo não encontrado." }, { status: 404 });
        }
        const markdown = await file.text();
        return Response.json(
          { id: groupId, markdown },
          { headers: { "Cache-Control": "no-store" } }
        );
      }

      if (pathname.startsWith("/pdfs/")) {
        const parts = pathname.slice("/pdfs/".length).split("/").filter(Boolean);
        const target = safeResolve(PDF_ROOT, parts);
        if (!target) return new Response("Forbidden", { status: 403 });
        return serveFileWithRanges(req, target);
      }

      if (pathname.startsWith("/vendor/pdfjs/")) {
        const parts = pathname.slice("/vendor/pdfjs/".length).split("/").filter(Boolean);
        const target = resolveAsset("/vendor/pdfjs", PDFJS_DIR, parts);
        if (!target) return new Response("Not Found", { status: 404 });
        return serveFileWithRanges(req, target);
      }

      const staticPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const parts = staticPath.split("/").filter(Boolean);
      const target = resolveAsset("/public", PUBLIC_DIR, parts);
      if (!target) return new Response("Not Found", { status: 404 });

      const file = Bun.file(target);
      if (await file.exists()) {
        return new Response(file, {
          headers: {
            "Content-Type": getContentType(staticPath),
            "Cache-Control": "no-store",
          },
        });
      }

      return new Response("Not Found", { status: 404 });
    },
  });
}

function installSelf() {
  if (isRunningFromBunCli()) {
    console.error("Execute --install a partir do executável compilado (ex.: dist/pdf-concursos ou dist/pdf-concursos.exe).");
    process.exit(1);
  }

  if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    const installDir = path.join(localAppData, "Programs", "pdf-concursos");
    const targetExe = path.join(installDir, "pdf-concursos.exe");

    mkdirSync(installDir, { recursive: true });
    if (path.resolve(process.execPath).toLowerCase() !== path.resolve(targetExe).toLowerCase()) {
      copyFileSync(process.execPath, targetExe);
    }

    const psEscape = (s: string) => s.replace(/'/g, "''");
    const psScript = `
$dir = '${psEscape(installDir)}'
$exe = '${psEscape(targetExe)}'
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
$parts = @()
if ($userPath) { $parts = $userPath -split ';' | Where-Object { $_ -ne '' } }
if (-not ($parts | Where-Object { $_.TrimEnd('\\') -ieq $dir.TrimEnd('\\') })) {
  $newPath = (($parts + $dir) -join ';')
  [Environment]::SetEnvironmentVariable('Path', $newPath, 'User')
}
$startMenu = Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\PDF Concursos.lnk'
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($startMenu)
$sc.TargetPath = $exe
$sc.WorkingDirectory = $dir
$sc.Description = 'Visualizador WebGL2 de Provas de Concursos TI'
$sc.Save()
`;

    const res = Bun.spawnSync(
      ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", psScript],
      { stdout: "inherit", stderr: "inherit" }
    );
    if (res.exitCode !== 0) {
      console.error("Falha ao configurar PATH/atalho no Windows.");
      process.exit(res.exitCode || 1);
    }

    console.log(`Instalado em: ${targetExe}`);
    console.log("Atalho criado no Menu Iniciar: PDF Concursos");
    console.log(`Diretório adicionado ao PATH do usuário: ${installDir}`);
    return;
  }

  const binDir = path.join(os.homedir(), ".local", "bin");
  const targetBin = path.join(binDir, "pdf-concursos");
  const appsDir = path.join(os.homedir(), ".local", "share", "applications");
  const desktopFile = path.join(appsDir, "pdf-concursos.desktop");

  mkdirSync(binDir, { recursive: true });
  if (path.resolve(process.execPath) !== path.resolve(targetBin)) {
    const tmpBin = `${targetBin}.tmp-${process.pid}`;
    copyFileSync(process.execPath, tmpBin);
    chmodSync(tmpBin, 0o755);
    renameSync(tmpBin, targetBin);
  } else {
    chmodSync(targetBin, 0o755);
  }

  mkdirSync(appsDir, { recursive: true });
  writeFileSync(
    desktopFile,
    `[Desktop Entry]
Type=Application
Name=PDF Concursos
Comment=Visualizador WebGL2 de Provas de Concursos TI
Exec=${targetBin}
Terminal=false
Categories=Office;Education;Utility;
Keywords=pdf;concursos;provas;ti;viewer;
StartupNotify=false
`
  );

  console.log(`Instalado em: ${targetBin}`);
  console.log(`Atalho criado em: ${desktopFile}`);
}

const defaultOpen = typeof __DEFAULT_OPEN__ === "boolean" ? __DEFAULT_OPEN__ : false;
const shouldOpen = CLI.openFlag ?? defaultOpen;

if (CLI.help) {
  console.log(`Uso: pdf-concursos [--install] [--open | --no-open] [--serve] [--root <pasta>]
Opções:
  --install        Instala o executável no sistema e cria atalho (Linux e Windows)
  --open           Abre o navegador automaticamente
  --no-open        Inicia apenas o servidor HTTP (alias: --serve)
  --root <pasta>   Define a pasta raiz do acervo de PDFs
Variáveis de ambiente:
  PDF_ROOT         Diretório raiz do acervo de PDFs (padrão: ~/provas_concursos_ti)
  PDF_VIEWER_ROOT  Sobrescreve arquivos estáticos externos (opcional)
  STATE_DIR        Pasta de estado/desenhos (padrão: <pasta-do-app>/state)
  HOST             Endereço de bind do servidor (padrão: 0.0.0.0)
  PORT             Porta HTTP preferida (padrão: 3737)`);
  process.exit(0);
}

if (CLI.install) {
  installSelf();
  process.exit(0);
}

function openBrowser(url: string) {
  try {
    const cmd =
      process.platform === "win32"
        ? ["cmd", "/c", "start", "", url]
        : process.platform === "darwin"
          ? ["open", url]
          : ["xdg-open", url];
    const child = Bun.spawn(cmd, {
      stdio: ["ignore", "ignore", "ignore"],
      detached: true,
    });
    child.unref();
  } catch (err) {
    console.warn("Não foi possível abrir o navegador automaticamente:", err);
  }
}

async function isViewerAlreadyRunning(port: number): Promise<boolean> {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(400),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return data?.ok === true;
  } catch {
    return false;
  }
}

let server: ReturnType<typeof startServer>;
try {
  server = startServer(preferredPort);
} catch {
  if (await isViewerAlreadyRunning(preferredPort)) {
    const url = `http://127.0.0.1:${preferredPort}`;
    console.log(`GPU PDF Viewer já ativo em ${url}`);
    if (shouldOpen) {
      openBrowser(url);
    }
    process.exit(0);
  }
  server = startServer(0);
}

function getLanUrls(port: number): string[] {
  const urls: string[] = [];
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === "IPv4" && !info.internal) {
        urls.push(`http://${info.address}:${port}`);
      }
    }
  }
  return urls;
}

const actualPort = server.port ?? preferredPort;
const serverUrl = `http://127.0.0.1:${actualPort}`;
console.log(`GPU PDF Viewer ativo em ${serverUrl} (bind: ${preferredHost}:${actualPort})`);
if (preferredHost === "0.0.0.0" || preferredHost === "::") {
  const lanUrls = getLanUrls(actualPort);
  if (lanUrls.length > 0) {
    console.log(`Rede local (tablet): ${lanUrls.join(" | ")}`);
  }
}
console.log(`Acervo: ${PDF_ROOT}`);

if (shouldOpen) {
  openBrowser(serverUrl);
}
