import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  AppDatabase,
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  parseSessionCookie,
  type PublicUser,
} from "./server/db";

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

function resolveDataRoot(): string {
  if (existsSync(path.join(APP_ROOT, "package.json"))) {
    return APP_ROOT;
  }
  const repoFallback = path.join(os.homedir(), "repos", "pdf-accelerated-viewer");
  if (existsSync(path.join(repoFallback, "package.json"))) {
    return repoFallback;
  }
  if (!isRunningFromBunCli()) {
    return path.dirname(process.execPath);
  }
  return process.cwd();
}

const DATA_ROOT = resolveDataRoot();

interface UserConfig {
  pdfRoot?: string;
  stateDir?: string;
}

function getConfigPath(): string {
  if (process.platform === "win32") {
    const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
    return path.join(appData, "pdf-viewer", "config.json");
  }
  const xdg = process.env.XDG_CONFIG_HOME?.trim() || path.join(os.homedir(), ".config");
  return path.join(xdg, "pdf-viewer", "config.json");
}

function loadUserConfig(): UserConfig {
  const cfgPath = getConfigPath();
  try {
    if (!existsSync(cfgPath)) return {};
    const raw = readFileSync(cfgPath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      return {
        pdfRoot: typeof obj.pdfRoot === "string" && obj.pdfRoot.trim() ? expandHome(obj.pdfRoot.trim()) : undefined,
        stateDir: typeof obj.stateDir === "string" && obj.stateDir.trim() ? expandHome(obj.stateDir.trim()) : undefined,
      };
    }
  } catch (err) {
    console.warn(`Aviso: falha ao ler ${cfgPath}:`, err);
  }
  return {};
}

const USER_CONFIG = loadUserConfig();

function resolvePdfRoot(): string {
  const fromCli = CLI.rootArg?.trim();
  if (fromCli) return expandHome(fromCli);

  const fromEnv = process.env.PDF_ROOT?.trim();
  if (fromEnv) return expandHome(fromEnv);

  if (USER_CONFIG.pdfRoot) {
    if (existsSync(USER_CONFIG.pdfRoot)) return USER_CONFIG.pdfRoot;
    console.warn(`Aviso: pdfRoot configurado não encontrado (${USER_CONFIG.pdfRoot}); usando fallback local.`);
  }

  return path.join(DATA_ROOT, "library");
}

const PDF_ROOT = resolvePdfRoot();
const PUBLIC_DIR = path.join(APP_ROOT, "public");
const PDFJS_DIR = path.join(APP_ROOT, "node_modules", "pdfjs-dist");

function resolveStateDir(): string {
  const fromEnv = process.env.STATE_DIR?.trim();
  if (fromEnv) return expandHome(fromEnv);

  if (USER_CONFIG.stateDir) {
    if (existsSync(USER_CONFIG.stateDir)) return USER_CONFIG.stateDir;
    console.warn(`Aviso: stateDir configurado não encontrado (${USER_CONFIG.stateDir}); usando fallback local.`);
  }

  return path.join(DATA_ROOT, "state");
}

const STATE_DIR = resolveStateDir();
const STATE_FILE = path.join(STATE_DIR, "state.json");
const DRAWINGS_FILE = path.join(STATE_DIR, "drawings.json");
const ANSWERS_FILE = path.join(STATE_DIR, "answers.json");
const ANSWER_KEYS_FILE = path.join(STATE_DIR, "answer-keys.json");
const EXPLANATIONS_FILE = path.join(STATE_DIR, "explanations.json");

mkdirSync(PDF_ROOT, { recursive: true });
mkdirSync(STATE_DIR, { recursive: true });

type JsonObj = Record<string, unknown>;

const DEFAULT_APP_STATE: JsonObj = {
  sidebarOpen: true,
  sidebarWidth: 320,
  answerPanelWidth: 336,
  activePane: "primary",
  splitOpen: false,
  primaryDoc: null,
  secondaryDoc: null,
  pages: {},
  view: {
    layoutMode: "stream",
    shaderMode: 0,
    sharpen: 0.25,
    tool: "select",
    optionsOpen: false,
    drawDockPos: null,
    scrollDockPos: null,
  },
  search: {
    catalogQuery: "",
    hiddenCategories: ["edital", "gabarito", "discursiva"],
    hiddenCargos: [],
    stateFilter: [],
    yearFilter: [],
  },
  draw: {
    penColor: "#000000",
    penWidth: 2.0,
    highlighterColor: "#fde047",
    highlighterWidth: 11.5,
    penStyle: "fountain",
    penOnlyMode: true,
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

const appDb = new AppDatabase(STATE_DIR);

interface AnswerSubjectTag {
  start: number;
  end: number;
  subject: string;
}

interface AnswerSheet {
  mode: "abcde" | "abcd" | "ce";
  startNum: number;
  total: number;
  penalty: number;
  responses: Record<string, string>;
  key: Record<string, string>;
  responseTimestamps: Record<string, number>;
  explanations: Record<string, string>;
  tags: AnswerSubjectTag[];
  showResults: boolean;
  updatedAt: number;
}

function normalizeAnswerMap(raw: unknown, allowNullified: boolean): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isPlainObject(raw)) return out;
  const re = allowNullified ? /^[A-EX]$/ : /^[A-E]$/;
  for (const [k, v] of Object.entries(raw)) {
    if (!/^\d{1,4}$/.test(k)) continue;
    const num = parseInt(k, 10);
    if (num < 1 || num > 1000) continue;
    if (typeof v !== "string") continue;
    const letter = v.trim().toUpperCase();
    if (re.test(letter)) {
      out[String(num)] = letter;
    }
  }
  return out;
}

function normalizeTimestampsMap(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isPlainObject(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!/^\d{1,4}$/.test(k)) continue;
    const num = parseInt(k, 10);
    if (num < 1 || num > 1000) continue;
    if (typeof v === "number" && Number.isFinite(v) && v > 0) {
      out[String(num)] = Math.round(v);
    }
  }
  return out;
}

function normalizeSubjectTags(raw: unknown): AnswerSubjectTag[] {
  if (!Array.isArray(raw)) return [];
  const out: AnswerSubjectTag[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const sRaw = typeof item.start === "number" ? Math.round(item.start) : NaN;
    const eRaw = typeof item.end === "number" ? Math.round(item.end) : NaN;
    const subject = typeof item.subject === "string" ? item.subject.trim().slice(0, 60) : "";
    if (!subject || !Number.isFinite(sRaw) || !Number.isFinite(eRaw)) continue;
    const start = Math.max(1, Math.min(1000, Math.min(sRaw, eRaw)));
    const end = Math.max(1, Math.min(1000, Math.max(sRaw, eRaw)));
    out.push({ start, end, subject });
    if (out.length >= 100) break;
  }
  out.sort((a, b) => a.start - b.start || a.end - b.end);
  return out;
}

function normalizeExplanationsMap(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isPlainObject(raw)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (!/^\d{1,4}:[A-E]$/.test(k)) continue;
    const num = parseInt(k.split(":")[0]!, 10);
    if (num < 1 || num > 1000) continue;
    if (typeof v !== "string") continue;
    const trimmed = v.slice(0, 4000);
    if (!trimmed.trim()) continue;
    out[k] = trimmed;
    count++;
    if (count >= 1000) break;
  }
  return out;
}

function normalizeAnswerSheet(raw: unknown, preserveUpdatedAt = false): AnswerSheet | null {
  if (!isPlainObject(raw)) return null;
  const modeRaw = raw.mode;
  const mode: AnswerSheet["mode"] =
    modeRaw === "abcd" || modeRaw === "ce" || modeRaw === "abcde" ? modeRaw : "abcde";
  const startRaw = typeof raw.startNum === "number" ? Math.round(raw.startNum) : 1;
  const startNum = Math.max(1, Math.min(1000, Number.isFinite(startRaw) ? startRaw : 1));
  const totalRaw = typeof raw.total === "number" ? Math.round(raw.total) : 60;
  const total = Math.max(1, Math.min(300, Number.isFinite(totalRaw) ? totalRaw : 60));
  const penaltyRaw = typeof raw.penalty === "number" ? raw.penalty : 0;
  const penalty = Math.max(0, Math.min(5, Number.isFinite(penaltyRaw) ? penaltyRaw : 0));
  const showResults = Boolean(raw.showResults);
  const rawUpdatedAt = typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) && raw.updatedAt > 0
    ? Math.round(raw.updatedAt)
    : Date.now();
  return {
    mode,
    startNum,
    total,
    penalty,
    responses: normalizeAnswerMap(raw.responses, false),
    key: normalizeAnswerMap(raw.key, true),
    responseTimestamps: normalizeTimestampsMap(raw.responseTimestamps),
    explanations: normalizeExplanationsMap(raw.explanations),
    tags: normalizeSubjectTags(raw.tags),
    showResults,
    updatedAt: preserveUpdatedAt ? rawUpdatedAt : Date.now(),
  };
}

interface MappedAnswerKey {
  mode: "abcde" | "abcd" | "ce";
  startNum: number;
  total: number;
  penalty: number;
  key: Record<string, string>;
  source: string;
  section: string;
  method: "pdftotext" | "tesseract-ocr";
  updatedAt: number;
}

let answerKeysStore: Record<string, MappedAnswerKey> = (() => {
  const raw = readJsonFile<Record<string, unknown>>(ANSWER_KEYS_FILE, {});
  const out: Record<string, MappedAnswerKey> = {};
  if (isPlainObject(raw)) {
    for (const [k, v] of Object.entries(raw)) {
      if (!isPlainObject(v) || !isPlainObject(v.key)) continue;
      const mode: AnswerSheet["mode"] =
        v.mode === "abcd" || v.mode === "ce" || v.mode === "abcde" ? v.mode : "abcde";
      const startNum = typeof v.startNum === "number" ? Math.max(1, Math.min(1000, Math.round(v.startNum))) : 1;
      const total = typeof v.total === "number" ? Math.max(1, Math.min(300, Math.round(v.total))) : 60;
      const penalty = typeof v.penalty === "number" && Number.isFinite(v.penalty) ? Math.max(0, Math.min(5, v.penalty)) : 0;
      out[k] = {
        mode,
        startNum,
        total,
        penalty,
        key: normalizeAnswerMap(v.key, true),
        source: typeof v.source === "string" ? v.source : "",
        section: typeof v.section === "string" ? v.section : "",
        method: v.method === "tesseract-ocr" ? "tesseract-ocr" : "pdftotext",
        updatedAt: typeof v.updatedAt === "number" ? v.updatedAt : 0,
      };
    }
  }
  return out;
})();

function getUserAppState(userId: number): JsonObj {
  const saved = appDb.getUserState(userId);
  if (!saved) return { ...DEFAULT_APP_STATE };
  const merged = deepMerge(DEFAULT_APP_STATE, saved);
  delete merged.unsyncedDocs;
  return merged;
}

function getUserAnswerSheet(userId: number, docKey: string): AnswerSheet | null {
  const raw = appDb.getUserAnswerRaw(userId, docKey);
  return raw ? normalizeAnswerSheet(raw, true) : null;
}

function buildMergedAnswerSheet(userId: number, docKey: string): {
  sheet: AnswerSheet | null;
  mappedKey: Omit<MappedAnswerKey, "key" | "updatedAt"> | null;
} {
  const existing = getUserAnswerSheet(userId, docKey);
  const mapped = answerKeysStore[docKey] ?? null;
  const mappedKey = mapped
    ? {
        mode: mapped.mode,
        startNum: mapped.startNum,
        total: mapped.total,
        penalty: mapped.penalty,
        source: mapped.source,
        section: mapped.section,
        method: mapped.method,
      }
    : null;

  if (!mapped) {
    return { sheet: existing, mappedKey: null };
  }
  if (!existing) {
    return {
      sheet: {
        mode: mapped.mode,
        startNum: mapped.startNum,
        total: mapped.total,
        penalty: mapped.penalty,
        responses: {},
        key: { ...mapped.key },
        responseTimestamps: {},
        explanations: {},
        tags: [],
        showResults: false,
        updatedAt: 0,
      },
      mappedKey,
    };
  }
  if (Object.keys(existing.key).length === 0) {
    return {
      sheet: {
        ...existing,
        mode: Object.keys(existing.responses).length === 0 ? mapped.mode : existing.mode,
        startNum: Object.keys(existing.responses).length === 0 ? mapped.startNum : existing.startNum,
        total: Object.keys(existing.responses).length === 0 ? mapped.total : Math.max(existing.total, mapped.total),
        penalty: Object.keys(existing.responses).length === 0 ? mapped.penalty : existing.penalty,
        key: { ...mapped.key },
      },
      mappedKey,
    };
  }
  return { sheet: existing, mappedKey };
}

let explanationsStore: Record<string, Record<string, unknown>> = {};
let explanationsMtimeMs = 0;

function getExplanationsStore(): Record<string, Record<string, unknown>> {
  try {
    if (!existsSync(EXPLANATIONS_FILE)) {
      explanationsStore = {};
      explanationsMtimeMs = 0;
      return explanationsStore;
    }
    const st = statSync(EXPLANATIONS_FILE);
    if (st.mtimeMs !== explanationsMtimeMs) {
      const parsed = readJsonFile<Record<string, Record<string, unknown>>>(EXPLANATIONS_FILE, {});
      explanationsStore = isPlainObject(parsed) ? parsed : {};
      explanationsMtimeMs = st.mtimeMs;
    }
  } catch {}
  return explanationsStore;
}

function getAuthToken(req: Request): string {
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return parseSessionCookie(req.headers.get("cookie"));
}

function getAuthenticatedUser(req: Request): PublicUser | null {
  const token = getAuthToken(req);
  if (!token) return null;
  return appDb.getSessionUser(token);
}

function unauthorizedResponse(): Response {
  return Response.json({ error: "Não autenticado" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}

const KNOWN_BANCAS: Array<[RegExp, string]> = [
  [/\bcebraspe\b|\bcespe\b/i, "Cebraspe"],
  [/\bfgv\b/i, "FGV"],
  [/\bfcc\b/i, "FCC"],
  [/\bcesgranrio\b/i, "Cesgranrio"],
  [/\bquadrix\b/i, "Quadrix"],
  [/\bconsulplan\b/i, "Consulplan"],
  [/\bavalia\b/i, "Avalia"],
  [/\bvunesp\b/i, "Vunesp"],
  [/\bibfc\b/i, "IBFC"],
  [/\baocp\b/i, "AOCP"],
  [/\bidecan\b/i, "IDECAN"],
];

function parseExamMeta(folder: string, filename: string): { exam: string; year: string; banca: string } {
  const topFolder = (folder || "").split("/")[0] || "";
  const source = topFolder || filename.replace(/\.pdf$/i, "");
  const clean = source.replace(/^\d+_/, "").trim();

  const yearMatch = clean.match(/(?:^|[_A-Za-z])(20\d{2})(?:$|[^0-9])/);
  const year = yearMatch ? yearMatch[1]! : "—";

  let banca = "";
  for (const [re, label] of KNOWN_BANCAS) {
    if (re.test(clean.replace(/_/g, " "))) {
      banca = label;
      break;
    }
  }
  if (!banca && /cnu/i.test(clean)) banca = "CNU";
  if (!banca) banca = "Outra";

  let examPart = clean;
  if (yearMatch) {
    const idx = clean.indexOf(yearMatch[1]!);
    if (idx > 0) examPart = clean.slice(0, idx);
  }
  examPart = examPart
    .replace(/_?(?:cnu|fgv|cebraspe|cespe|fcc|cesgranrio|quadrix|consulplan|avalia|vunesp|ibfc|aocp|idecan)_?/gi, " ")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    exam: examPart || clean.replace(/[_]+/g, " ").trim() || "Geral",
    year,
    banca,
  };
}

function resolveQuestionSubject(tags: AnswerSubjectTag[], q: number): string {
  for (let i = tags.length - 1; i >= 0; i--) {
    const t = tags[i]!;
    if (q >= t.start && q <= t.end) return t.subject;
  }
  return "Sem matéria";
}

function allowedForMode(mode: AnswerSheet["mode"]): Set<string> {
  if (mode === "ce") return new Set(["C", "E"]);
  if (mode === "abcd") return new Set(["A", "B", "C", "D"]);
  return new Set(["A", "B", "C", "D", "E"]);
}

async function buildAnalyticsPayload(userId: number) {
  const catalog = await buildCatalog();
  const byUrl = new Map<string, PdfDocEntry>();
  for (const f of catalog.files) byUrl.set(f.url, f);
  const userAnswersRaw = appDb.getAllUserAnswersRaw(userId);
  const allDocKeys = new Set<string>([...Object.keys(userAnswersRaw), ...Object.keys(answerKeysStore)]);

  const items: Array<{
    docKey: string;
    title: string;
    folder: string;
    exam: string;
    year: string;
    banca: string;
    mode: AnswerSheet["mode"];
    q: number;
    subject: string;
    response: string | null;
    answer: string | null;
    status: "hit" | "miss" | "blank" | "nullified" | "ungraded";
    penalty: number;
    netValue: number;
    ts: number;
  }> = [];

  const sheets: Array<{
    docKey: string;
    id: string;
    title: string;
    folder: string;
    exam: string;
    year: string;
    banca: string;
    mode: AnswerSheet["mode"];
    startNum: number;
    total: number;
    penalty: number;
    answered: number;
    keyed: number;
    hits: number;
    misses: number;
    blank: number;
    nullified: number;
    pct: number;
    net: number;
    updatedAt: number;
    tags: AnswerSubjectTag[];
  }> = [];

  const bancasSet = new Set<string>();
  const yearsSet = new Set<string>();
  const examsSet = new Set<string>();
  const subjectsSet = new Set<string>();

  for (const docKey of allDocKeys) {
    const merged = buildMergedAnswerSheet(userId, docKey).sheet;
    if (!merged) continue;
    const sheet = merged;
    const file = byUrl.get(docKey);
    const decodedPath = (() => {
      try {
        return decodeURIComponent(docKey.replace(/^\/pdfs\//, ""));
      } catch {
        return docKey;
      }
    })();
    const parts = decodedPath.split("/").filter(Boolean);
    const fallbackName = parts.pop() || "documento.pdf";
    const fallbackFolder = parts.join("/");
    const folder = file?.folder ?? fallbackFolder;
    const title = file?.title ?? prettifyTitle(fallbackName);
    const { exam, year, banca } = parseExamMeta(folder, file?.name ?? fallbackName);
    const allowed = allowedForMode(sheet.mode);
    const end = sheet.startNum + sheet.total - 1;

    let answered = 0;
    let keyed = 0;
    let hits = 0;
    let misses = 0;
    let blank = 0;
    let nullified = 0;
    let hasItems = false;

    for (let q = sheet.startNum; q <= end; q++) {
      const k = String(q);
      const rawResp = sheet.responses[k];
      const resp = rawResp && allowed.has(rawResp) ? rawResp : null;
      const rawKey = sheet.key[k];
      const ans = rawKey && (allowed.has(rawKey) || rawKey === "X") ? rawKey : null;

      if (!resp && !ans) continue;
      hasItems = true;
      if (resp) answered++;

      let status: "hit" | "miss" | "blank" | "nullified" | "ungraded";
      let netValue = 0;
      if (!ans) {
        status = "ungraded";
      } else {
        keyed++;
        if (ans === "X") {
          status = "nullified";
          nullified++;
        } else if (!resp) {
          status = "blank";
          blank++;
        } else if (resp === ans) {
          status = "hit";
          hits++;
          netValue = 1;
        } else {
          status = "miss";
          misses++;
          netValue = -sheet.penalty;
        }
      }

      const subject = resolveQuestionSubject(sheet.tags, q);
      const ts = sheet.responseTimestamps[k] || sheet.updatedAt || 0;
      items.push({
        docKey,
        title,
        folder,
        exam,
        year,
        banca,
        mode: sheet.mode,
        q,
        subject,
        response: resp,
        answer: ans,
        status,
        penalty: sheet.penalty,
        netValue,
        ts,
      });
      subjectsSet.add(subject);
    }

    if (!hasItems && Object.keys(sheet.responses).length === 0 && Object.keys(sheet.key).length === 0) {
      continue;
    }

    const gradable = keyed - nullified;
    const pct = gradable > 0 ? (hits / gradable) * 100 : 0;
    const net = hits - misses * sheet.penalty;
    bancasSet.add(banca);
    yearsSet.add(year);
    examsSet.add(exam);

    sheets.push({
      docKey,
      id: file?.id ?? decodedPath,
      title,
      folder,
      exam,
      year,
      banca,
      mode: sheet.mode,
      startNum: sheet.startNum,
      total: sheet.total,
      penalty: sheet.penalty,
      answered,
      keyed,
      hits,
      misses,
      blank,
      nullified,
      pct,
      net,
      updatedAt: sheet.updatedAt,
      tags: sheet.tags,
    });
  }

  sheets.sort((a, b) => b.updatedAt - a.updatedAt || a.title.localeCompare(b.title, "pt-BR"));
  items.sort((a, b) => b.ts - a.ts || a.title.localeCompare(b.title, "pt-BR") || a.q - b.q);

  return {
    generatedAt: Date.now(),
    items,
    sheets,
    facets: {
      bancas: [...bancasSet].sort((a, b) => a.localeCompare(b, "pt-BR")),
      years: [...yearsSet].sort((a, b) => b.localeCompare(a)),
      exams: [...examsSet].sort((a, b) => a.localeCompare(b, "pt-BR")),
      subjects: [...subjectsSet].sort((a, b) => a.localeCompare(b, "pt-BR")),
      docs: sheets.map((s) => ({ docKey: s.docKey, title: s.title, exam: s.exam, banca: s.banca, year: s.year })),
    },
  };
}

interface SseClient {
  controller: ReadableStreamDefaultController<Uint8Array>;
  closed: boolean;
  userId: number;
  role: "admin" | "user";
}
const sseClients = new Set<SseClient>();
const encoder = new TextEncoder();

function broadcastEvent(event: string, payload: unknown, targetUserId?: number, onlyAdmins = false) {
  const msg = encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  for (const client of sseClients) {
    if (client.closed) {
      sseClients.delete(client);
      continue;
    }
    if (typeof targetUserId === "number" && client.userId !== targetUserId) continue;
    if (onlyAdmins && client.role !== "admin") continue;
    try {
      client.controller.enqueue(msg);
    } catch {
      client.closed = true;
      sseClients.delete(client);
    }
  }
}

// Rate limiter for internal access-request messages (no email, anti-spam)
const MSG_WINDOW_MS = 15 * 60 * 1000;
const MSG_MAX_PER_IP = 3;
const MSG_MAX_GLOBAL = 20;
const MSG_MAX_PENDING_DB = 100;
const msgHitsByIp = new Map<string, number[]>();
let msgHitsGlobal: number[] = [];

function checkMessageRateLimit(ip: string): { ok: boolean; error?: string } {
  const now = Date.now();
  const cutoff = now - MSG_WINDOW_MS;

  msgHitsGlobal = msgHitsGlobal.filter((t) => t > cutoff);
  if (msgHitsGlobal.length >= MSG_MAX_GLOBAL) {
    return { ok: false, error: "Limite temporário de mensagens atingido. Tente novamente mais tarde." };
  }

  const key = ip || "unknown";
  const prev = (msgHitsByIp.get(key) || []).filter((t) => t > cutoff);
  if (prev.length >= MSG_MAX_PER_IP) {
    return { ok: false, error: "Muitas mensagens enviadas recentemente. Aguarde alguns minutos." };
  }

  if (appDb.countPendingMessages() >= MSG_MAX_PENDING_DB) {
    return { ok: false, error: "Caixa de entrada cheia no momento. Aguarde atendimento do administrador." };
  }

  prev.push(now);
  msgHitsByIp.set(key, prev);
  msgHitsGlobal.push(now);
  return { ok: true };
}

function getClientIp(req: Request, serverInstance?: ReturnType<typeof startServer>): string {
  try {
    const addr = serverInstance?.requestIP(req);
    if (addr?.address) return addr.address;
  } catch {}
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, () => {
    try { appDb.close(); } catch {}
    process.exit(0);
  });
}

interface PdfDocEntry {
  id: string;
  name: string;
  title: string;
  folder: string;
  sizeBytes: number;
  modifiedAt: number;
  url: string;
  unsynced?: boolean;
}

function prettifyTitle(filename: string): string {
  return filename
    .replace(/\.pdf$/i, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim() || filename;
}

function sanitizeSegment(raw: string): string {
  const cleaned = raw
    .replace(/[/\\:*?"<>|\x00-\x1f]/g, "_")
    .replace(/\.\.+/g, ".")
    .trim();
  return cleaned;
}

function sanitizeFilename(raw: string): string {
  const base = path.basename(raw || "documento.pdf");
  const cleaned = sanitizeSegment(base) || "documento.pdf";
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

function sanitizeFolder(raw: string): string {
  if (!raw) return "";
  return raw
    .split(/[/\\]+/)
    .map((s) => sanitizeSegment(s))
    .filter((s) => s && s !== "." && s !== "..")
    .join("/");
}

function pickUniquePath(dir: string, filename: string): { fullPath: string; finalName: string } {
  const ext = ".pdf";
  const stem = filename.slice(0, -ext.length);
  let candidate = filename;
  let fullPath = path.join(dir, candidate);
  let counter = 2;
  while (existsSync(fullPath)) {
    candidate = `${stem} (${counter})${ext}`;
    fullPath = path.join(dir, candidate);
    counter++;
  }
  return { fullPath, finalName: candidate };
}

function encodeUrlPath(relPosix: string): string {
  return "/pdfs/" + relPosix.split("/").map((seg) => encodeURIComponent(seg)).join("/");
}

async function scanPdfs(dir: string, relPrefix: string, out: PdfDocEntry[]) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      await scanPdfs(full, rel, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".pdf")) {
      const info = await stat(full);
      out.push({
        id: rel,
        name: entry.name,
        title: prettifyTitle(entry.name),
        folder: relPrefix,
        sizeBytes: info.size,
        modifiedAt: Math.round(info.mtimeMs),
        url: encodeUrlPath(rel),
      });
    }
  }
}

async function buildCatalog(): Promise<{ root: string; totalFiles: number; totalBytes: number; files: PdfDocEntry[] }> {
  if (!existsSync(PDF_ROOT)) {
    return { root: PDF_ROOT, totalFiles: 0, totalBytes: 0, files: [] };
  }
  const files: PdfDocEntry[] = [];
  await scanPdfs(PDF_ROOT, "", files);
  files.sort((a, b) => b.modifiedAt - a.modifiedAt || a.name.localeCompare(b.name, "pt-BR"));
  const unsyncedList = new Set(appDb.getUnsyncedDocs());
  const expStore = getExplanationsStore();
  let unsyncedChanged = false;
  for (const f of files) {
    if (!unsyncedList.has(f.url)) continue;
    const hasKey = Boolean(answerKeysStore[f.url]);
    const expItems = expStore[f.url];
    const hasExp = isPlainObject(expItems) && Object.keys(expItems).length > 0;
    if (hasKey && hasExp) {
      unsyncedList.delete(f.url);
      unsyncedChanged = true;
    } else {
      f.unsynced = true;
    }
  }
  if (unsyncedChanged) {
    appDb.setUnsyncedDocs([...unsyncedList]);
  }
  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);
  return { root: PDF_ROOT, totalFiles: files.length, totalBytes, files };
}

function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html": return "text/html; charset=utf-8";
    case ".css": return "text/css; charset=utf-8";
    case ".js":
    case ".mjs": return "application/javascript; charset=utf-8";
    case ".json": return "application/json; charset=utf-8";
    case ".webmanifest": return "application/manifest+json; charset=utf-8";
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
  let decoded: string[];
  try {
    decoded = relativeParts.map((p) => decodeURIComponent(p));
  } catch {
    return null;
  }
  if (decoded.some((seg) => !seg || seg === "." || seg === ".." || seg.includes("/") || seg.includes("\\"))) {
    return null;
  }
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

function resolveAsset(prefix: "/public" | "/vendor/pdfjs", diskBase: string, parts: string[]): string | null {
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

async function handleUploadPdf(req: Request): Promise<Response> {
  try {
    const ct = req.headers.get("content-type") || "";
    let rawName = "documento.pdf";
    let rawFolder = "";
    let data: Uint8Array;

    if (ct.includes("multipart/form-data")) {
      const form = await req.formData();
      const fileField = form.get("file");
      if (!(fileField instanceof File)) {
        return Response.json({ error: "Campo 'file' obrigatório." }, { status: 400 });
      }
      rawName = fileField.name || rawName;
      const folderField = form.get("folder");
      if (typeof folderField === "string") rawFolder = folderField;
      data = new Uint8Array(await fileField.arrayBuffer());
    } else {
      const hdrName = req.headers.get("x-filename");
      if (hdrName) {
        try { rawName = decodeURIComponent(hdrName); } catch { rawName = hdrName; }
      }
      const hdrFolder = req.headers.get("x-folder");
      if (hdrFolder) {
        try { rawFolder = decodeURIComponent(hdrFolder); } catch { rawFolder = hdrFolder; }
      }
      data = new Uint8Array(await req.arrayBuffer());
    }

    if (data.byteLength < 5) {
      return Response.json({ error: "Arquivo vazio ou inválido." }, { status: 400 });
    }
    const header = new TextDecoder().decode(data.subarray(0, 5));
    if (header !== "%PDF-") {
      return Response.json({ error: "O arquivo enviado não é um PDF válido." }, { status: 400 });
    }

    const folder = sanitizeFolder(rawFolder);
    const filename = sanitizeFilename(rawName);
    const targetDir = folder ? path.join(PDF_ROOT, folder) : PDF_ROOT;
    mkdirSync(targetDir, { recursive: true });

    const { fullPath, finalName } = pickUniquePath(targetDir, filename);
    const tmpPath = `${fullPath}.tmp-${process.pid}-${Date.now()}`;
    await Bun.write(tmpPath, data);
    renameSync(tmpPath, fullPath);

    const info = await stat(fullPath);
    const rel = folder ? `${folder}/${finalName}` : finalName;
    const doc: PdfDocEntry = {
      id: rel,
      name: finalName,
      title: prettifyTitle(finalName),
      folder,
      sizeBytes: info.size,
      modifiedAt: Math.round(info.mtimeMs),
      url: encodeUrlPath(rel),
      unsynced: true,
    };

    const prevUnsynced = appDb.getUnsyncedDocs();
    if (!prevUnsynced.includes(doc.url)) {
      appDb.setUnsyncedDocs([...prevUnsynced, doc.url]);
    }

    const catalog = await buildCatalog();
    broadcastEvent("catalog", { action: "added", file: doc });
    console.log(`[library] PDF adicionado: ${rel} (${data.byteLength} bytes)`);
    return Response.json({ file: doc, catalog }, { status: 201 });
  } catch (err) {
    console.warn("[library] Erro no upload:", err);
    return Response.json({ error: "Falha ao salvar PDF." }, { status: 500 });
  }
}

async function handleDeletePdf(relParts: string[]): Promise<Response> {
  const target = safeResolve(PDF_ROOT, relParts);
  if (!target) return new Response("Forbidden", { status: 403 });
  if (!existsSync(target)) {
    return Response.json({ error: "PDF não encontrado." }, { status: 404 });
  }
  const relPosix = relParts.map((p) => decodeURIComponent(p)).join("/");
  const docUrl = encodeUrlPath(relPosix);

  rmSync(target, { force: true });
  appDb.deleteDocDrawingsAllUsers(docUrl);
  appDb.deleteDocAnswersAllUsers(docUrl);
  const curUnsynced = appDb.getUnsyncedDocs();
  if (curUnsynced.includes(docUrl)) {
    appDb.setUnsyncedDocs(curUnsynced.filter((u) => u !== docUrl));
  }
  const affectedUsers = appDb.removeDocFromAllUserStates(docUrl);
  for (const uid of affectedUsers) {
    const st = getUserAppState(uid);
    broadcastEvent("state", { state: st, patch: { primaryDoc: st.primaryDoc, secondaryDoc: st.secondaryDoc }, clientId: "" }, uid);
  }

  broadcastEvent("catalog", { action: "deleted", url: docUrl });
  console.log(`[library] PDF removido: ${relPosix}`);
  return Response.json({ ok: true, url: docUrl });
}

const preferredHost = process.env.HOST?.trim() || "0.0.0.0";
const preferredPort = Number(process.env.PORT || 3737);

function startServer(port: number) {
  const serverInstance = Bun.serve({
    port,
    hostname: preferredHost,
    idleTimeout: 0,
    maxRequestBodySize: 256 * 1024 * 1024, // 256 MB PDF uploads
    async fetch(req) {
      const url = new URL(req.url);
      const pathname = url.pathname;

      if (pathname === "/api/health") {
        return Response.json({ ok: true, pdfRoot: PDF_ROOT, stateDir: STATE_DIR, db: appDb.filePath });
      }

      // --- Authentication endpoints (manual CLI provisioning only; no public signup) ---
      if (pathname === "/api/auth/me" && req.method === "GET") {
        const user = getAuthenticatedUser(req);
        const pendingMessages = user?.role === "admin" ? appDb.countPendingMessages() : 0;
        return Response.json(
          { authenticated: Boolean(user), user, pendingMessages },
          { headers: { "Cache-Control": "no-store" } },
        );
      }

      if (pathname === "/api/auth/register") {
        return Response.json(
          { error: "Cadastro público desabilitado. Solicite acesso ao administrador." },
          { status: 403, headers: { "Cache-Control": "no-store" } },
        );
      }

      if (pathname === "/api/messages" && req.method === "POST") {
        const contentLen = Number(req.headers.get("content-length") || 0);
        if (contentLen > 4096) {
          return Response.json({ error: "Payload muito grande." }, { status: 413 });
        }
        const rawText = await req.text();
        if (rawText.length > 4096) {
          return Response.json({ error: "Payload muito grande." }, { status: 413 });
        }
        let body: unknown;
        try {
          body = JSON.parse(rawText);
        } catch {
          return Response.json({ error: "JSON inválido." }, { status: 400 });
        }
        if (!isPlainObject(body)) {
          return Response.json({ error: "Requisição inválida." }, { status: 400 });
        }
        // Honeypot field: silently pretend success if filled by bots
        if (typeof body.website === "string" && body.website.trim().length > 0) {
          return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
        }

        const ip = getClientIp(req, serverInstance);
        const rl = checkMessageRateLimit(ip);
        if (!rl.ok) {
          return Response.json({ error: rl.error }, { status: 429, headers: { "Cache-Control": "no-store" } });
        }

        try {
          const saved = appDb.createAccessMessage({
            senderName: typeof body.senderName === "string" ? body.senderName : "",
            desiredUsername: typeof body.desiredUsername === "string" ? body.desiredUsername : "",
            message: typeof body.message === "string" ? body.message : "",
            clientIp: ip,
            userAgent: req.headers.get("user-agent") || "",
          });
          console.log(`[messages] Nova solicitação #${saved.id} de '${saved.senderName}' [IP: ${ip}]`);
          broadcastEvent(
            "admin_message",
            { id: saved.id, pendingCount: appDb.countPendingMessages() },
            undefined,
            true,
          );
          return Response.json(
            { ok: true, id: saved.id },
            { status: 201, headers: { "Cache-Control": "no-store" } },
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : "Erro ao registrar mensagem.";
          return Response.json({ error: message }, { status: 400, headers: { "Cache-Control": "no-store" } });
        }
      }

      if (pathname === "/api/auth/login" && req.method === "POST") {
        let body: unknown;
        try {
          body = await req.json();
        } catch {
          return Response.json({ error: "JSON inválido." }, { status: 400 });
        }
        if (!isPlainObject(body)) return Response.json({ error: "Requisição inválida." }, { status: 400 });
        const username = typeof body.username === "string" ? body.username : "";
        const password = typeof body.password === "string" ? body.password : "";
        const user = await appDb.authenticateUser(username, password);
        if (!user) {
          return Response.json({ error: "Usuário ou senha inválidos." }, { status: 401 });
        }
        const session = appDb.createSession(user.id, req.headers.get("user-agent") || "");
        console.log(`[auth] Login: ${user.username} (id=${user.id})`);
        return Response.json(
          { ok: true, user, token: session.token },
          {
            headers: {
              "Set-Cookie": buildSessionCookieHeader(session.token),
              "Cache-Control": "no-store",
            },
          },
        );
      }

      if (pathname === "/api/auth/logout" && req.method === "POST") {
        const token = getAuthToken(req);
        if (token) appDb.deleteSession(token);
        return Response.json(
          { ok: true },
          {
            headers: {
              "Set-Cookie": buildClearSessionCookieHeader(),
              "Cache-Control": "no-store",
            },
          },
        );
      }

      // --- Protected API & PDF routes ---
      if (pathname.startsWith("/api/") || pathname.startsWith("/pdfs/")) {
        const user = getAuthenticatedUser(req);
        if (!user) return unauthorizedResponse();

        if (pathname === "/api/auth/change-password" && req.method === "POST") {
          let body: unknown;
          try {
            body = await req.json();
          } catch {
            return Response.json({ error: "JSON inválido." }, { status: 400 });
          }
          if (!isPlainObject(body)) {
            return Response.json({ error: "Requisição inválida." }, { status: 400 });
          }
          const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
          const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
          if (!currentPassword || !newPassword) {
            return Response.json({ error: "Informe a senha atual e a nova senha." }, { status: 400 });
          }
          if (newPassword.length < 4 || newPassword.length > 128) {
            return Response.json({ error: "A nova senha deve ter entre 4 e 128 caracteres." }, { status: 400 });
          }
          if (newPassword === currentPassword) {
            return Response.json({ error: "A nova senha deve ser diferente da senha atual." }, { status: 400 });
          }
          const verified = await appDb.authenticateUser(user.username, currentPassword);
          if (!verified) {
            return Response.json({ error: "Senha atual incorreta." }, { status: 401 });
          }
          const activeToken = getAuthToken(req);
          await appDb.updateUserPassword(user.username, newPassword, activeToken);
          console.log(`[auth] Senha alterada pelo próprio usuário: ${user.username} (id=${user.id})`);
          return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname === "/api/catalog" && req.method === "GET") {
          const catalog = await buildCatalog();
          return Response.json(catalog, { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname === "/api/pdfs" && req.method === "POST") {
          return handleUploadPdf(req);
        }

        if (pathname.startsWith("/api/pdfs/") && req.method === "DELETE") {
          const parts = pathname.slice("/api/pdfs/".length).split("/").filter(Boolean);
          return handleDeletePdf(parts);
        }

        if (pathname === "/api/events") {
          let clientRef: SseClient | null = null;
          let pingTimer: ReturnType<typeof setInterval> | null = null;
          const userStateNow = getUserAppState(user.id);
          const stream = new ReadableStream<Uint8Array>({
            start(controller) {
              clientRef = { controller, closed: false, userId: user.id, role: user.role };
              sseClients.add(clientRef);
              console.log(`[sync] SSE conectado: ${user.username} (${sseClients.size} conexão(ões))`);
              controller.enqueue(encoder.encode(`event: connected\ndata: ${JSON.stringify({ updatedAt: userStateNow.updatedAt, userId: user.id })}\n\n`));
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
          return Response.json(getUserAppState(user.id), { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname === "/api/state" && (req.method === "PATCH" || req.method === "POST")) {
          let body: unknown;
          try {
            body = await req.json();
          } catch {
            return new Response("Invalid JSON", { status: 400 });
          }
          if (!isPlainObject(body)) return new Response("Invalid body", { status: 400 });
          const rawPatch = isPlainObject(body.patch) ? body.patch : body;
          const patch = { ...rawPatch };
          delete patch.unsyncedDocs;
          const clientId = typeof body.clientId === "string" ? body.clientId : "";
          const nextState = deepMerge(getUserAppState(user.id), patch);
          const now = Date.now();
          nextState.updatedAt = now;
          appDb.saveUserState(user.id, nextState, now);
          broadcastEvent("state", { state: nextState, patch, clientId }, user.id);
          return Response.json(nextState, { headers: { "Cache-Control": "no-store" } });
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
            const strokes = appDb.getUserDrawings(user.id, docKey);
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
            appDb.saveUserDrawings(user.id, docKey, body.strokes);
            console.log(`[sync] PUT drawings [${user.username}] ${docKey}: ${body.strokes.length} traço(s)`);
            broadcastEvent("drawings", { docKey, strokes: body.strokes, clientId }, user.id);
            return Response.json({ ok: true, count: body.strokes.length }, { headers: { "Cache-Control": "no-store" } });
          }
        }

        if (pathname === "/api/analytics" && req.method === "GET") {
          const analytics = await buildAnalyticsPayload(user.id);
          return Response.json(analytics, { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname === "/api/explanations" && req.method === "GET") {
          const store = getExplanationsStore();
          const docs = Object.entries(store).map(([docUrl, items]) => ({
            docUrl,
            count: isPlainObject(items) ? Object.keys(items).length : 0,
          }));
          const totalQuestions = docs.reduce((s, d) => s + d.count, 0);
          return Response.json({ docs: docs.length, totalQuestions, items: docs }, { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname.startsWith("/api/explanations/") && req.method === "GET") {
          let docKey: string;
          try {
            docKey = decodeURIComponent(pathname.slice("/api/explanations/".length));
          } catch {
            return new Response("Bad Request", { status: 400 });
          }
          if (!docKey) return new Response("Bad Request", { status: 400 });
          const store = getExplanationsStore();
          const items = isPlainObject(store[docKey]) ? store[docKey] : {};
          return Response.json({ docKey, items }, { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname === "/api/answer-keys" && req.method === "GET") {
          const summary = Object.entries(answerKeysStore).map(([docUrl, v]) => ({
            docUrl,
            mode: v.mode,
            startNum: v.startNum,
            total: v.total,
            penalty: v.penalty,
            source: v.source,
            section: v.section,
            method: v.method,
          }));
          return Response.json({ count: summary.length, keys: summary }, { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname.startsWith("/api/answers/")) {
          let docKey: string;
          try {
            docKey = decodeURIComponent(pathname.slice("/api/answers/".length));
          } catch {
            return new Response("Bad Request", { status: 400 });
          }
          if (!docKey) return new Response("Bad Request", { status: 400 });

          if (req.method === "GET") {
            const { sheet, mappedKey } = buildMergedAnswerSheet(user.id, docKey);
            return Response.json({ docKey, sheet, mappedKey }, { headers: { "Cache-Control": "no-store" } });
          }

          if (req.method === "PUT" || req.method === "POST") {
            let body: unknown;
            try {
              body = await req.json();
            } catch {
              return new Response("Invalid JSON", { status: 400 });
            }
            if (!isPlainObject(body)) {
              return new Response("Invalid body", { status: 400 });
            }
            const clientId = typeof body.clientId === "string" ? body.clientId : "";
            if (body.sheet === null) {
              appDb.saveUserAnswer(user.id, docKey, null);
              broadcastEvent("answers", { docKey, sheet: null, clientId }, user.id);
              return Response.json({ ok: true, sheet: null }, { headers: { "Cache-Control": "no-store" } });
            }
            const normalized = normalizeAnswerSheet(body.sheet);
            if (!normalized) {
              return new Response("Invalid sheet", { status: 400 });
            }
            const mapped = answerKeysStore[docKey];
            if (mapped && Object.keys(normalized.key).length === 0 && body.clearKey !== true) {
              normalized.key = { ...mapped.key };
              if (Object.keys(normalized.responses).length === 0) {
                normalized.mode = mapped.mode;
                normalized.startNum = mapped.startNum;
                normalized.total = mapped.total;
                normalized.penalty = mapped.penalty;
              } else {
                normalized.total = Math.max(normalized.total, mapped.total);
              }
            }
            appDb.saveUserAnswer(user.id, docKey, normalized, normalized.updatedAt);
            broadcastEvent("answers", { docKey, sheet: normalized, clientId }, user.id);
            return Response.json({ ok: true, sheet: normalized }, { headers: { "Cache-Control": "no-store" } });
          }
        }

        if (pathname === "/api/admin/messages" && req.method === "GET") {
          if (user.role !== "admin") {
            return Response.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
          }
          const messages = appDb.listAccessMessages(100);
          const pendingCount = appDb.countPendingMessages();
          return Response.json({ count: messages.length, pendingCount, messages }, { headers: { "Cache-Control": "no-store" } });
        }

        if (pathname.startsWith("/api/admin/messages/")) {
          if (user.role !== "admin") {
            return Response.json({ error: "Acesso restrito ao administrador." }, { status: 403 });
          }
          const id = Number(pathname.slice("/api/admin/messages/".length));
          if (!Number.isInteger(id) || id <= 0) {
            return Response.json({ error: "ID inválido." }, { status: 400 });
          }
          if (req.method === "PATCH") {
            let body: unknown;
            try { body = await req.json(); } catch { return Response.json({ error: "JSON inválido." }, { status: 400 }); }
            const statusRaw = isPlainObject(body) ? body.status : "";
            const status = statusRaw === "read" || statusRaw === "resolved" || statusRaw === "pending" ? statusRaw : null;
            if (!status) return Response.json({ error: "Status inválido." }, { status: 400 });
            const ok = appDb.updateAccessMessageStatus(id, status);
            if (!ok) return Response.json({ error: "Mensagem não encontrada." }, { status: 404 });
            return Response.json({ ok: true, pendingCount: appDb.countPendingMessages() }, { headers: { "Cache-Control": "no-store" } });
          }
          if (req.method === "DELETE") {
            const ok = appDb.deleteAccessMessage(id);
            if (!ok) return Response.json({ error: "Mensagem não encontrada." }, { status: 404 });
            return Response.json({ ok: true, pendingCount: appDb.countPendingMessages() }, { headers: { "Cache-Control": "no-store" } });
          }
        }

        if (pathname.startsWith("/pdfs/")) {
          const parts = pathname.slice("/pdfs/".length).split("/").filter(Boolean);
          const target = safeResolve(PDF_ROOT, parts);
          if (!target) return new Response("Forbidden", { status: 403 });
          return serveFileWithRanges(req, target);
        }

        return new Response("Not Found", { status: 404 });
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
  return serverInstance;
}

function installSelf() {
  if (isRunningFromBunCli()) {
    console.error("Execute --install a partir do executável compilado (ex.: dist/pdf-viewer ou dist/pdf-viewer.exe).");
    process.exit(1);
  }

  if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    const installDir = path.join(localAppData, "Programs", "pdf-viewer");
    const targetExe = path.join(installDir, "pdf-viewer.exe");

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
$startMenu = Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\PDF Dispatcher.lnk'
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($startMenu)
$sc.TargetPath = $exe
$sc.WorkingDirectory = $dir
$sc.Description = 'Leitor e Editor de PDF acelerado por WebGL2'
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
    console.log("Atalho criado no Menu Iniciar: PDF Dispatcher");
    console.log(`Diretório adicionado ao PATH do usuário: ${installDir}`);
    return;
  }

  const binDir = path.join(os.homedir(), ".local", "bin");
  const targetBin = path.join(binDir, "pdf-viewer");
  const appsDir = path.join(os.homedir(), ".local", "share", "applications");
  const desktopFile = path.join(appsDir, "pdf-viewer.desktop");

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
Name=PDF Dispatcher
Comment=Leitor e Editor de PDF acelerado por WebGL2
Exec=${targetBin} %U
Terminal=false
MimeType=application/pdf;
Categories=Office;Viewer;Utility;
Keywords=pdf;reader;editor;viewer;stylus;
StartupNotify=false
`
  );

  console.log(`Instalado em: ${targetBin}`);
  console.log(`Atalho criado em: ${desktopFile}`);
}

const defaultOpen = typeof __DEFAULT_OPEN__ === "boolean" ? __DEFAULT_OPEN__ : false;
const shouldOpen = CLI.openFlag ?? defaultOpen;

if (CLI.help) {
  console.log(`Uso: pdf-viewer [--install] [--open | --no-open] [--serve] [--root <pasta>]
Opções:
  --install        Instala o executável no sistema e cria atalho (Linux e Windows)
  --open           Abre o navegador automaticamente
  --no-open        Inicia apenas o servidor HTTP (alias: --serve)
  --root <pasta>   Define a pasta da biblioteca de PDFs
Variáveis de ambiente:
  PDF_ROOT         Diretório da biblioteca de PDFs (padrão: <pasta-do-app>/library)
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
    console.log(`PDF Dispatcher já ativo em ${url}`);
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
console.log(`PDF Dispatcher ativo em ${serverUrl} (bind: ${preferredHost}:${actualPort})`);
if (preferredHost === "0.0.0.0" || preferredHost === "::") {
  const lanUrls = getLanUrls(actualPort);
  if (lanUrls.length > 0) {
    console.log(`Rede local (tablet): ${lanUrls.join(" | ")}`);
  }
}
console.log(`Biblioteca: ${PDF_ROOT}`);
console.log(`Estado: ${STATE_DIR}`);

if (shouldOpen) {
  openBrowser(serverUrl);
}
