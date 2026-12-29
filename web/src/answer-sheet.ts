import type {
  AnswerMode,
  AnswerSheetData,
  AnswerSubjectTag,
  MappedAnswerKey,
} from "./types.ts";

export interface ActiveAnswerDoc {
  url?: string | null;
  title?: string | null;
}

export interface AnswerSheetControllerOptions {
  clientId: string;
  getActiveDoc: () => ActiveAnswerDoc | null | undefined;
  onToggle?: (isOpen: boolean) => void;
}

export interface AnswerSheetController {
  toggle: () => void;
  setOpen: (next: boolean, notify?: boolean) => void;
  syncUserPrefs: () => void;
  resetForLogout: () => void;
  syncActiveDoc: () => void;
  handleRemoteUpdate: (
    docKey: string | null | undefined,
    remoteSheet: Partial<AnswerSheetData> | null | undefined
  ) => void;
  onReconnect: () => void;
  isExplanationOpen: () => boolean;
  closeExplanationModal: () => void;
  isReportOpen: () => boolean;
  closeReportModal: () => void;
  isClearAnswersOpen: () => boolean;
  closeClearAnswersModal: () => void;
  flushPendingPush: () => void;
  clearIfMatches: (docUrl: string) => void;
}

interface NormalizedAnswerSheet extends AnswerSheetData {
  updatedAt: number;
}

interface ParsedAnswerKey {
  key: Record<string, string>;
  count: number;
  minNum: number | null;
  maxNum: number | null;
  numbered: boolean;
}

interface AnswerSheetStats {
  answered: number;
  hits: number;
  misses: number;
  blank: number;
  nullified: number;
  keyedCount: number;
  gradable: number;
  pct: number;
  net: number;
}

interface PendingSyncEntry {
  docUrl: string;
  payload: NormalizedAnswerSheet;
}

interface SendSheetOptions {
  keepalive?: boolean;
}

interface AnswersApiResponse {
  docKey?: string;
  sheet?: Partial<AnswerSheetData> | null;
  mappedKey?: MappedAnswerKey | null;
}

interface AiExplanationLink {
  label?: string;
  url?: string;
}

interface AiExplanationItem {
  label?: string;
  generatedBy?: string;
  subject?: string;
  snippet?: string;
  correctOptionText?: string;
  explanation?: string;
  links?: AiExplanationLink[];
  method?: string;
  updatedAt?: number;
}

interface ExplanationsApiResponse {
  docKey?: string;
  items?: Record<string, AiExplanationItem> | null;
}

interface RawTagLike {
  start?: unknown;
  end?: unknown;
  subject: string;
}

type RowStatus = "" | "nullified" | "blank" | "hit" | "miss";

const MODE_OPTIONS: Record<AnswerMode, readonly string[]> = {
  abcde: ["A", "B", "C", "D", "E"],
  abcd: ["A", "B", "C", "D"],
  ce: ["C", "E"],
};

const OPEN_STORAGE_KEY = "pdf-viewer:answers-open";
const SHEET_STORAGE_PREFIX = "pdf-dispatcher:answers:";

function getUserScopePrefix(): string {
  const uid = globalThis.__PDFV_USER_ID__;
  return uid ? `u${uid}:` : "";
}

function getSheetStorageKey(docUrl: string): string {
  return `${SHEET_STORAGE_PREFIX}${getUserScopePrefix()}${docUrl}`;
}

function readLocalSheet(docUrl: string | null | undefined): NormalizedAnswerSheet | null {
  if (!docUrl) return null;
  try {
    const raw = localStorage.getItem(getSheetStorageKey(docUrl));
    if (!raw) return null;
    return normalizeSheet(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalSheet(docUrl: string | null | undefined, s: NormalizedAnswerSheet): void {
  if (!docUrl) return;
  try {
    localStorage.setItem(getSheetStorageKey(docUrl), JSON.stringify(s));
  } catch {}
}

function removeLocalSheet(docUrl: string | null | undefined): void {
  if (!docUrl) return;
  try {
    localStorage.removeItem(getSheetStorageKey(docUrl));
  } catch {}
}

function cloneSheet(s: Partial<AnswerSheetData> | null | undefined): NormalizedAnswerSheet {
  return normalizeSheet({
    ...s,
    responses: { ...(s?.responses || {}) },
    key: { ...(s?.key || {}) },
    responseTimestamps: { ...(s?.responseTimestamps || {}) },
    explanations: { ...(s?.explanations || {}) },
    tags: Array.isArray(s?.tags) ? s.tags.map((t) => ({ ...t })) : [],
  });
}

function hasSheetData(s: NormalizedAnswerSheet | null | undefined): boolean {
  if (!s) return false;
  return (
    Object.keys(s.responses || {}).length > 0 ||
    Object.keys(s.key || {}).length > 0 ||
    Object.keys(s.explanations || {}).length > 0 ||
    (Array.isArray(s.tags) && s.tags.length > 0) ||
    s.mode !== "abcde" ||
    s.startNum !== 1 ||
    s.total !== 60 ||
    s.penalty !== 0
  );
}

function createDefaultSheet(): NormalizedAnswerSheet {
  return {
    mode: "abcde",
    startNum: 1,
    total: 60,
    penalty: 0,
    responses: {},
    key: {},
    responseTimestamps: {},
    explanations: {},
    tags: [],
    showResults: false,
    updatedAt: 0,
  };
}

function normalizeExplanations(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!/^\d{1,4}:[A-E]$/.test(k)) continue;
    if (typeof v !== "string") continue;
    const text = v.slice(0, 4000);
    if (!text.trim()) continue;
    out[k] = text;
  }
  return out;
}

function isRawTagLike(t: unknown): t is RawTagLike {
  if (!t || typeof t !== "object") return false;
  const rec = t as Record<string, unknown>;
  return typeof rec.subject === "string" && Boolean(rec.subject.trim());
}

function normalizeSheet(raw: unknown): NormalizedAnswerSheet {
  if (!raw || typeof raw !== "object") return createDefaultSheet();
  const obj = raw as Record<string, unknown>;
  const mode: AnswerMode =
    obj.mode === "abcd" || obj.mode === "ce" || obj.mode === "abcde" ? obj.mode : "abcde";
  const startNum = Math.max(1, Math.min(1000, Math.round(Number(obj.startNum) || 1)));
  const total = Math.max(1, Math.min(300, Math.round(Number(obj.total) || 60)));
  const penaltyRaw = Number(obj.penalty);
  const penalty = Number.isFinite(penaltyRaw) ? Math.max(0, Math.min(5, penaltyRaw)) : 0;
  const responses: Record<string, string> =
    obj.responses && typeof obj.responses === "object"
      ? { ...(obj.responses as Record<string, string>) }
      : {};
  const key: Record<string, string> =
    obj.key && typeof obj.key === "object" ? { ...(obj.key as Record<string, string>) } : {};
  const responseTimestamps: Record<string, number> =
    obj.responseTimestamps && typeof obj.responseTimestamps === "object"
      ? { ...(obj.responseTimestamps as Record<string, number>) }
      : {};
  const tags: AnswerSubjectTag[] = Array.isArray(obj.tags)
    ? obj.tags
        .filter(isRawTagLike)
        .map((t) => ({
          start: Math.max(1, Math.min(1000, Math.round(Number(t.start) || 1))),
          end: Math.max(1, Math.min(1000, Math.round(Number(t.end) || 1))),
          subject: t.subject.trim().slice(0, 60),
        }))
        .sort((a, b) => a.start - b.start || a.end - b.end)
    : [];
  return {
    mode,
    startNum,
    total,
    penalty,
    responses,
    key,
    responseTimestamps,
    explanations: normalizeExplanations(obj.explanations),
    tags,
    showResults: Boolean(obj.showResults),
    updatedAt: Number(obj.updatedAt) || 0,
  };
}

function getAllowedLetters(mode: AnswerMode): readonly string[] {
  return MODE_OPTIONS[mode] || MODE_OPTIONS.abcde;
}

function parseAnswerKeyText(rawText: string, mode: AnswerMode, startNum: number): ParsedAnswerKey {
  const allowed = getAllowedLetters(mode);
  const allowedSet = new Set([...allowed, "X"]);
  const allowedCharClass = allowed.join("") + "X*";

  let text = String(rawText || "")
    .replace(/\u00a0/g, " ")
    .replace(/\bANULAD[OA]S?\b/gi, "X")
    .trim();

  if (!text) return { key: {}, count: 0, minNum: null, maxNum: null, numbered: false };

  // Strip optional leading header label like "Gabarito definitivo:"
  text = text.replace(/^\s*gabarito(?:\s+\w+){0,3}\s*:\s*/i, "");

  // Try numbered format first: "1-A 2-C", "01. B", "3: X", "4) *"
  const numberedRe = new RegExp(
    `(?:^|[\\s,;|])(\\d{1,4})\\s*[:.\\-–—)\\]\\t ]+\\s*([${allowedCharClass}])(?=$|[\\s,;|])`,
    "gi"
  );
  const numberedMatches = [...text.matchAll(numberedRe)];
  if (numberedMatches.length >= 2 || (numberedMatches.length === 1 && /^\s*\d/.test(text))) {
    const key: Record<string, string> = {};
    let minNum = Infinity;
    let maxNum = -Infinity;
    for (const m of numberedMatches) {
      const numStr = m[1];
      const letterRaw = m[2];
      if (!numStr || !letterRaw) continue;
      const num = parseInt(numStr, 10);
      if (num < 1 || num > 1000) continue;
      const upper = letterRaw.toUpperCase();
      const ch = upper === "*" ? "X" : upper;
      if (!allowedSet.has(ch)) continue;
      key[String(num)] = ch;
      if (num < minNum) minNum = num;
      if (num > maxNum) maxNum = num;
    }
    const count = Object.keys(key).length;
    return {
      key,
      count,
      minNum: count > 0 ? minNum : null,
      maxNum: count > 0 ? maxNum : null,
      numbered: true,
    };
  }

  // Sequential format: "ABCDEABCDE", "A B C D E", "C, E, X, C"
  const tokenRe = new RegExp(`^[${allowedCharClass}]+$`, "i");
  const rawTokens = text.split(/[\s,;|/]+/).filter(Boolean);
  const chars: string[] = [];
  for (const tok of rawTokens) {
    if (!tokenRe.test(tok)) continue;
    for (const rawCh of tok) {
      const upper = rawCh.toUpperCase();
      const ch = upper === "*" ? "X" : upper;
      if (allowedSet.has(ch)) chars.push(ch);
      if (chars.length >= 300) break;
    }
    if (chars.length >= 300) break;
  }

  const key: Record<string, string> = {};
  chars.forEach((ch, idx) => {
    key[String(startNum + idx)] = ch;
  });
  return {
    key,
    count: chars.length,
    minNum: chars.length > 0 ? startNum : null,
    maxNum: chars.length > 0 ? startNum + chars.length - 1 : null,
    numbered: false,
  };
}

function formatScoreNumber(n: number): string {
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  return n.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
}

export function createAnswerSheetController({
  clientId,
  getActiveDoc,
  onToggle,
}: AnswerSheetControllerOptions): AnswerSheetController {
  const panel = document.getElementById("answer-panel");
  const toggleBtn = document.getElementById("btn-answers-toggle") as HTMLButtonElement | null;
  const emptyEl = document.getElementById("answer-empty");
  const bodyEl = document.getElementById("answer-body");

  const progressFill = document.getElementById("answer-progress-fill");
  const btnReport = document.getElementById("btn-answer-report") as HTMLButtonElement | null;

  const reportModal = document.getElementById("answer-report-modal");
  const reportSub = document.getElementById("answer-report-sub");
  const reportBar = document.getElementById("report-bar");
  const reportBarHit = document.getElementById("report-bar-hit");
  const reportBarMiss = document.getElementById("report-bar-miss");
  const reportBarBlank = document.getElementById("report-bar-blank");
  const reportAnswered = document.getElementById("report-answered");
  const reportHitCard = document.getElementById("report-hit-card");
  const reportHits = document.getElementById("report-hits");
  const reportMissCard = document.getElementById("report-miss-card");
  const reportMisses = document.getElementById("report-misses");
  const reportBlank = document.getElementById("report-blank");
  const reportNullCard = document.getElementById("report-null-card");
  const reportNullified = document.getElementById("report-nullified");
  const reportPctCard = document.getElementById("report-pct-card");
  const reportPct = document.getElementById("report-pct");
  const reportNetCard = document.getElementById("report-net-card");
  const reportNet = document.getElementById("report-net");
  const reportNetSub = document.getElementById("report-net-sub");
  const reportHint = document.getElementById("report-hint");
  const reportKeyDetails = document.getElementById("report-key-details") as HTMLDetailsElement | null;

  const btnGradeToggle = document.getElementById("btn-answer-grade") as HTMLButtonElement | null;
  const btnClearResponses = document.getElementById("btn-answer-clear") as HTMLButtonElement | null;
  const clearAnswersModal = document.getElementById("clear-answers-modal");
  const clearAnswersDesc = document.getElementById("clear-answers-desc");
  const btnClearAnswersCancel = document.getElementById("btn-clear-answers-cancel") as HTMLButtonElement | null;
  const btnClearAnswersConfirm = document.getElementById("btn-clear-answers-confirm") as HTMLButtonElement | null;

  const keyInput = document.getElementById("answer-key-input") as HTMLTextAreaElement | null;
  const btnKeyApply = document.getElementById("btn-answer-key-apply") as HTMLButtonElement | null;
  const btnKeyClear = document.getElementById("btn-answer-key-clear") as HTMLButtonElement | null;
  const keyStatus = document.getElementById("answer-key-status");

  const listEl = document.getElementById("answer-list");

  const expModal = document.getElementById("explanation-modal");
  const expTitle = document.getElementById("exp-modal-title");
  const expSub = document.getElementById("exp-modal-sub");
  const expStatus = document.getElementById("exp-modal-status");
  const expContext = document.getElementById("exp-modal-context");
  const expSnippetWrap = document.getElementById("exp-snippet-wrap");
  const expSnippet = document.getElementById("exp-snippet");
  const expCorrectWrap = document.getElementById("exp-correct-wrap");
  const expCorrectText = document.getElementById("exp-correct-text");
  const expExplanationText = document.getElementById("exp-explanation-text");
  const expLinksWrap = document.getElementById("exp-links-wrap");
  const expLinksList = document.getElementById("exp-links-list") as HTMLUListElement | null;

  let expTarget: string | null = null; // q string
  let expCloseTimer: ReturnType<typeof setTimeout> | null = null;
  const aiExplanationsCache = new Map<string, Record<string, AiExplanationItem>>(); // docUrl -> Record<q, obj>

  function getOpenStorageKey(): string {
    return `${OPEN_STORAGE_KEY}:${getUserScopePrefix() || "anon"}`;
  }

  let isOpen = false;

  let activeDocUrl: string | null = null;
  let activeDocTitle = "";
  let sheet: NormalizedAnswerSheet = createDefaultSheet();
  let pushTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingSync: PendingSyncEntry | null = null; // { docUrl, payload }
  let fetchSeq = 0;
  let clearKeyPending = false;

  function setOpen(next: boolean, notify = true): void {
    isOpen = Boolean(next);
    panel?.classList.toggle("hidden", !isOpen);
    toggleBtn?.classList.toggle("active", isOpen);
    toggleBtn?.setAttribute("aria-expanded", String(isOpen));
    try {
      localStorage.setItem(getOpenStorageKey(), isOpen ? "1" : "0");
    } catch {}
    if (isOpen && activeDocUrl) {
      void loadForDoc(activeDocUrl, activeDocTitle);
    }
    if (notify && typeof onToggle === "function") {
      onToggle(isOpen);
    }
  }

  function sendSheetToServer(
    docUrl: string,
    payload: NormalizedAnswerSheet,
    { keepalive = false }: SendSheetOptions = {}
  ): void {
    if (!docUrl || docUrl.startsWith("local://")) return;
    const sentAt = payload.updatedAt;
    fetch(`/api/answers/${encodeURIComponent(docUrl)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sheet: payload,
        clientId,
        ...(clearKeyPending ? { clearKey: true } : {}),
      }),
      keepalive,
    })
      .then((res): Promise<AnswersApiResponse | null> | null =>
        res.ok ? (res.json() as Promise<AnswersApiResponse>) : null
      )
      .then((data) => {
        if (!data?.sheet) return;
        const normalized = normalizeSheet(data.sheet);
        const currentLocal = readLocalSheet(docUrl);
        if (!currentLocal || currentLocal.updatedAt <= sentAt) {
          writeLocalSheet(docUrl, normalized);
        }
        if (activeDocUrl === docUrl && sheet.updatedAt <= sentAt) {
          sheet.updatedAt = normalized.updatedAt;
        }
      })
      .catch((err: unknown) => console.warn("[answers] PUT falhou:", err));
  }

  function flushPendingPush(keepalive = false): void {
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    if (!pendingSync) return;
    const { docUrl, payload } = pendingSync;
    pendingSync = null;
    sendSheetToServer(docUrl, payload, { keepalive });
  }

  function schedulePush(immediate = false): void {
    if (!activeDocUrl) return;
    sheet.updatedAt = Date.now();
    const docUrl = activeDocUrl;
    const payload = cloneSheet(sheet);
    writeLocalSheet(docUrl, payload);
    if (docUrl.startsWith("local://")) return;

    pendingSync = { docUrl, payload };
    if (pushTimer) clearTimeout(pushTimer);
    if (immediate) {
      flushPendingPush(false);
    } else {
      pushTimer = setTimeout(() => flushPendingPush(false), 120);
    }
  }

  function countKeysInRange(): number {
    const end = sheet.startNum + sheet.total - 1;
    let count = 0;
    for (let q = sheet.startNum; q <= end; q++) {
      if (sheet.key[String(q)]) count++;
    }
    return count;
  }

  function computeStats(): AnswerSheetStats {
    const allowed = new Set(getAllowedLetters(sheet.mode));
    const end = sheet.startNum + sheet.total - 1;
    let answered = 0;
    let hits = 0;
    let misses = 0;
    let blank = 0;
    let nullified = 0;
    let keyedCount = 0;

    for (let q = sheet.startNum; q <= end; q++) {
      const k = String(q);
      const rawResp = sheet.responses[k];
      const resp = rawResp && allowed.has(rawResp) ? rawResp : null;
      const rawKey = sheet.key[k];
      const ans = rawKey && (allowed.has(rawKey) || rawKey === "X") ? rawKey : null;

      if (resp) answered++;
      if (!ans) continue;
      keyedCount++;
      if (ans === "X") {
        nullified++;
      } else if (!resp) {
        blank++;
      } else if (resp === ans) {
        hits++;
      } else {
        misses++;
      }
    }

    const gradable = keyedCount - nullified;
    const pct = gradable > 0 ? (hits / gradable) * 100 : 0;
    const net = hits - misses * sheet.penalty;
    return { answered, hits, misses, blank, nullified, keyedCount, gradable, pct, net };
  }

  function formatKeyForInput(): string {
    const end = sheet.startNum + sheet.total - 1;
    const seq: string[] = [];
    let allPresent = true;
    for (let q = sheet.startNum; q <= end; q++) {
      const v = sheet.key[String(q)];
      if (!v) allPresent = false;
      else seq.push(v);
    }
    if (seq.length > 0 && allPresent) return seq.join("");
    if (seq.length > 0) {
      const pairs: string[] = [];
      for (let q = sheet.startNum; q <= end; q++) {
        const v = sheet.key[String(q)];
        if (v) pairs.push(`${q}-${v}`);
      }
      return pairs.join(" ");
    }
    return "";
  }

  function renderControls(): void {
    if (keyInput && document.activeElement !== keyInput) {
      keyInput.value = formatKeyForInput();
    }

    const hasKey = countKeysInRange() > 0;
    if (btnGradeToggle) {
      const showing = hasKey && sheet.showResults;
      btnGradeToggle.disabled = !hasKey;
      btnGradeToggle.classList.toggle("active", showing);
      btnGradeToggle.setAttribute("aria-pressed", String(showing));
      const label = showing ? "Ocultar correção e gabarito" : "Mostrar correção e gabarito";
      btnGradeToggle.setAttribute("aria-label", label);
      btnGradeToggle.querySelector(".icon-eye-open")?.classList.toggle("hidden", showing);
      btnGradeToggle.querySelector(".icon-eye-off")?.classList.toggle("hidden", !showing);
    }
  }

  function renderReportModal(): void {
    const st = computeStats();
    const isGrading = st.keyedCount > 0 && sheet.showResults;
    if (reportSub) reportSub.textContent = activeDocTitle || "Documento ativo";
    if (reportAnswered) reportAnswered.textContent = `${st.answered}/${sheet.total}`;

    reportHitCard?.classList.toggle("hidden", !isGrading);
    reportMissCard?.classList.toggle("hidden", !isGrading);
    reportPctCard?.classList.toggle("hidden", !isGrading);
    reportBar?.classList.toggle("hidden", !isGrading);

    if (isGrading) {
      const denom = Math.max(1, st.hits + st.misses + st.blank);
      if (reportBarHit) reportBarHit.style.width = `${((st.hits / denom) * 100).toFixed(1)}%`;
      if (reportBarMiss) reportBarMiss.style.width = `${((st.misses / denom) * 100).toFixed(1)}%`;
      if (reportBarBlank) reportBarBlank.style.width = `${((st.blank / denom) * 100).toFixed(1)}%`;
      if (reportHits) reportHits.textContent = String(st.hits);
      if (reportMisses) reportMisses.textContent = String(st.misses);
      if (reportBlank) reportBlank.textContent = String(st.blank);
      if (reportPct) reportPct.textContent = `${st.pct.toFixed(1).replace(".", ",")}%`;

      const hasNullified = st.nullified > 0;
      reportNullCard?.classList.toggle("hidden", !hasNullified);
      if (hasNullified && reportNullified) reportNullified.textContent = String(st.nullified);

      const showNet = sheet.penalty > 0;
      reportNetCard?.classList.toggle("hidden", !showNet);
      if (showNet && reportNet) {
        reportNet.textContent = formatScoreNumber(st.net);
        if (reportNetSub) {
          reportNetSub.classList.toggle("hidden", false);
          reportNetSub.textContent = hasNullified
            ? `Com anuladas: ${formatScoreNumber(st.net + st.nullified)}`
            : `${st.hits} - (${st.misses} × ${formatScoreNumber(sheet.penalty)})`;
        }
      }
      reportHint?.classList.add("hidden");
    } else {
      if (reportBlank) reportBlank.textContent = String(Math.max(0, sheet.total - st.answered));
      reportNullCard?.classList.add("hidden");
      reportNetCard?.classList.add("hidden");
      if (reportNetSub) reportNetSub.classList.add("hidden");
      if (reportHint) {
        reportHint.classList.remove("hidden");
        reportHint.textContent =
          st.keyedCount === 0
            ? "Cadastre um gabarito para ver acertos, erros e percentual."
            : "Ative o ícone de olho para exibir acertos, erros e percentual.";
      }
    }
  }

  function isReportOpen(): boolean {
    return Boolean(reportModal && !reportModal.classList.contains("hidden"));
  }

  function openReportModal(): void {
    if (!reportModal || !activeDocUrl) return;
    if (reportKeyDetails) reportKeyDetails.open = false;
    renderReportModal();
    reportModal.classList.remove("hidden");
    reportModal.classList.add("is-open");
  }

  function closeReportModal(): void {
    if (!reportModal) return;
    if (reportKeyDetails) reportKeyDetails.open = false;
    reportModal.classList.remove("is-open");
    reportModal.classList.add("hidden");
  }

  function renderStats(): void {
    const st = computeStats();
    const fillPct = sheet.total > 0 ? Math.min(100, (st.answered / sheet.total) * 100) : 0;
    if (progressFill) progressFill.style.width = `${fillPct.toFixed(1)}%`;

    const isGrading = st.keyedCount > 0 && sheet.showResults;
    if (btnReport) {
      btnReport.classList.toggle("is-graded", isGrading);
      const label = `Emitir relatório (${st.answered}/${sheet.total} respondidas)`;
      btnReport.setAttribute("aria-label", label);
    }
    if (isReportOpen()) renderReportModal();
  }

  function renderRows(): void {
    if (!listEl) return;
    const options = getAllowedLetters(sheet.mode);
    const allowedSet = new Set(options);
    const end = sheet.startNum + sheet.total - 1;
    const isGrading = countKeysInRange() > 0 && sheet.showResults;

    const frag = document.createDocumentFragment();

    for (let q = sheet.startNum; q <= end; q++) {
      const k = String(q);
      const rawResp = sheet.responses[k];
      const resp = rawResp && allowedSet.has(rawResp) ? rawResp : null;
      const rawKey = sheet.key[k];
      const ans = rawKey && (allowedSet.has(rawKey) || rawKey === "X") ? rawKey : null;

      let status: RowStatus = "";
      if (isGrading && ans) {
        if (ans === "X") status = "nullified";
        else if (!resp) status = "blank";
        else if (resp === ans) status = "hit";
        else status = "miss";
      }

      const row = document.createElement("div");
      row.className = `ans-row${status ? ` is-${status}` : ""}`;
      row.dataset.q = k;

      const numEl = document.createElement("span");
      numEl.className = "ans-num";
      numEl.textContent = String(q).padStart(2, "0");
      row.appendChild(numEl);

      const optsEl = document.createElement("div");
      optsEl.className = "ans-opts";
      for (const opt of options) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ans-bubble";
        btn.dataset.opt = opt;
        btn.textContent = opt;
        if (resp === opt) btn.classList.add("selected");
        if (isGrading && ans === opt) {
          btn.classList.add(resp === opt ? "correct" : "answer-key");
        } else if (isGrading && resp === opt && ans && ans !== "X" && ans !== opt) {
          btn.classList.add("wrong");
        }
        optsEl.appendChild(btn);
      }
      row.appendChild(optsEl);

      const docExps = activeDocUrl ? aiExplanationsCache.get(activeDocUrl) : null;
      const hasAiExp = Boolean(docExps && docExps[k]);
      const infoBtn = document.createElement("button");
      infoBtn.type = "button";
      infoBtn.className = `ans-info-btn${hasAiExp ? " has-note" : ""}`;
      infoBtn.dataset.q = k;
      infoBtn.setAttribute("aria-label", `Explicação por IA da questão ${q}`);
      infoBtn.textContent = "i";
      row.appendChild(infoBtn);

      if (isGrading && ans === "X") {
        const badge = document.createElement("span");
        badge.className = "ans-badge is-nullified";
        badge.textContent = "ANUL";
        badge.title = "Questão anulada no gabarito";
        row.appendChild(badge);
      }

      frag.appendChild(row);
    }

    listEl.innerHTML = "";
    listEl.appendChild(frag);
  }

  function render(): void {
    const hasDoc = Boolean(activeDocUrl);
    emptyEl?.classList.toggle("hidden", hasDoc);
    bodyEl?.classList.toggle("hidden", !hasDoc);
    if (!hasDoc) return;
    renderControls();
    renderStats();
    renderRows();
  }

  async function loadForDoc(docUrl: string | null, title = ""): Promise<void> {
    activeDocUrl = docUrl || null;
    activeDocTitle = title || "";
    if (!activeDocUrl) {
      sheet = createDefaultSheet();
      render();
      return;
    }

    const localSheet =
      pendingSync?.docUrl === activeDocUrl
        ? cloneSheet(pendingSync.payload)
        : readLocalSheet(activeDocUrl);
    sheet = localSheet ? cloneSheet(localSheet) : createDefaultSheet();
    if (activeDocUrl.startsWith("local://")) {
      render();
      return;
    }

    const seq = ++fetchSeq;
    render();
    try {
      const res = await fetch(`/api/answers/${encodeURIComponent(activeDocUrl)}`);
      if (!res.ok || seq !== fetchSeq) return;
      const data = (await res.json()) as AnswersApiResponse;
      if (seq !== fetchSeq || activeDocUrl !== docUrl) return;
      if (pendingSync?.docUrl === docUrl) return;

      const serverSheet = data.sheet ? normalizeSheet(data.sheet) : null;
      const mappedKey = data.mappedKey || null;
      const currentLocal = readLocalSheet(docUrl);
      const localHasData = hasSheetData(currentLocal);

      if (
        serverSheet &&
        (!localHasData || serverSheet.updatedAt >= (currentLocal?.updatedAt || 0))
      ) {
        sheet = serverSheet;
        writeLocalSheet(docUrl, serverSheet);
      } else if (currentLocal && localHasData) {
        sheet = cloneSheet(currentLocal);
        if (
          Object.keys(sheet.key).length === 0 &&
          serverSheet &&
          Object.keys(serverSheet.key).length > 0
        ) {
          sheet.key = { ...serverSheet.key };
          if (Object.keys(sheet.responses).length === 0) {
            sheet.mode = serverSheet.mode;
            sheet.startNum = serverSheet.startNum;
            sheet.total = serverSheet.total;
            sheet.penalty = serverSheet.penalty;
          }
          sheet.showResults = false;
          writeLocalSheet(docUrl, cloneSheet(sheet));
        }
        sendSheetToServer(docUrl, cloneSheet(sheet));
      } else {
        sheet = serverSheet || createDefaultSheet();
        if (serverSheet) writeLocalSheet(docUrl, serverSheet);
      }

      if (mappedKey && countKeysInRange() > 0) {
        const methodLabel = mappedKey.method === "tesseract-ocr" ? "OCR" : "PDF";
        if (keyStatus) {
          keyStatus.textContent = `Gabarito oficial carregado (${methodLabel}: ${mappedKey.section}).`;
          keyStatus.className = "ans-key-status is-ok";
        }
      } else {
        if (keyStatus) {
          keyStatus.textContent = "";
          keyStatus.className = "ans-key-status";
        }
      }
      render();
      void ensureAiExplanationsLoaded(docUrl);
    } catch {
      if (seq === fetchSeq) render();
    }
  }

  function syncActiveDoc(): void {
    const doc = getActiveDoc();
    const nextUrl = doc?.url || null;
    const nextTitle = doc?.title || "";
    if (nextUrl === activeDocUrl) {
      if (nextTitle !== activeDocTitle) {
        activeDocTitle = nextTitle;
      }
      return;
    }
    flushPendingPush(false);
    if (expTarget) closeExplanationModal();
    if (isReportOpen()) closeReportModal();
    if (reportKeyDetails) reportKeyDetails.open = false;
    if (keyInput) keyInput.value = "";
    if (keyStatus) keyStatus.textContent = "";
    void loadForDoc(nextUrl, nextTitle);
  }

  function handleRemoteUpdate(
    docKey: string | null | undefined,
    remoteSheet: Partial<AnswerSheetData> | null | undefined
  ): void {
    if (!docKey) return;
    if (pendingSync?.docUrl === docKey) return;
    const normalized = remoteSheet ? normalizeSheet(remoteSheet) : null;
    if (normalized) {
      const local = readLocalSheet(docKey);
      if (local && local.updatedAt > normalized.updatedAt) return;
      writeLocalSheet(docKey, normalized);
    } else {
      removeLocalSheet(docKey);
    }
    if (!activeDocUrl || docKey !== activeDocUrl) return;
    if (normalized && sheet.updatedAt > normalized.updatedAt) return;
    sheet = normalized || createDefaultSheet();
    render();
  }

  function onReconnect(): void {
    flushPendingPush(false);
    if (activeDocUrl) void loadForDoc(activeDocUrl, activeDocTitle);
  }

  // Event bindings
  toggleBtn?.addEventListener("click", () => setOpen(!isOpen));

  btnGradeToggle?.addEventListener("click", () => {
    if (countKeysInRange() === 0) return;
    sheet.showResults = !sheet.showResults;
    render();
    schedulePush(true);
  });

  reportKeyDetails?.addEventListener("toggle", () => {
    if (reportKeyDetails.open && keyInput && !keyInput.value.trim()) {
      keyInput.value = formatKeyForInput();
    }
  });

  btnKeyApply?.addEventListener("click", () => {
    if (!keyInput) return;
    const parsed = parseAnswerKeyText(keyInput.value, sheet.mode, sheet.startNum);
    if (parsed.count === 0) {
      if (keyStatus) {
        keyStatus.textContent = "Nenhum item válido encontrado.";
        keyStatus.className = "ans-key-status is-error";
      }
      return;
    }
    sheet.key = { ...sheet.key, ...parsed.key };
    if (parsed.numbered && parsed.minNum !== null && parsed.maxNum !== null) {
      const curEnd = sheet.startNum + sheet.total - 1;
      if (parsed.minNum < sheet.startNum) sheet.startNum = parsed.minNum;
      const newEnd = Math.max(curEnd, parsed.maxNum);
      sheet.total = Math.max(1, Math.min(300, newEnd - sheet.startNum + 1));
    } else if (parsed.count > sheet.total) {
      sheet.total = Math.min(300, parsed.count);
    }
    sheet.showResults = true;
    if (keyStatus) {
      keyStatus.textContent = `${parsed.count} item(ns) aplicados (${parsed.minNum}–${parsed.maxNum}).`;
      keyStatus.className = "ans-key-status is-ok";
    }
    render();
    schedulePush(true);
  });

  btnKeyClear?.addEventListener("click", () => {
    if (Object.keys(sheet.key).length === 0) return;
    if (!confirm("Limpar o gabarito oficial deste PDF?")) return;
    sheet.key = {};
    sheet.showResults = false;
    if (keyInput) keyInput.value = "";
    if (keyStatus) {
      keyStatus.textContent = "Gabarito removido.";
      keyStatus.className = "ans-key-status";
    }
    clearKeyPending = true;
    render();
    schedulePush(true);
    clearKeyPending = false;
  });

  function isClearAnswersOpen(): boolean {
    return Boolean(clearAnswersModal && !clearAnswersModal.classList.contains("hidden"));
  }

  function closeClearAnswersModal(): void {
    if (!clearAnswersModal) return;
    clearAnswersModal.classList.remove("is-open");
    clearAnswersModal.classList.add("hidden");
  }

  function openClearAnswersModal(): void {
    const count = Object.keys(sheet.responses).length;
    if (count === 0) return;
    if (!clearAnswersModal) {
      sheet.responses = {};
      sheet.responseTimestamps = {};
      render();
      schedulePush(true);
      return;
    }
    if (clearAnswersDesc) {
      clearAnswersDesc.textContent = `${count} ${count === 1 ? "resposta marcada" : "respostas marcadas"} neste PDF`;
    }
    clearAnswersModal.classList.remove("hidden");
    clearAnswersModal.classList.add("is-open");
    btnClearAnswersCancel?.focus();
  }

  btnClearResponses?.addEventListener("click", () => {
    openClearAnswersModal();
  });

  btnClearAnswersCancel?.addEventListener("click", closeClearAnswersModal);
  clearAnswersModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === clearAnswersModal) closeClearAnswersModal();
  });
  btnClearAnswersConfirm?.addEventListener("click", () => {
    sheet.responses = {};
    sheet.responseTimestamps = {};
    render();
    schedulePush(true);
    closeClearAnswersModal();
  });

  async function ensureAiExplanationsLoaded(
    docUrl: string | null | undefined
  ): Promise<Record<string, AiExplanationItem>> {
    if (!docUrl || docUrl.startsWith("local://")) return {};
    const cached = aiExplanationsCache.get(docUrl);
    if (cached) return cached;
    try {
      const res = await fetch(`/api/explanations/${encodeURIComponent(docUrl)}`);
      if (!res.ok) return {};
      const data = (await res.json()) as ExplanationsApiResponse;
      const items: Record<string, AiExplanationItem> =
        data && typeof data.items === "object" && data.items ? data.items : {};
      aiExplanationsCache.set(docUrl, items);
      if (activeDocUrl === docUrl) renderRows();
      return items;
    } catch {
      return {};
    }
  }

  function isExplanationOpen(): boolean {
    return Boolean(expTarget && expModal && !expModal.classList.contains("hidden"));
  }

  function populateExplanationModal(q: string, item: AiExplanationItem | null): void {
    const resp = sheet.responses[q] || null;
    const ans = sheet.key[q] || null;
    const hasKey = countKeysInRange() > 0;
    const isGrading = hasKey && sheet.showResults;
    const keyHidden = hasKey && !sheet.showResults;

    if (expTitle) expTitle.textContent = `Questão ${String(q).padStart(2, "0")}`;
    if (expSub) expSub.textContent = activeDocTitle || "Documento ativo";

    if (expStatus) {
      expStatus.className = "exp-status-pill";
      if (isGrading && ans === "X") {
        expStatus.textContent = "Anulada";
        expStatus.classList.add("is-nullified");
      } else if (isGrading && ans && resp === ans) {
        expStatus.textContent = "Acertou ✓";
        expStatus.classList.add("is-hit");
      } else if (isGrading && ans && resp && resp !== ans) {
        expStatus.textContent = "Errou ✕";
        expStatus.classList.add("is-miss");
      } else if (isGrading && ans && !resp) {
        expStatus.textContent = "Em branco";
      } else if (keyHidden) {
        expStatus.textContent = "Gabarito oculto";
      } else {
        expStatus.classList.add("hidden");
      }
    }

    const ctxParts: string[] = [];
    ctxParts.push(`<span>Sua marcação: <strong>${resp || "Em branco"}</strong></span>`);
    if (isGrading && ans) {
      ctxParts.push(
        `<span>Gabarito oficial: <strong>${ans === "X" ? "Anulada" : ans}</strong></span>`
      );
    } else if (keyHidden) {
      ctxParts.push(`<span>Gabarito oficial: <strong>Oculto</strong></span>`);
    }
    if (item?.subject) {
      ctxParts.push(`<span>Tema: <strong>${item.subject}</strong></span>`);
    }
    if (expContext) expContext.innerHTML = ctxParts.join("");

    if (item?.snippet) {
      if (expSnippet) expSnippet.textContent = item.snippet;
      expSnippetWrap?.classList.remove("hidden");
    } else {
      expSnippetWrap?.classList.add("hidden");
    }

    if (isGrading && item?.correctOptionText && ans && ans !== "X") {
      if (expCorrectText) expCorrectText.textContent = `${ans}) ${item.correctOptionText}`;
      expCorrectWrap?.classList.remove("hidden");
    } else {
      expCorrectWrap?.classList.add("hidden");
    }

    if (expExplanationText) {
      if (keyHidden) {
        expExplanationText.textContent =
          'O gabarito oficial fica oculto por padrão. Clique em "Corrigir" no painel Respostas para revelar a resposta certa e a explicação por IA.';
      } else {
        expExplanationText.textContent = item?.explanation
          ? item.explanation
          : 'Explicação por IA ainda não sincronizada para esta questão. Execute a skill "sincronizar respostas dos pdfs" (bun run sync:explanations).';
      }
    }

    const links = Array.isArray(item?.links) ? item.links : [];
    if (expLinksList) expLinksList.innerHTML = "";
    if (!keyHidden && links.length > 0 && expLinksList) {
      for (const lk of links) {
        if (!lk?.url || !lk?.label) continue;
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = lk.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = `↗ ${lk.label}`;
        li.appendChild(a);
        expLinksList.appendChild(li);
      }
      expLinksWrap?.classList.remove("hidden");
    } else {
      expLinksWrap?.classList.add("hidden");
    }
  }

  async function openExplanationModal(q: string): Promise<void> {
    if (!expModal) return;
    if (expCloseTimer) {
      clearTimeout(expCloseTimer);
      expCloseTimer = null;
    }
    expTarget = q;
    const cachedDoc = activeDocUrl ? aiExplanationsCache.get(activeDocUrl) : null;
    populateExplanationModal(q, cachedDoc?.[q] || null);

    expModal.classList.remove("hidden");
    expModal.classList.add("is-open");

    if (activeDocUrl && !cachedDoc) {
      if (expExplanationText) expExplanationText.textContent = "Carregando explicação por IA...";
      const items = await ensureAiExplanationsLoaded(activeDocUrl);
      if (expTarget === q) {
        populateExplanationModal(q, items?.[q] || null);
      }
    }
  }

  function closeExplanationModal(): void {
    if (!expModal || !expTarget) return;
    if (expCloseTimer) {
      clearTimeout(expCloseTimer);
      expCloseTimer = null;
    }
    expModal.classList.remove("is-open");
    expModal.classList.add("hidden");
    expTarget = null;
  }

  expModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === expModal) closeExplanationModal();
  });

  btnReport?.addEventListener("click", openReportModal);
  reportModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === reportModal) closeReportModal();
  });

  listEl?.addEventListener("click", (e: MouseEvent) => {
    if (!(e.target instanceof Element)) return;
    const infoBtn = e.target.closest<HTMLButtonElement>(".ans-info-btn");
    if (infoBtn) {
      e.stopPropagation();
      const q = infoBtn.dataset.q;
      if (q) void openExplanationModal(q);
      return;
    }

    const bubble = e.target.closest<HTMLButtonElement>(".ans-bubble");
    if (!bubble) return;
    const row = bubble.closest<HTMLDivElement>(".ans-row");
    const q = row?.dataset.q;
    const opt = bubble.dataset.opt;
    if (!q || !opt) return;

    if (sheet.responses[q] === opt) {
      delete sheet.responses[q];
      delete sheet.responseTimestamps[q];
    } else {
      sheet.responses[q] = opt;
      sheet.responseTimestamps[q] = Date.now();
    }
    renderControls();
    renderStats();
    renderRows();
    schedulePush(true);
  });

  window.addEventListener("pagehide", () => flushPendingPush(true));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPendingPush(true);
  });

  // Apply initial open state
  setOpen(isOpen, false);

  return {
    toggle: () => setOpen(!isOpen),
    setOpen,
    syncUserPrefs() {
      try {
        setOpen(localStorage.getItem(getOpenStorageKey()) === "1", false);
      } catch {}
    },
    resetForLogout() {
      if (pushTimer) {
        clearTimeout(pushTimer);
        pushTimer = null;
      }
      pendingSync = null;
      clearKeyPending = false;
      activeDocUrl = null;
      activeDocTitle = "";
      sheet = createDefaultSheet();
      closeExplanationModal();
      closeReportModal();
      closeClearAnswersModal();
      setOpen(false, false);
      render();
    },
    syncActiveDoc,
    handleRemoteUpdate,
    onReconnect,
    isExplanationOpen,
    closeExplanationModal,
    isReportOpen,
    closeReportModal,
    isClearAnswersOpen,
    closeClearAnswersModal,
    flushPendingPush: () => flushPendingPush(true),
    clearIfMatches(docUrl: string) {
      removeLocalSheet(docUrl);
      if (pendingSync?.docUrl === docUrl) {
        if (pushTimer) clearTimeout(pushTimer);
        pushTimer = null;
        pendingSync = null;
      }
      if (activeDocUrl === docUrl) {
        activeDocUrl = null;
        activeDocTitle = "";
        sheet = createDefaultSheet();
        render();
      }
    },
  };
}
