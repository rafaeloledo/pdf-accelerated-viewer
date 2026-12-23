import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const PDF_ROOT = path.resolve(import.meta.dir, "..", "provas_concursos_ti");
const PUBLIC_DIR = path.resolve(import.meta.dir, "public");
const PDFJS_DIR = path.resolve(import.meta.dir, "node_modules", "pdfjs-dist");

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
  files: CatalogFile[];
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
  if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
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

const preferredPort = Number(process.env.PORT || 3737);

function startServer(port: number) {
  return Bun.serve({
    port,
    hostname: "127.0.0.1",
    async fetch(req) {
      const url = new URL(req.url);
      const pathname = url.pathname;

      if (pathname === "/api/catalog") {
        const catalog = await buildCatalog();
        return Response.json(catalog);
      }

      if (pathname === "/api/health") {
        return Response.json({ ok: true, pdfRoot: PDF_ROOT });
      }

      if (pathname.startsWith("/pdfs/")) {
        const parts = pathname.slice("/pdfs/".length).split("/").filter(Boolean);
        const target = safeResolve(PDF_ROOT, parts);
        if (!target) return new Response("Forbidden", { status: 403 });
        return serveFileWithRanges(req, target);
      }

      if (pathname.startsWith("/vendor/pdfjs/")) {
        const parts = pathname.slice("/vendor/pdfjs/".length).split("/").filter(Boolean);
        const target = safeResolve(PDFJS_DIR, parts);
        if (!target) return new Response("Forbidden", { status: 403 });
        return serveFileWithRanges(req, target);
      }

      const staticPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const target = safeResolve(PUBLIC_DIR, staticPath.split("/").filter(Boolean));
      if (!target) return new Response("Forbidden", { status: 403 });

      const file = Bun.file(target);
      if (await file.exists()) {
        return new Response(file, {
          headers: {
            "Content-Type": getContentType(target),
            "Cache-Control": "no-store",
          },
        });
      }

      return new Response("Not Found", { status: 404 });
    },
  });
}

let server: ReturnType<typeof startServer>;
try {
  server = startServer(preferredPort);
} catch {
  server = startServer(0);
}

console.log(`GPU PDF Viewer ativo em http://127.0.0.1:${server.port}`);
console.log(`Acervo: ${PDF_ROOT}`);

if (process.argv.includes("--open")) {
  Bun.spawn(["cmd", "/c", "start", "", `http://127.0.0.1:${server.port}`], {
    stdio: ["ignore", "ignore", "ignore"],
  });
}
