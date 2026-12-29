import { GpuPdfViewport } from "./gpu-pdf-viewport.ts";
import type {
  DrawState,
  SearchMatch,
  ViewportLayoutMode,
  ViewportStateChange,
} from "./gpu-pdf-viewport.ts";
import { createAnswerSheetController } from "./answer-sheet.ts";
import { createPerformancePanelController } from "./performance-panel.ts";
import { fuzzyScore } from "./fuzzy-search.ts";
import type {
  AnswerSheetData,
  AppDrawState,
  PdfCategory,
  PenStyle,
  PersistedStroke,
  PublicUser,
  ViewportTool,
} from "./types.ts";

type PaneName = "primary" | "secondary";
type FilterCategory = Exclude<PdfCategory, "outros">;
type ScrollKey =
  | "h"
  | "j"
  | "k"
  | "l"
  | "arrowleft"
  | "arrowdown"
  | "arrowup"
  | "arrowright";
type ZoomAction = "in" | "out" | "reset";
type AuthMode = "login" | "request";

interface CatalogDoc {
  id: string;
  name: string;
  title: string;
  folder: string;
  sizeBytes: number;
  modifiedAt?: number;
  url: string;
  unsynced?: boolean;
}

interface CatalogResponse {
  root: string;
  totalFiles: number;
  totalBytes: number;
  files: CatalogDoc[];
}

interface DockRatioPos {
  xRatio: number;
  yRatio: number;
}

interface DockController {
  setPos(raw: unknown): void;
  layout(): void;
}

interface SyncedViewState {
  optionsOpen?: boolean;
  shaderMode?: number;
  layoutMode?: ViewportLayoutMode;
  tool?: ViewportTool;
  drawDockPos?: DockRatioPos | null;
  scrollDockPos?: DockRatioPos | null;
}

interface SyncedSearchState {
  catalogQuery?: string;
  hiddenCategories?: string[];
  hiddenCargos?: string[];
  stateFilter?: string[] | string;
  yearFilter?: string[] | string;
}

interface SyncedState {
  sidebarOpen?: boolean;
  sidebarWidth?: number;
  answerPanelWidth?: number;
  activePane?: PaneName;
  splitOpen?: boolean;
  primaryDoc?: CatalogDoc | null;
  secondaryDoc?: CatalogDoc | null;
  pages?: Record<string, number>;
  view?: SyncedViewState;
  search?: SyncedSearchState;
  draw?: Partial<AppDrawState>;
  updatedAt?: number;
}

interface ViewportStateSnapshot extends Partial<ViewportStateChange> {
  drawState?: DrawState;
}

interface AdminMessage {
  id: number | string;
  senderName: string;
  desiredUsername?: string;
  message: string;
  status: string;
  createdAt: string | number;
  clientIp?: string;
}

interface AdminMessagesResponse {
  pendingCount?: number;
  messages?: AdminMessage[];
}

interface AuthResponse {
  authenticated?: boolean;
  user?: PublicUser;
  pendingMessages?: number;
  error?: string;
}

interface ApiErrorResponse {
  error?: string;
}

interface UploadPdfResponse {
  catalog?: CatalogResponse;
  file?: CatalogDoc;
  error?: string;
}

interface DrawingsResponse {
  strokes?: PersistedStroke[];
}

interface SidebarDragState {
  pointerId: number;
  startX: number;
  startWidth: number;
}

interface DockDragState {
  pointerId: number;
  startX: number;
  startY: number;
  startLeft: number;
  startTop: number;
  lastX: number;
  lastY: number;
  moved: boolean;
}

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void | Promise<void>;
}

interface WebkitHTMLElement extends HTMLElement {
  webkitRequestFullscreen?: () => void | Promise<void>;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    mobile?: boolean;
  };
}

const $ = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
  document.getElementById(id) as T | null;

const $req = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as T;
};

const els = {
  sidebar: $req<HTMLElement>("sidebar"),
  sidebarResizer: $<HTMLElement>("sidebar-resizer"),
  sidebarBackdrop: $req<HTMLElement>("sidebar-backdrop"),
  catalogStats: $<HTMLElement>("catalog-stats"),
  sidebarCargoFilters: $<HTMLElement>("sidebar-cargo-filters"),
  sidebarCatFilters: $<HTMLElement>("sidebar-cat-filters"),
  filterStateWrap: $<HTMLElement>("filter-state-wrap"),
  filterStateBtn: $<HTMLButtonElement>("filter-state-btn"),
  filterStateLabel: $<HTMLElement>("filter-state-label"),
  filterStateMenu: $<HTMLElement>("filter-state-menu"),
  filterYearWrap: $<HTMLElement>("filter-year-wrap"),
  filterYearBtn: $<HTMLButtonElement>("filter-year-btn"),
  filterYearLabel: $<HTMLElement>("filter-year-label"),
  filterYearMenu: $<HTMLElement>("filter-year-menu"),
  sidebarFilters: $<HTMLElement>("sidebar-filters"),
  btnToggleFilter: $<HTMLButtonElement>("btn-toggle-filter"),
  catalogSearch: $req<HTMLInputElement>("catalog-search"),
  catalogList: $req<HTMLElement>("catalog-list"),
  userBar: $<HTMLElement>("user-bar"),
  userDisplay: $<HTMLElement>("user-display"),
  btnLogout: $<HTMLButtonElement>("btn-logout"),
  btnAppInfo: $<HTMLButtonElement>("btn-app-info"),
  appInfoModal: $<HTMLElement>("app-info-modal"),
  appInfoDbStats: $<HTMLElement>("app-info-db-stats"),
  btnChangePassword: $<HTMLButtonElement>("btn-change-password"),
  passwordModal: $<HTMLElement>("password-modal"),
  passwordForm: $<HTMLFormElement>("password-form"),
  pwCurrent: $<HTMLInputElement>("pw-current"),
  pwNew: $<HTMLInputElement>("pw-new"),
  pwConfirm: $<HTMLInputElement>("pw-confirm"),
  pwError: $<HTMLElement>("pw-error"),
  pwSuccess: $<HTMLElement>("pw-success"),
  pwSubmit: $<HTMLButtonElement>("pw-submit"),
  btnAdminMessages: $<HTMLButtonElement>("btn-admin-messages"),
  adminMsgBadge: $<HTMLElement>("admin-msg-badge"),
  messagesModal: $<HTMLElement>("messages-modal"),
  messagesList: $<HTMLElement>("messages-list"),
  btnMessagesRefresh: $<HTMLButtonElement>("btn-messages-refresh"),
  authOverlay: $<HTMLElement>("auth-overlay"),
  authForm: $<HTMLFormElement>("auth-form"),
  authTabLogin: $<HTMLButtonElement>("auth-tab-login"),
  authTabRegister: $<HTMLButtonElement>("auth-tab-request"),
  requestForm: $<HTMLFormElement>("request-form"),
  reqWebsite: $<HTMLInputElement>("req-website"),
  reqName: $<HTMLInputElement>("req-name"),
  reqDesiredUser: $<HTMLInputElement>("req-desired-user"),
  reqMessage: $<HTMLTextAreaElement>("req-message"),
  reqCharCount: $<HTMLElement>("req-char-count"),
  reqError: $<HTMLElement>("req-error"),
  reqSuccess: $<HTMLElement>("req-success"),
  reqSubmit: $<HTMLButtonElement>("req-submit"),
  authUsername: $<HTMLInputElement>("auth-username"),
  authPassword: $<HTMLInputElement>("auth-password"),
  authError: $<HTMLElement>("auth-error"),
  authSubmit: $<HTMLButtonElement>("auth-submit"),
  localFileInput: $req<HTMLInputElement>("local-file-input"),
  btnEmptyUpload: $<HTMLButtonElement>("btn-empty-upload"),
  emptyPrimary: $<HTMLElement>("empty-primary"),

  workspace: document.querySelector<HTMLElement>(".workspace"),
  toolbar: document.querySelector<HTMLElement>(".toolbar"),
  btnToggleSidebar: $req<HTMLButtonElement>("btn-toggle-sidebar"),
  btnToggleOptions: $<HTMLButtonElement>("btn-toggle-options"),

  btnPrevPage: $req<HTMLButtonElement>("btn-prev-page"),
  inputPage: $req<HTMLInputElement>("input-page"),
  labelNumPages: $req<HTMLElement>("label-num-pages"),
  btnNextPage: $req<HTMLButtonElement>("btn-next-page"),

  btnZoomOut: $req<HTMLButtonElement>("btn-zoom-out"),
  labelZoom: $req<HTMLElement>("label-zoom"),
  btnZoomIn: $req<HTMLButtonElement>("btn-zoom-in"),

  btnToolSelect: $req<HTMLButtonElement>("btn-tool-select"),
  btnToolPan: $req<HTMLButtonElement>("btn-tool-pan"),
  btnToolPen: $req<HTMLButtonElement>("btn-tool-pen"),
  btnToolHighlighter: $req<HTMLButtonElement>("btn-tool-highlighter"),
  btnToolEraser: $req<HTMLButtonElement>("btn-tool-eraser"),

  drawDock: $req<HTMLElement>("draw-dock"),
  scrollDock: $req<HTMLElement>("scroll-dock"),
  btnScrollUp: $<HTMLButtonElement>("btn-scroll-up"),
  btnScrollDown: $<HTMLButtonElement>("btn-scroll-down"),
  viewportGrid: $<HTMLElement>("viewport-grid"),
  answerResizer: $<HTMLElement>("answer-resizer"),
  answerPanel: $<HTMLElement>("answer-panel"),
  drawSwatches: $req<HTMLElement>("draw-swatches"),
  inputDrawColor: $req<HTMLInputElement>("input-draw-color"),
  inputDrawWidth: $req<HTMLInputElement>("input-draw-width"),
  labelDrawWidth: $req<HTMLElement>("label-draw-width"),
  btnPenStyle: $<HTMLButtonElement>("btn-pen-style"),
  btnPenOnly: $<HTMLButtonElement>("btn-pen-only"),
  btnDrawUndo: $req<HTMLButtonElement>("btn-draw-undo"),
  btnDrawRedo: $req<HTMLButtonElement>("btn-draw-redo"),
  btnDrawClear: $req<HTMLButtonElement>("btn-draw-clear"),
  clearPageModal: $<HTMLElement>("clear-page-modal"),
  clearPageDesc: $<HTMLElement>("clear-page-desc"),
  btnClearPageCancel: $<HTMLButtonElement>("btn-clear-page-cancel"),
  btnClearPageConfirm: $<HTMLButtonElement>("btn-clear-page-confirm"),

  btnShaderToggle: $req<HTMLButtonElement>("btn-shader-toggle"),

  btnSearchToggle: $req<HTMLButtonElement>("btn-search-toggle"),
  searchBar: $req<HTMLElement>("search-bar"),
  pdfSearchInput: $req<HTMLInputElement>("pdf-search-input"),
  pdfSearchStatus: $req<HTMLElement>("pdf-search-status"),
  btnSearchPrev: $req<HTMLButtonElement>("btn-search-prev"),
  btnSearchNext: $req<HTMLButtonElement>("btn-search-next"),
  btnSearchClose: $req<HTMLButtonElement>("btn-search-close"),
  btnFullscreen: $req<HTMLButtonElement>("btn-fullscreen"),
  btnExitFullscreen: $req<HTMLButtonElement>("btn-exit-fullscreen"),

  panePrimary: $req<HTMLElement>("pane-primary"),
  paneSecondary: $req<HTMLElement>("pane-secondary"),
  secondaryTitle: $req<HTMLElement>("secondary-title"),
  btnCloseSecondary: $req<HTMLButtonElement>("btn-close-secondary"),
  stagePrimary: $req<HTMLElement>("stage-primary"),
  stageSecondary: $req<HTMLElement>("stage-secondary"),
  loadingPrimary: $req<HTMLElement>("loading-primary"),
  loadingSecondary: $req<HTMLElement>("loading-secondary"),

  dropOverlay: $req<HTMLElement>("drop-overlay"),
};

type FilterCargo = "analista" | "tecnico" | "outro";

const VALID_FILTER_CARGOS = new Set<string>(["analista", "tecnico", "outro"]);

function isFilterCargo(cargo: string): cargo is FilterCargo {
  return VALID_FILTER_CARGOS.has(cargo);
}

let catalogData: CatalogResponse | null = { root: "", totalFiles: 0, totalBytes: 0, files: [] };
let visibleCatalogFiles: CatalogDoc[] = [];
let searchFilter = "";
let hiddenCategories = new Set<FilterCategory>(["edital", "gabarito", "discursiva"]);
let hiddenCargos = new Set<FilterCargo>();
let stateFilters = new Set<string>();
let yearFilters = new Set<string>();
let availableStates: string[] = [];
let availableYears: string[] = [];

function replaceMultiFilterSet(target: Set<string>, val: unknown): void {
  target.clear();
  if (Array.isArray(val)) {
    for (const item of val) {
      if (typeof item === "string" && item.length > 0) target.add(item);
    }
  } else if (typeof val === "string" && val.length > 0) {
    target.add(val);
  }
}

const VALID_FILTER_CATEGORIES = new Set<string>([
  "edital",
  "gabarito",
  "objetiva",
  "discursiva",
]);

function isFilterCategory(cat: string): cat is FilterCategory {
  return VALID_FILTER_CATEGORIES.has(cat);
}

const VALID_VIEWPORT_TOOLS = new Set<string>([
  "select",
  "pan",
  "pen",
  "highlighter",
  "eraser",
]);

function isViewportTool(tool: string): tool is ViewportTool {
  return VALID_VIEWPORT_TOOLS.has(tool);
}

const BR_UFS = new Set<string>([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
]);

const TRT_REGION_UF: Record<number, string> = {
  1: "RJ", 2: "SP", 3: "MG", 4: "RS", 5: "BA", 6: "PE",
  7: "CE", 8: "PA", 9: "PR", 10: "DF", 11: "AM", 12: "SC",
  13: "PB", 14: "RO", 15: "SP", 16: "MA", 17: "ES", 18: "GO",
  19: "AL", 20: "SE", 21: "RN", 22: "PI", 23: "MT", 24: "MS",
};

const CITY_TO_UF: ReadonlyArray<readonly [RegExp, string]> = [
  [/CUIAB[AÁ]/, "MT"],
  [/MOSSOR[OÓ]/, "RN"],
  [/FLORIAN[OÓ]POLIS/, "SC"],
  [/SALVADOR/, "BA"],
  [/RECIFE/, "PE"],
  [/FORTALEZA/, "CE"],
  [/CURITIBA/, "PR"],
  [/MANAUS/, "AM"],
  [/BEL[EÉ]M/, "PA"],
  [/GOI[AÂ]NIA/, "GO"],
  [/NATAL/, "RN"],
  [/MACEI[OÓ]/, "AL"],
  [/ARACAJU/, "SE"],
  [/TERESINA/, "PI"],
  [/JO[AÃ]O[\s_]+PESSOA/, "PB"],
  [/CAMPO[\s_]+GRANDE/, "MS"],
  [/PORTO[\s_]+ALEGRE/, "RS"],
  [/BELO[\s_]+HORIZONTE/, "MG"],
  [/S[AÃ]O[\s_]+LU[IÍ]S/, "MA"],
  [/VIT[OÓ]RIA/, "ES"],
  [/BRAS[IÍ]LIA/, "DF"],
  [/S[AÃ]O[\s_]+PAULO/, "SP"],
  [/RIO[\s_]+DE[\s_]+JANEIRO/, "RJ"],
];

function getFileYear(file: Pick<CatalogDoc, "folder" | "name" | "title">): string {
  const src = `${file.folder || ""} ${file.name || ""} ${file.title || ""}`;
  const m = src.match(/(?:^|[^0-9])(20\d{2})(?:[^0-9]|$)/);
  return m?.[1] ?? "";
}

function getFileState(file: Pick<CatalogDoc, "folder" | "name">): string {
  const folder = String(file.folder || "").toUpperCase();
  const name = String(file.name || "").toUpperCase();
  const combined = `${folder} ${name}`;

  const nameUf = name.match(/-\s*([A-Z]{2})\s*-\s*20\d{2}/);
  if (nameUf?.[1] && BR_UFS.has(nameUf[1])) return nameUf[1];

  const trtMatch = combined.match(/(?:^|[^A-Z0-9])TRT\s*[-_]?\s*(\d{1,2})(?:[^0-9]|$)/);
  if (trtMatch?.[1]) {
    const uf = TRT_REGION_UF[Number(trtMatch[1])];
    if (uf) return uf;
  }
  if (/(?:^|[^A-Z0-9])TRF\s*[-_]?\s*6(?:[^0-9]|$)/.test(combined)) return "MG";

  const folderParts = folder.split(/[_\s-]+/);
  for (const part of folderParts) {
    if (BR_UFS.has(part)) return part;
  }
  for (const part of folderParts) {
    if (/^(TJ|MP|UF|TCE|TRE|TRF|SEFAZ|PG|PC|PM|DP|CM|ALE)([A-Z]{2})$/.test(part)) {
      const uf = part.slice(-2);
      if (BR_UFS.has(uf)) return uf;
    }
  }
  for (const [re, uf] of CITY_TO_UF) {
    if (re.test(combined)) return uf;
  }
  return "Federal";
}

function formatMultiFilterLabel(
  selected: Set<string>,
  placeholder: string,
  pluralUnit: string
): string {
  const count = selected.size;
  if (count === 0) return placeholder;
  if (count === 1) return [...selected][0] || placeholder;
  if (count === 2) return [...selected].join(", ");
  return `${count} ${pluralUnit}`;
}

function closeMultiFilterMenus(): void {
  for (const [btn, menu] of [
    [els.filterStateBtn, els.filterStateMenu],
    [els.filterYearBtn, els.filterYearMenu],
  ] as const) {
    menu?.classList.add("hidden");
    btn?.setAttribute("aria-expanded", "false");
  }
}

function renderMultiFilterMenu(
  menu: HTMLElement | null,
  btn: HTMLButtonElement | null,
  labelEl: HTMLElement | null,
  options: string[],
  selected: Set<string>,
  placeholder: string,
  pluralUnit: string
): void {
  if (labelEl) {
    labelEl.textContent = formatMultiFilterLabel(selected, placeholder, pluralUnit);
  }
  if (btn) {
    btn.classList.toggle("is-active", selected.size > 0);
  }
  if (!menu) return;
  const parts: string[] = [];
  if (selected.size > 0) {
    parts.push(`<button type="button" class="multi-filter-clear">Limpar seleção</button>`);
  }
  for (const opt of options) {
    const checked = selected.has(opt) ? " checked" : "";
    const esc = escapeHtml(opt);
    parts.push(
      `<label class="multi-filter-opt" role="option" aria-selected="${selected.has(opt)}"><input type="checkbox" value="${esc}"${checked} /><span>${esc}</span></label>`
    );
  }
  menu.innerHTML = parts.join("");
}

function syncFacetSelects(): void {
  const files = catalogData?.files || [];
  const stateSet = new Set<string>();
  const yearSet = new Set<string>();
  for (const f of files) {
    stateSet.add(getFileState(f));
    const yr = getFileYear(f);
    if (yr) yearSet.add(yr);
  }
  availableStates = [...stateSet].sort((a, b) => {
    if (a === "Federal") return -1;
    if (b === "Federal") return 1;
    return a.localeCompare(b, "pt-BR");
  });
  availableYears = [...yearSet].sort((a, b) => b.localeCompare(a));

  for (const s of [...stateFilters]) {
    if (!stateSet.has(s)) stateFilters.delete(s);
  }
  for (const y of [...yearFilters]) {
    if (!yearSet.has(y)) yearFilters.delete(y);
  }

  renderMultiFilterMenu(
    els.filterStateMenu,
    els.filterStateBtn,
    els.filterStateLabel,
    availableStates,
    stateFilters,
    "Estado(s)...",
    "estados"
  );
  renderMultiFilterMenu(
    els.filterYearMenu,
    els.filterYearBtn,
    els.filterYearLabel,
    availableYears,
    yearFilters,
    "Ano(s)...",
    "anos"
  );
}

let activePane: PaneName = "primary";
const activeFiles: Record<PaneName, CatalogDoc | null> = { primary: null, secondary: null };
let searchMatches: SearchMatch[] = [];
let searchIdx = 0;
let searchRunId = 0;
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

// Cross-device server-persisted state + SSE real-time sync
const CLIENT_ID = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
let serverState: SyncedState | null = null;
let isApplyingRemote = false;
let pendingStatePatch: SyncedState | null = null;
let statePatchTimer: ReturnType<typeof setTimeout> | null = null;

function isObj(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

function mergeDeep<T extends object>(base: T | null | undefined, patch: Partial<T> | null | undefined): T {
  const out: Record<string, unknown> = { ...(base as Record<string, unknown> | undefined) };
  for (const [k, v] of Object.entries((patch || {}) as Record<string, unknown>)) {
    const existing = out[k];
    if (isObj(v) && isObj(existing)) {
      out[k] = mergeDeep(existing, v);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

function flushStatePatch(): void {
  statePatchTimer = null;
  if (!pendingStatePatch || !currentUser) return;
  const patch = pendingStatePatch;
  pendingStatePatch = null;
  fetch("/api/state", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ patch, clientId: CLIENT_ID }),
  }).catch((err: unknown) => console.warn("[sync] PATCH /api/state falhou:", err));
}

function pushState(patch: SyncedState, delayMs = 0): void {
  if (isApplyingRemote || !currentUser) return;
  serverState = mergeDeep<SyncedState>(serverState, patch);
  pendingStatePatch = mergeDeep<SyncedState>(pendingStatePatch, patch);
  if (delayMs <= 0) {
    if (statePatchTimer) clearTimeout(statePatchTimer);
    flushStatePatch();
    return;
  }
  if (statePatchTimer) clearTimeout(statePatchTimer);
  statePatchTimer = setTimeout(flushStatePatch, delayMs);
}

function pushDrawings(docUrl: string | null, strokes: PersistedStroke[]): void {
  if (isApplyingRemote || !currentUser || !docUrl) return;
  fetch(`/api/drawings/${encodeURIComponent(docUrl)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ strokes, clientId: CLIENT_ID }),
  })
    .then((res) => {
      if (!res.ok) console.warn(`[sync] PUT /api/drawings falhou (${res.status})`);
    })
    .catch((err: unknown) => console.warn("[sync] PUT /api/drawings erro:", err));
}

async function syncDrawingsFromServer(vp: GpuPdfViewport, docUrl: string | null): Promise<void> {
  if (!docUrl || docUrl.startsWith("local://")) return;
  try {
    const res = await fetch(`/api/drawings/${encodeURIComponent(docUrl)}`);
    if (!res.ok) return;
    const data = (await res.json()) as DrawingsResponse;
    if (vp.docUrl !== docUrl) return;
    const serverStrokes = Array.isArray(data.strokes) ? data.strokes : [];
    const localStrokes = vp.getStrokesSnapshot();
    if (serverStrokes.length > 0) {
      isApplyingRemote = true;
      try {
        vp.replaceStrokes(serverStrokes);
      } finally {
        isApplyingRemote = false;
      }
    } else if (localStrokes.length > 0) {
      pushDrawings(docUrl, localStrokes);
    }
  } catch {}
}

function findCatalogDoc(docRef: Pick<CatalogDoc, "url" | "id"> | null | undefined): CatalogDoc | null {
  if (!catalogData || !docRef) return null;
  return (
    catalogData.files.find(
      (f) => f.url === docRef.url || (Boolean(docRef.id) && f.id === docRef.id)
    ) || null
  );
}

const drawerMq = window.matchMedia("(max-width: 1024px)");
const compactToolbarMq = window.matchMedia("(max-width: 900px)");

function isDrawerLayout(): boolean {
  return drawerMq.matches;
}

function isMobileLayout(): boolean {
  return compactToolbarMq.matches;
}

const SIDEBAR_MIN_WIDTH = 240;
const SIDEBAR_DEFAULT_WIDTH = 320;
const SIDEBAR_MAX_WIDTH = 720;
let preferredSidebarWidth = SIDEBAR_DEFAULT_WIDTH;

function getSidebarMaxWidth(): number {
  return Math.max(
    SIDEBAR_MIN_WIDTH,
    Math.min(SIDEBAR_MAX_WIDTH, Math.floor(window.innerWidth * 0.65))
  );
}

function clampSidebarWidth(width: number): number {
  const num =
    typeof width === "number" && Number.isFinite(width)
      ? Math.round(width)
      : SIDEBAR_DEFAULT_WIDTH;
  return Math.max(SIDEBAR_MIN_WIDTH, Math.min(getSidebarMaxWidth(), num));
}

function setSidebarWidth(width: number, sync = true, delayMs = 0): void {
  const raw =
    typeof width === "number" && Number.isFinite(width)
      ? Math.round(width)
      : SIDEBAR_DEFAULT_WIDTH;
  const normalized = Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, raw));
  preferredSidebarWidth = normalized;
  const visual = clampSidebarWidth(normalized);
  els.sidebar.style.setProperty("--sidebar-width", `${visual}px`);
  if (els.sidebarResizer) {
    els.sidebarResizer.setAttribute("aria-valuemin", String(SIDEBAR_MIN_WIDTH));
    els.sidebarResizer.setAttribute("aria-valuemax", String(getSidebarMaxWidth()));
    els.sidebarResizer.setAttribute("aria-valuenow", String(visual));
  }
  if (sync) {
    pushState({ sidebarWidth: normalized }, delayMs);
  }
}

function initSidebarResizer(): void {
  const resizer = els.sidebarResizer;
  if (!resizer) return;
  let dragState: SidebarDragState | null = null;

  const stopDrag = (commit: boolean): void => {
    if (!dragState) return;
    const { pointerId, startWidth } = dragState;
    dragState = null;
    els.sidebar.classList.remove("resizing");
    resizer.classList.remove("is-dragging");
    document.body.classList.remove("is-resizing-sidebar");
    try {
      if (resizer.hasPointerCapture(pointerId)) resizer.releasePointerCapture(pointerId);
    } catch {}
    if (commit) {
      const finalWidth = Math.round(els.sidebar.getBoundingClientRect().width);
      if (Math.abs(finalWidth - startWidth) >= 1) {
        setSidebarWidth(finalWidth, true, 0);
        scheduleAutoFitWidth(0);
      }
    }
  };

  resizer.addEventListener("pointerdown", (e: PointerEvent) => {
    if (isDrawerLayout() || els.sidebar.classList.contains("collapsed")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    const startWidth = els.sidebar.getBoundingClientRect().width;
    dragState = { pointerId: e.pointerId, startX: e.clientX, startWidth };
    els.sidebar.classList.add("resizing");
    resizer.classList.add("is-dragging");
    document.body.classList.add("is-resizing-sidebar");
    try {
      resizer.setPointerCapture(e.pointerId);
    } catch {}
  });

  resizer.addEventListener("pointermove", (e: PointerEvent) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    setSidebarWidth(dragState.startWidth + (e.clientX - dragState.startX), false);
  });

  resizer.addEventListener("pointerup", (e: PointerEvent) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    stopDrag(true);
  });

  resizer.addEventListener("pointercancel", (e: PointerEvent) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    stopDrag(true);
  });

  resizer.addEventListener("lostpointercapture", () => {
    stopDrag(true);
  });

  resizer.addEventListener("dblclick", () => {
    if (isDrawerLayout() || els.sidebar.classList.contains("collapsed")) return;
    setSidebarWidth(SIDEBAR_DEFAULT_WIDTH, true);
    scheduleAutoFitWidth(0);
  });

  resizer.addEventListener("keydown", (e: KeyboardEvent) => {
    if (isDrawerLayout() || els.sidebar.classList.contains("collapsed")) return;
    const step = e.shiftKey ? 48 : 16;
    const current = clampSidebarWidth(preferredSidebarWidth);
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSidebarWidth(current - step, true, 120);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSidebarWidth(current + step, true, 120);
    } else if (e.key === "Home" || e.key === "Enter") {
      e.preventDefault();
      setSidebarWidth(SIDEBAR_DEFAULT_WIDTH, true);
    }
  });

  window.addEventListener("resize", () => {
    const visual = clampSidebarWidth(preferredSidebarWidth);
    els.sidebar.style.setProperty("--sidebar-width", `${visual}px`);
    resizer.setAttribute("aria-valuemax", String(getSidebarMaxWidth()));
    resizer.setAttribute("aria-valuenow", String(visual));
  });
}

let autoFitTimer: ReturnType<typeof setTimeout> | null = null;
let autoFitRaf1: number | null = null;
let autoFitRaf2: number | null = null;

function cancelPendingAutoFit(): void {
  if (autoFitTimer !== null) {
    clearTimeout(autoFitTimer);
    autoFitTimer = null;
  }
  if (autoFitRaf1 !== null) {
    cancelAnimationFrame(autoFitRaf1);
    autoFitRaf1 = null;
  }
  if (autoFitRaf2 !== null) {
    cancelAnimationFrame(autoFitRaf2);
    autoFitRaf2 = null;
  }
}

function runAutoFitWidth(): void {
  for (const vp of [primaryVp, secondaryVp]) {
    if (vp && vp.numPages > 0 && vp.layoutMode !== "grid") {
      vp._resize();
      vp.fitWidth(true);
    }
  }
}

function flushAutoFitAfterLayout(): void {
  cancelPendingAutoFit();
  autoFitRaf1 = requestAnimationFrame(() => {
    autoFitRaf1 = null;
    autoFitRaf2 = requestAnimationFrame(() => {
      autoFitRaf2 = null;
      runAutoFitWidth();
    });
  });
}

function scheduleAutoFitWidth(delayMs = 0): void {
  if (delayMs <= 0) {
    flushAutoFitAfterLayout();
    return;
  }
  cancelPendingAutoFit();
  autoFitTimer = setTimeout(() => {
    autoFitTimer = null;
    flushAutoFitAfterLayout();
  }, delayMs);
}

function setSidebarOpen(open: boolean, sync = true): void {
  const wasCollapsed = els.sidebar.classList.contains("collapsed");
  const nextCollapsed = !open;
  els.sidebar.classList.toggle("collapsed", nextCollapsed);
  els.sidebarBackdrop.classList.toggle("hidden", !open || !isDrawerLayout());
  if (sync) {
    pushState({ sidebarOpen: Boolean(open) });
  }
  if (wasCollapsed !== nextCollapsed && !isDrawerLayout()) {
    flushAutoFitAfterLayout();
  }
}

initSidebarResizer();

const ANSWER_MIN_WIDTH = 260;
const ANSWER_DEFAULT_WIDTH = 336;
const ANSWER_MAX_WIDTH = 680;
let preferredAnswerWidth = ANSWER_DEFAULT_WIDTH;

function getAnswerMaxWidth(): number {
  return Math.max(
    ANSWER_MIN_WIDTH,
    Math.min(ANSWER_MAX_WIDTH, Math.floor(window.innerWidth * 0.6))
  );
}

function clampAnswerWidth(width: number): number {
  const num =
    typeof width === "number" && Number.isFinite(width)
      ? Math.round(width)
      : ANSWER_DEFAULT_WIDTH;
  return Math.max(ANSWER_MIN_WIDTH, Math.min(getAnswerMaxWidth(), num));
}

function setAnswerWidth(width: number, sync = true, delayMs = 0): void {
  const raw =
    typeof width === "number" && Number.isFinite(width)
      ? Math.round(width)
      : ANSWER_DEFAULT_WIDTH;
  const normalized = Math.max(ANSWER_MIN_WIDTH, Math.min(ANSWER_MAX_WIDTH, raw));
  preferredAnswerWidth = normalized;
  const visual = clampAnswerWidth(normalized);
  els.answerPanel?.style.setProperty("--answer-width", `${visual}px`);
  if (els.answerResizer) {
    els.answerResizer.setAttribute("aria-valuemin", String(ANSWER_MIN_WIDTH));
    els.answerResizer.setAttribute("aria-valuemax", String(getAnswerMaxWidth()));
    els.answerResizer.setAttribute("aria-valuenow", String(visual));
  }
  if (sync) {
    pushState({ answerPanelWidth: normalized }, delayMs);
  }
}

function initAnswerResizer(): void {
  const resizer = els.answerResizer;
  const panel = els.answerPanel;
  if (!resizer || !panel) return;
  let dragState: SidebarDragState | null = null;

  const stopDrag = (commit: boolean): void => {
    if (!dragState) return;
    const { pointerId, startWidth } = dragState;
    dragState = null;
    resizer.classList.remove("is-dragging");
    document.body.classList.remove("is-resizing-answer");
    try {
      if (resizer.hasPointerCapture(pointerId)) resizer.releasePointerCapture(pointerId);
    } catch {}
    if (commit) {
      const finalWidth = Math.round(panel.getBoundingClientRect().width);
      if (Math.abs(finalWidth - startWidth) >= 1) {
        setAnswerWidth(finalWidth, true, 0);
        scheduleAutoFitWidth(0);
      }
    }
  };

  resizer.addEventListener("pointerdown", (e: PointerEvent) => {
    if (isDrawerLayout() || panel.classList.contains("hidden")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    const startWidth = panel.getBoundingClientRect().width;
    dragState = { pointerId: e.pointerId, startX: e.clientX, startWidth };
    resizer.classList.add("is-dragging");
    document.body.classList.add("is-resizing-answer");
    try {
      resizer.setPointerCapture(e.pointerId);
    } catch {}
  });

  resizer.addEventListener("pointermove", (e: PointerEvent) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    setAnswerWidth(dragState.startWidth + (dragState.startX - e.clientX), false);
  });

  resizer.addEventListener("pointerup", (e: PointerEvent) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    stopDrag(true);
  });

  resizer.addEventListener("pointercancel", (e: PointerEvent) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    stopDrag(true);
  });

  resizer.addEventListener("lostpointercapture", () => stopDrag(true));

  resizer.addEventListener("dblclick", () => {
    if (isDrawerLayout() || panel.classList.contains("hidden")) return;
    setAnswerWidth(ANSWER_DEFAULT_WIDTH, true);
    scheduleAutoFitWidth(0);
  });

  resizer.addEventListener("keydown", (e: KeyboardEvent) => {
    if (isDrawerLayout() || panel.classList.contains("hidden")) return;
    const step = e.shiftKey ? 48 : 16;
    const current = clampAnswerWidth(preferredAnswerWidth);
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setAnswerWidth(current + step, true, 120);
      scheduleAutoFitWidth(0);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setAnswerWidth(current - step, true, 120);
      scheduleAutoFitWidth(0);
    } else if (e.key === "Home" || e.key === "Enter") {
      e.preventDefault();
      setAnswerWidth(ANSWER_DEFAULT_WIDTH, true);
      scheduleAutoFitWidth(0);
    }
  });

  window.addEventListener("resize", () => {
    const visual = clampAnswerWidth(preferredAnswerWidth);
    panel.style.setProperty("--answer-width", `${visual}px`);
    resizer.setAttribute("aria-valuemax", String(getAnswerMaxWidth()));
    resizer.setAttribute("aria-valuenow", String(visual));
  });
}

initAnswerResizer();

drawerMq.addEventListener("change", () => {
  const isOpen = !els.sidebar.classList.contains("collapsed");
  els.sidebarBackdrop.classList.toggle("hidden", !isOpen || !isDrawerLayout());
});

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeHtml(str: unknown): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createViewport(
  paneName: PaneName,
  stageEl: HTMLElement,
  loadingEl: HTMLElement
): GpuPdfViewport {
  const vp = new GpuPdfViewport(stageEl, {
    onStateChange: (state: ViewportStateSnapshot) => {
      if (state.loading !== undefined) {
        loadingEl.classList.toggle("hidden", !state.loading);
        const fill = loadingEl.querySelector<HTMLElement>(".loading-fill");
        if (fill && state.progress !== null && state.progress !== undefined) {
          fill.style.width = `${Math.max(10, state.progress)}%`;
        }
        if (state.loading === false && vp.docUrl) {
          const savedPage = serverState?.pages?.[vp.docUrl];
          if (
            typeof savedPage === "number" &&
            savedPage >= 1 &&
            savedPage <= vp.numPages &&
            savedPage !== vp.currentPage
          ) {
            vp.scrollToPage(savedPage, false);
          }
          syncDrawingsFromServer(vp, vp.docUrl);
        }
      }
      if (state.currentPage !== undefined && state.loading === undefined && vp.docUrl) {
        pushState({ pages: { [vp.docUrl]: state.currentPage } }, 180);
      }
      if (state.layoutMode === "stream" || state.layoutMode === "grid") {
        pushState({ view: { layoutMode: state.layoutMode } });
      }
      if (state.shaderMode !== undefined) {
        pushState({ view: { shaderMode: state.shaderMode } });
      }
      if (state.tool !== undefined) {
        pushState({ view: { tool: state.tool } });
      }
      if (paneName === activePane) {
        syncToolbarFromState(state);
      }
    },
    onStrokesChange: (docUrl: string | null, strokes: PersistedStroke[]) => {
      pushDrawings(docUrl, strokes);
    },
    onSearchMatchSelect: (match: SearchMatch, idx: number) => {
      if (paneName !== activePane) return;
      if (searchMatches.length === 0) return;
      const resolvedIdx =
        idx >= 0 && idx < searchMatches.length ? idx : searchMatches.indexOf(match);
      if (resolvedIdx >= 0) {
        const selected = searchMatches[resolvedIdx];
        if (selected) {
          searchIdx = resolvedIdx;
          els.pdfSearchStatus.textContent = `${searchIdx + 1}/${searchMatches.length}`;
          vp.focusSearchMatch(selected, searchMatches);
        }
      }
    },
  });
  return vp;
}

const primaryVp = createViewport("primary", els.stagePrimary, els.loadingPrimary);
let secondaryVp: GpuPdfViewport | null = null;

const answerSheet = createAnswerSheetController({
  clientId: CLIENT_ID,
  getActiveDoc: () => activeFiles[activePane] || null,
  onToggle: () => scheduleAutoFitWidth(0),
});

const performancePanel = createPerformancePanelController({
  onOpenDoc: (docUrl: string) => {
    const file = catalogData?.files?.find((f) => f.url === docUrl);
    if (file) openPdfInPane(activePane, file);
  },
});

function getActiveVp(): GpuPdfViewport {
  return activePane === "secondary" && secondaryVp ? secondaryVp : primaryVp;
}

function setActivePane(pane: PaneName, sync = true, focusViewport = true): void {
  if (pane === "secondary" && !secondaryVp) return;
  if (pane !== activePane) {
    primaryVp.setScrollInput(0, 0, false);
    if (secondaryVp) secondaryVp.setScrollInput(0, 0, false);
  }
  activePane = pane;
  els.panePrimary.classList.toggle("active-pane", pane === "primary");
  els.paneSecondary.classList.toggle("active-pane", pane === "secondary");
  const vp = getActiveVp();
  if (focusViewport) vp.focus();
  syncToolbarFromState({
    currentPage: vp.currentPage,
    numPages: vp.numPages,
    zoom: vp.zoom,
    layoutMode: vp.layoutMode,
    shaderMode: vp.shaderMode,
    tool: vp.interactionTool,
    drawState: vp.getDrawState(),
  });
  updateHeaderDocInfo();
  answerSheet.syncActiveDoc();
  if (sync) {
    pushState({ activePane: pane });
  }
}

function syncToolbarFromState(state: ViewportStateSnapshot): void {
  if (state.numPages !== undefined) {
    els.labelNumPages.textContent = `/ ${state.numPages}`;
    els.inputPage.max = String(Math.max(1, state.numPages));
  }
  if (state.currentPage !== undefined && document.activeElement !== els.inputPage) {
    els.inputPage.value = String(state.currentPage);
  }
  if (state.zoom !== undefined) {
    els.labelZoom.textContent = `${Math.round(state.zoom * 100)}%`;
    const vp = getActiveVp();
    const mode = state.layoutMode ?? vp.layoutMode;
    els.btnZoomOut.disabled = mode !== "grid" && state.zoom <= vp.getMinZoom() + 0.001;
    els.btnZoomIn.disabled = mode !== "grid" && state.zoom >= vp.getMaxZoom() - 0.001;
  }
  if (state.tool !== undefined) {
    els.btnToolSelect.classList.toggle("active", state.tool === "select");
    els.btnToolPan.classList.toggle("active", state.tool === "pan");
    els.btnToolPen.classList.toggle("active", state.tool === "pen");
    els.btnToolHighlighter.classList.toggle("active", state.tool === "highlighter");
    els.btnToolEraser.classList.toggle("active", state.tool === "eraser");
    const isDraw =
      state.tool === "pen" || state.tool === "highlighter" || state.tool === "eraser";
    const isEraser = state.tool === "eraser";
    const wasHidden = els.drawDock.classList.contains("hidden");
    const wasEraser = els.drawDock.classList.contains("is-eraser");
    els.drawDock.classList.toggle("hidden", !isDraw);
    els.drawDock.classList.toggle("is-eraser", isEraser);
    if (isDraw && (wasHidden || wasEraser !== isEraser)) {
      requestAnimationFrame(() => layoutFloatingDocks());
    }
  }
  if (state.drawState) {
    const ds = state.drawState;
    const activeTool = state.tool ?? getActiveVp().interactionTool;
    const curColor = activeTool === "highlighter" ? ds.highlighterColor : ds.penColor;
    const curWidth = activeTool === "highlighter" ? ds.highlighterWidth : ds.penWidth;
    els.inputDrawColor.value = curColor;
    els.inputDrawWidth.value = String(curWidth);
    els.labelDrawWidth.textContent = curWidth.toFixed(1);
    if (ds.penStyle !== undefined && els.btnPenStyle) {
      const isFountain = ds.penStyle === "fountain";
      els.btnPenStyle.classList.toggle("active", isFountain);
      els.btnPenStyle.setAttribute("aria-pressed", String(isFountain));
    }
    if (ds.penOnlyMode !== undefined && els.btnPenOnly) {
      els.btnPenOnly.classList.toggle("active", Boolean(ds.penOnlyMode));
    }
    for (const sw of els.drawSwatches.querySelectorAll<HTMLElement>(".swatch")) {
      sw.classList.toggle("active", sw.dataset.color?.toLowerCase() === curColor.toLowerCase());
    }
    els.btnDrawUndo.disabled = !ds.canUndo;
    els.btnDrawRedo.disabled = !ds.canRedo;
    els.btnDrawClear.disabled = ds.pageStrokes === 0;
  }
  if (state.shaderMode !== undefined) {
    syncShaderToggleUi(state.shaderMode);
  }
}

function updateHeaderDocInfo(): void {
  const file = activeFiles[activePane];
  els.emptyPrimary?.classList.toggle("hidden", Boolean(activeFiles.primary));
  document.title = file
    ? `${file.title} — PDF Dispatcher`
    : "PDF Dispatcher — Leitor e Editor WebGL2";
}

function ensureSecondaryPane(): void {
  els.paneSecondary.classList.remove("hidden");
  if (!secondaryVp) {
    secondaryVp = createViewport("secondary", els.stageSecondary, els.loadingSecondary);
    secondaryVp.setShaderMode(primaryVp.shaderMode);
    secondaryVp.setSharpen(primaryVp.sharpen);
  }
}

function closeSecondaryPane(sync = true): void {
  els.paneSecondary.classList.add("hidden");
  if (activePane === "secondary") setActivePane("primary", sync);
  if (sync) {
    pushState({ splitOpen: false });
  }
}

function openPdfInPane(
  pane: PaneName,
  file: CatalogDoc,
  { sync = true, keepCatalogFocus = false }: { sync?: boolean; keepCatalogFocus?: boolean } = {}
): void {
  if (
    !keepCatalogFocus &&
    document.activeElement instanceof HTMLElement &&
    document.activeElement !== document.body
  ) {
    document.activeElement.blur();
  }
  if (pane === "secondary") ensureSecondaryPane();
  activeFiles[pane] = file;
  if (pane === activePane) resetSearchState();

  const vp = pane === "secondary" && secondaryVp ? secondaryVp : primaryVp;
  vp.loadPdf(file.url, file.title);
  if (pane === "secondary") {
    els.secondaryTitle.textContent = file.folder ? `${file.folder} — ${file.title}` : file.title;
  }
  setActivePane(pane, sync, !keepCatalogFocus);
  renderCatalog();
  if (keepCatalogFocus) {
    const idx = visibleCatalogFiles.findIndex((f) => f.url === file.url);
    if (idx >= 0) {
      const activeRow = els.catalogList.querySelectorAll<HTMLElement>(".file-row")[idx];
      activeRow?.scrollIntoView({ block: "nearest" });
    }
  }
  if (sync && !file.url.startsWith("local://")) {
    const docRef: CatalogDoc = {
      id: file.id,
      name: file.name,
      title: file.title,
      folder: file.folder,
      sizeBytes: file.sizeBytes,
      url: file.url,
    };
    if (pane === "secondary") {
      pushState({ secondaryDoc: docRef, splitOpen: true });
    } else {
      pushState({ primaryDoc: docRef });
    }
  }
}

function clearPaneIfMatches(docUrl: string): void {
  const panes: PaneName[] = ["primary", "secondary"];
  for (const pane of panes) {
    if (activeFiles[pane]?.url === docUrl) {
      activeFiles[pane] = null;
      if (pane === "primary") {
        primaryVp.docUrl = null;
        els.labelNumPages.textContent = "/ 0";
        els.inputPage.value = "1";
      } else {
        closeSecondaryPane(false);
      }
    }
  }
  updateHeaderDocInfo();
  answerSheet.clearIfMatches(docUrl);
}

async function deleteLibraryFile(file: CatalogDoc): Promise<void> {
  if (!confirm(`Remover "${file.title}" da biblioteca e apagar suas anotações?`)) return;
  const rel = file.id.split("/").map(encodeURIComponent).join("/");
  try {
    const res = await fetch(`/api/pdfs/${rel}`, { method: "DELETE" });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as ApiErrorResponse;
      alert(err.error || "Não foi possível remover o PDF.");
      return;
    }
    clearPaneIfMatches(file.url);
    await refreshCatalog();
  } catch {
    alert("Erro de conexão ao remover o PDF.");
  }
}

function getFileCategories(file: Pick<CatalogDoc, "title" | "name">): PdfCategory[] {
  const raw = `${file.title || ""} ${file.name || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (/(?:^|[^a-z])edital(?:[^a-z]|$)/.test(raw)) {
    return ["edital"];
  }
  if (/resposta/.test(raw)) {
    return ["gabarito"];
  }
  if (/(?:^|[^a-z])(cronograma|anexo|convocacao)(?:[^a-z]|$)/.test(raw)) {
    return ["outros"];
  }
  const hasGabaritoWord = /gabarito|alteracoes[_ ]gabaritos/.test(raw);
  const isGabaritoDoc =
    /gabarito[_ ]definitiv[ao]|gabarito[_ ]oficial|gabarito[_ ]extraoficial|alteracoes[_ ]gabaritos/.test(
      raw
    ) || (hasGabaritoWord && !/objetiv/.test(raw));
  if (isGabaritoDoc) {
    return ["gabarito"];
  }
  const hasObj = /objetiv|caderno|prova/.test(raw);
  const hasDisc = /discursiv|pratica|espelho|padrao[_ ]resposta|redacao/.test(raw);
  if (hasObj && !hasDisc) return ["objetiva"];
  const cats: PdfCategory[] = [];
  if (/objetiv/.test(raw)) cats.push("objetiva");
  if (hasDisc) cats.push("discursiva");
  return cats.length > 0 ? cats : ["outros"];
}

function isFileVisibleByCategory(file: Pick<CatalogDoc, "title" | "name">): boolean {
  if (hiddenCategories.size === 0) return true;
  const cats = getFileCategories(file);
  return cats.some((c) => c !== "outros" && !hiddenCategories.has(c));
}

function syncCategoryToggleButtons(): void {
  if (!els.sidebarCatFilters) return;
  for (const btn of els.sidebarCatFilters.querySelectorAll<HTMLElement>(".cat-toggle-btn")) {
    const cat = btn.dataset.cat;
    const hidden = Boolean(cat && isFilterCategory(cat) && hiddenCategories.has(cat));
    btn.classList.toggle("is-visible", !hidden);
    btn.classList.toggle("is-hidden", hidden);
    btn.setAttribute("aria-pressed", String(!hidden));
  }
}

function getFileCargos(file: Pick<CatalogDoc, "title" | "name">): FilterCargo[] {
  const raw = `${file.title || ""} ${file.name || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const isAnalista = /analista/.test(raw);
  const isTecnico = /tecnico/.test(raw);
  const cargos: FilterCargo[] = [];
  if (isAnalista) cargos.push("analista");
  if (isTecnico) cargos.push("tecnico");
  return cargos.length > 0 ? cargos : ["outro"];
}

function isFileVisibleByCargo(file: Pick<CatalogDoc, "title" | "name">): boolean {
  if (hiddenCargos.size === 0) return true;
  return getFileCargos(file).some((c) => !hiddenCargos.has(c));
}

function syncCargoToggleButtons(): void {
  if (!els.sidebarCargoFilters) return;
  for (const btn of els.sidebarCargoFilters.querySelectorAll<HTMLElement>(".cat-toggle-btn")) {
    const cargo = btn.dataset.cargo;
    const hidden = Boolean(cargo && isFilterCargo(cargo) && hiddenCargos.has(cargo));
    btn.classList.toggle("is-visible", !hidden);
    btn.classList.toggle("is-hidden", hidden);
    btn.setAttribute("aria-pressed", String(!hidden));
  }
}

function renderCatalog(): void {
  const files = catalogData?.files || [];
  const facetFiltered = files.filter((f) => {
    if (!isFileVisibleByCategory(f)) return false;
    if (!isFileVisibleByCargo(f)) return false;
    if (stateFilters.size > 0 && !stateFilters.has(getFileState(f))) return false;
    if (yearFilters.size > 0 && !yearFilters.has(getFileYear(f))) return false;
    return true;
  });

  const q = searchFilter.trim();
  let matched: CatalogDoc[];
  if (!q) {
    matched = facetFiltered;
  } else {
    const scored: Array<{ f: CatalogDoc; score: number; idx: number }> = [];
    for (let i = 0; i < facetFiltered.length; i++) {
      const f = facetFiltered[i];
      if (!f) continue;
      const hay = `${f.folder || ""} ${f.title || ""} ${f.name || ""}`;
      const score = fuzzyScore(hay, q);
      if (score > 0) scored.push({ f, score, idx: i });
    }
    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    matched = scored.map((item) => item.f);
  }

  if (els.catalogStats) {
    const hasFacetFilter =
      hiddenCategories.size > 0 ||
      hiddenCargos.size > 0 ||
      stateFilters.size > 0 ||
      yearFilters.size > 0;
    els.catalogStats.textContent =
      files.length === 0
        ? "Biblioteca vazia"
        : hasFacetFilter
          ? `${matched.length}/${files.length} PDFs • ${formatBytes(catalogData?.totalBytes || 0)}`
          : `${files.length} PDF${files.length === 1 ? "" : "s"} • ${formatBytes(catalogData?.totalBytes || 0)}`;
  }

  visibleCatalogFiles = matched;
  els.catalogList.innerHTML = "";
  els.catalogList.removeAttribute("aria-activedescendant");
  if (matched.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-library";
    if (files.length === 0) {
      empty.innerHTML = `
        <p>Nenhum PDF na biblioteca ainda.</p>
        <p class="muted">Arraste arquivos PDF para a janela ou use o botão abaixo.</p>
        <button type="button" class="btn-upload-primary">Adicionar PDF</button>
      `;
      empty
        .querySelector<HTMLButtonElement>("button")
        ?.addEventListener("click", () => els.localFileInput.click());
    } else if (q) {
      empty.innerHTML = `<p class="muted">Nenhum PDF encontrado para "${escapeHtml(q)}".</p>`;
    } else {
      empty.innerHTML = `<p class="muted">Nenhum PDF corresponde aos filtros selecionados.</p>`;
    }
    els.catalogList.appendChild(empty);
    return;
  }

  const currentFile = activeFiles[activePane] || activeFiles.primary;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < matched.length; i++) {
    const file = matched[i];
    if (!file) continue;
    const row = document.createElement("div");
    const isActive =
      activeFiles.primary?.url === file.url || activeFiles.secondary?.url === file.url;
    const isCurrent = currentFile?.url === file.url;
    row.id = `catalog-opt-${i}`;
    row.setAttribute("role", "option");
    row.setAttribute("aria-selected", String(Boolean(isCurrent)));
    row.dataset.index = String(i);
    row.className = `file-row${isActive ? " active" : ""}${isCurrent ? " is-current" : ""}${file.unsynced ? " is-unsynced" : ""}`;
    if (isCurrent) {
      els.catalogList.setAttribute("aria-activedescendant", row.id);
    }
    const region = getFileState(file);
    const year = getFileYear(file);
    row.innerHTML = `
      <div class="file-main">
        <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.title)}</div>
        <div class="file-sub">
          ${file.unsynced ? `<span class="unsynced-tag" title="PDF adicionado pela UI — sincronize pelo chat para mapear gabarito e explicações">Não sincronizado</span>` : ""}
          <span class="meta-tag meta-region" title="Região / UF">${escapeHtml(region)}</span>
          ${year ? `<span class="meta-tag meta-year" title="Ano da prova">${escapeHtml(year)}</span>` : ""}
          ${file.folder ? `<span class="folder-tag">${escapeHtml(file.folder)}</span>` : ""}
        </div>
      </div>
      <div class="file-actions">
        <button class="btn-split-file" type="button" aria-label="Abrir no painel dividido">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>
          </svg>
        </button>
      </div>
    `;

    row.addEventListener("click", (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest(".btn-split-file")) return;
      openPdfInPane(activePane, file, { keepCatalogFocus: true });
      els.catalogList.focus({ preventScroll: true });
    });

    row.querySelector<HTMLButtonElement>(".btn-split-file")?.addEventListener("click", (e: MouseEvent) => {
      e.stopPropagation();
      openPdfInPane("secondary", file);
    });

    frag.appendChild(row);
  }

  els.catalogList.appendChild(frag);
}

function getActiveCatalogIndex(): number {
  const currentFile = activeFiles[activePane] || activeFiles.primary;
  if (!currentFile) return -1;
  return visibleCatalogFiles.findIndex((f) => f.url === currentFile.url);
}

function isCatalogNavFocused(): boolean {
  const active = document.activeElement;
  return active === els.catalogList || active === els.catalogSearch;
}

function navigateCatalogByKey(key: string): boolean {
  const count = visibleCatalogFiles.length;
  if (count === 0) return false;
  const idx = getActiveCatalogIndex();
  let nextIdx = idx;
  if (key === "ArrowDown") nextIdx = idx < 0 ? 0 : Math.min(count - 1, idx + 1);
  else if (key === "ArrowUp") nextIdx = idx < 0 ? count - 1 : Math.max(0, idx - 1);
  else if (key === "Home") nextIdx = 0;
  else if (key === "End") nextIdx = count - 1;
  else return false;

  if (nextIdx === idx && idx >= 0) return true;
  const nextFile = visibleCatalogFiles[nextIdx];
  if (!nextFile) return false;
  openPdfInPane(activePane, nextFile, { keepCatalogFocus: true });
  return true;
}

async function refreshCatalog(): Promise<void> {
  try {
    const res = await fetch("/api/catalog");
    if (!res.ok) return;
    catalogData = (await res.json()) as CatalogResponse;
    syncFacetSelects();
    renderCatalog();
  } catch {}
}

function applySyncedState(state: SyncedState | null, patch: SyncedState | null = null): void {
  if (!state || typeof state !== "object") return;
  const has = (pathArr: string[]): boolean => {
    if (!patch) return true;
    let cur: unknown = patch;
    for (const k of pathArr) {
      if (!isObj(cur) || !(k in cur)) return false;
      cur = cur[k];
    }
    return true;
  };

  isApplyingRemote = true;
  try {
    if (has(["sidebarOpen"]) && typeof state.sidebarOpen === "boolean") {
      setSidebarOpen(state.sidebarOpen, false);
    }
    if (has(["sidebarWidth"]) && typeof state.sidebarWidth === "number") {
      setSidebarWidth(state.sidebarWidth, false);
    }
    if (has(["answerPanelWidth"]) && typeof state.answerPanelWidth === "number") {
      setAnswerWidth(state.answerPanelWidth, false);
    }

    if (has(["search"])) {
      const q = typeof state.search?.catalogQuery === "string" ? state.search.catalogQuery : "";
      if (has(["search", "catalogQuery"]) && els.catalogSearch.value !== q) {
        els.catalogSearch.value = q;
        searchFilter = q;
      }
      if (has(["search", "hiddenCategories"]) && Array.isArray(state.search?.hiddenCategories)) {
        hiddenCategories = new Set(state.search.hiddenCategories.filter(isFilterCategory));
        syncCategoryToggleButtons();
      }
      if (has(["search", "hiddenCargos"]) && Array.isArray(state.search?.hiddenCargos)) {
        hiddenCargos = new Set(state.search.hiddenCargos.filter(isFilterCargo));
        syncCargoToggleButtons();
      }
      if (has(["search", "stateFilter"])) {
        replaceMultiFilterSet(stateFilters, state.search?.stateFilter);
      }
      if (has(["search", "yearFilter"])) {
        replaceMultiFilterSet(yearFilters, state.search?.yearFilter);
      }
      syncFacetSelects();
      renderCatalog();
    }

    if (has(["draw"]) && state.draw) {
      primaryVp.setPenPrefs(state.draw);
      if (secondaryVp) secondaryVp.setPenPrefs(state.draw);
    }

    if (has(["view"]) && state.view) {
      if (has(["view", "optionsOpen"]) && typeof state.view.optionsOpen === "boolean") {
        setOptionsOpen(state.view.optionsOpen, false);
      }
      if (has(["view", "shaderMode"]) && typeof state.view.shaderMode === "number") {
        const mode = normalizeShaderMode(state.view.shaderMode);
        primaryVp.setShaderMode(mode);
        if (secondaryVp) secondaryVp.setShaderMode(mode);
        syncShaderToggleUi(mode);
      }
      if (
        has(["view", "layoutMode"]) &&
        (state.view.layoutMode === "stream" || state.view.layoutMode === "grid")
      ) {
        primaryVp.setLayoutMode(state.view.layoutMode);
        if (secondaryVp) secondaryVp.setLayoutMode(state.view.layoutMode);
      }
      if (has(["view", "tool"]) && typeof state.view.tool === "string" && isViewportTool(state.view.tool)) {
        getActiveVp().setTool(state.view.tool);
      }
      if (has(["view", "drawDockPos"])) {
        dockControllers.draw?.setPos(state.view.drawDockPos);
      }
      if (has(["view", "scrollDockPos"])) {
        dockControllers.scroll?.setPos(state.view.scrollDockPos);
      }
    }

    if (has(["primaryDoc"])) {
      if (state.primaryDoc) {
        const resolved = findCatalogDoc(state.primaryDoc);
        if (resolved && activeFiles.primary?.url !== resolved.url) {
          openPdfInPane("primary", resolved, { sync: false });
        }
      } else {
        activeFiles.primary = null;
        updateHeaderDocInfo();
      }
    }

    if (has(["splitOpen"]) || has(["secondaryDoc"])) {
      if (state.splitOpen) {
        ensureSecondaryPane();
        if (state.secondaryDoc) {
          const resolved = findCatalogDoc(state.secondaryDoc);
          if (resolved && activeFiles.secondary?.url !== resolved.url) {
            openPdfInPane("secondary", resolved, { sync: false });
          }
        }
      } else if (has(["splitOpen"])) {
        closeSecondaryPane(false);
      }
    }

    if (
      has(["activePane"]) &&
      (state.activePane === "primary" || state.activePane === "secondary")
    ) {
      setActivePane(state.activePane, false);
    }

    if (has(["pages"]) && isObj(state.pages)) {
      for (const vp of [primaryVp, secondaryVp]) {
        if (!vp || !vp.docUrl || vp.numPages === 0) continue;
        const pNum = state.pages[vp.docUrl];
        if (
          typeof pNum === "number" &&
          pNum >= 1 &&
          pNum <= vp.numPages &&
          pNum !== vp.currentPage
        ) {
          vp.scrollToPage(pNum, true);
        }
      }
    }
  } finally {
    isApplyingRemote = false;
  }
}

let activeSyncEventSource: EventSource | null = null;

function connectSyncEvents(): void {
  if (typeof EventSource === "undefined") return;
  if (activeSyncEventSource) {
    try {
      activeSyncEventSource.close();
    } catch {}
  }
  const es = new EventSource("/api/events");
  activeSyncEventSource = es;
  let connectedOnce = false;
  es.addEventListener("connected", async () => {
    if (connectedOnce) {
      await refreshCatalog();
      try {
        const res = await fetch("/api/state");
        if (res.ok) {
          const st = (await res.json()) as SyncedState;
          serverState = st;
          applySyncedState(st, null);
        }
      } catch {}
      for (const vp of [primaryVp, secondaryVp]) {
        if (vp && vp.docUrl) syncDrawingsFromServer(vp, vp.docUrl);
      }
      answerSheet.onReconnect();
    }
    connectedOnce = true;
  });
  es.addEventListener("catalog", async (ev: Event) => {
    try {
      const data = JSON.parse((ev as MessageEvent<string>).data) as {
        action?: string;
        url?: string;
      };
      if (data.action === "deleted" && data.url) {
        clearPaneIfMatches(data.url);
      }
    } catch {}
    await refreshCatalog();
  });
  es.addEventListener("state", (ev: Event) => {
    try {
      const data = JSON.parse((ev as MessageEvent<string>).data) as {
        clientId?: string;
        state?: SyncedState;
        patch?: SyncedState | null;
      };
      if (data.clientId === CLIENT_ID) return;
      serverState = data.state ?? null;
      applySyncedState(data.state ?? null, data.patch || null);
    } catch {}
  });
  es.addEventListener("drawings", (ev: Event) => {
    try {
      const data = JSON.parse((ev as MessageEvent<string>).data) as {
        clientId?: string;
        docKey?: string;
        strokes?: PersistedStroke[];
      };
      if (data.clientId === CLIENT_ID) return;
      for (const vp of [primaryVp, secondaryVp]) {
        if (vp && vp.docUrl === data.docKey) {
          isApplyingRemote = true;
          try {
            vp.replaceStrokes(Array.isArray(data.strokes) ? data.strokes : []);
          } finally {
            isApplyingRemote = false;
          }
        }
      }
    } catch {}
  });
  es.addEventListener("answers", (ev: Event) => {
    try {
      const data = JSON.parse((ev as MessageEvent<string>).data) as {
        clientId?: string;
        docKey?: string;
        sheet?: Partial<AnswerSheetData>;
      };
      if (data.clientId !== CLIENT_ID && data.docKey) {
        answerSheet.handleRemoteUpdate(data.docKey, data.sheet);
      }
      performancePanel.scheduleRefresh();
    } catch {}
  });
  es.addEventListener("admin_message", (ev: Event) => {
    try {
      const data = JSON.parse((ev as MessageEvent<string>).data) as {
        pendingCount?: number;
      };
      if (currentUser?.role === "admin") {
        updateAdminMessageBadge(Number(data?.pendingCount || 0));
        if (els.messagesModal && !els.messagesModal.classList.contains("hidden")) {
          loadAdminMessages();
        }
      }
    } catch {}
  });
}

function pushDrawPrefs(): void {
  pushState(
    {
      draw: {
        penColor: primaryVp.penColor,
        penWidth: primaryVp.penWidth,
        highlighterColor: primaryVp.highlighterColor,
        highlighterWidth: primaryVp.highlighterWidth,
        penStyle: primaryVp.penStyle,
        penOnlyMode: primaryVp.penOnlyMode,
      },
    },
    40
  );
}

async function initCatalog(): Promise<void> {
  const [catRes, stateRes] = await Promise.all([
    fetch("/api/catalog"),
    fetch("/api/state").catch(() => null),
  ]);
  catalogData = (await catRes.json()) as CatalogResponse;
  serverState = stateRes && stateRes.ok ? ((await stateRes.json()) as SyncedState) : null;

  if (serverState && (serverState.updatedAt ?? 0) > 0) {
    applySyncedState(serverState, null);
  } else {
    setSidebarOpen(true, false);
    pushState({
      sidebarOpen: true,
      draw: {
        penColor: primaryVp.penColor,
        penWidth: primaryVp.penWidth,
        highlighterColor: primaryVp.highlighterColor,
        highlighterWidth: primaryVp.highlighterWidth,
        penStyle: primaryVp.penStyle,
        penOnlyMode: primaryVp.penOnlyMode,
      },
    });
  }

  syncFacetSelects();
  renderCatalog();

  const firstFile = catalogData.files[0];
  if (!activeFiles.primary && firstFile) {
    openPdfInPane("primary", firstFile);
  } else {
    updateHeaderDocInfo();
    answerSheet.syncActiveDoc();
  }

  connectSyncEvents();
}

// Toolbar & Event Bindings
els.panePrimary.addEventListener("pointerdown", () => setActivePane("primary"));
els.paneSecondary.addEventListener("pointerdown", () => setActivePane("secondary"));

function setOptionsOpen(open: boolean, sync = true): void {
  els.toolbar?.classList.toggle("options-open", open);
  els.btnToggleOptions?.classList.toggle("active", open);
  els.btnToggleOptions?.setAttribute("aria-expanded", String(open));
  if (sync) {
    pushState({ view: { optionsOpen: Boolean(open) } });
  }
}

els.btnToggleOptions?.addEventListener("click", () => {
  const isOpen = Boolean(els.toolbar?.classList.contains("options-open"));
  setOptionsOpen(!isOpen);
});

els.btnToggleSidebar.addEventListener("click", () => {
  setSidebarOpen(els.sidebar.classList.contains("collapsed"));
});
els.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
els.btnEmptyUpload?.addEventListener("click", () => els.localFileInput.click());

function bindMultiFilter(
  wrap: HTMLElement | null,
  btn: HTMLButtonElement | null,
  menu: HTMLElement | null,
  labelEl: HTMLElement | null,
  getOptions: () => string[],
  selected: Set<string>,
  placeholder: string,
  pluralUnit: string,
  onChange: () => void
): void {
  btn?.addEventListener("click", (e: MouseEvent) => {
    e.stopPropagation();
    if (!menu) return;
    const willOpen = menu.classList.contains("hidden");
    closeMultiFilterMenus();
    if (willOpen) {
      renderMultiFilterMenu(menu, btn, labelEl, getOptions(), selected, placeholder, pluralUnit);
      menu.classList.remove("hidden");
      btn.setAttribute("aria-expanded", "true");
    }
  });

  menu?.addEventListener("click", (e: MouseEvent) => {
    e.stopPropagation();
    if (!(e.target instanceof Element)) return;
    if (e.target.closest(".multi-filter-clear")) {
      selected.clear();
      renderMultiFilterMenu(menu, btn, labelEl, getOptions(), selected, placeholder, pluralUnit);
      onChange();
    }
  });

  menu?.addEventListener("change", (e: Event) => {
    if (!(e.target instanceof HTMLInputElement) || e.target.type !== "checkbox") return;
    const val = e.target.value;
    if (e.target.checked) selected.add(val);
    else selected.delete(val);
    renderMultiFilterMenu(menu, btn, labelEl, getOptions(), selected, placeholder, pluralUnit);
    onChange();
  });

  wrap?.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" && menu && !menu.classList.contains("hidden")) {
      e.stopPropagation();
      closeMultiFilterMenus();
      btn?.focus();
    }
  });
}

bindMultiFilter(
  els.filterStateWrap,
  els.filterStateBtn,
  els.filterStateMenu,
  els.filterStateLabel,
  () => availableStates,
  stateFilters,
  "Estado(s)...",
  "estados",
  () => {
    renderCatalog();
    pushState({ search: { stateFilter: [...stateFilters] } }, 0);
  }
);

bindMultiFilter(
  els.filterYearWrap,
  els.filterYearBtn,
  els.filterYearMenu,
  els.filterYearLabel,
  () => availableYears,
  yearFilters,
  "Ano(s)...",
  "anos",
  () => {
    renderCatalog();
    pushState({ search: { yearFilter: [...yearFilters] } }, 0);
  }
);

document.addEventListener("click", (e: MouseEvent) => {
  if (!(e.target instanceof Element)) return;
  if (!e.target.closest(".multi-filter")) {
    closeMultiFilterMenus();
  }
});

els.sidebarCargoFilters?.addEventListener("click", (e: MouseEvent) => {
  if (!(e.target instanceof Element)) return;
  const btn = e.target.closest<HTMLElement>(".cat-toggle-btn");
  if (!btn) return;
  const cargo = btn.dataset.cargo;
  if (!cargo || !isFilterCargo(cargo)) return;
  if (hiddenCargos.has(cargo)) hiddenCargos.delete(cargo);
  else hiddenCargos.add(cargo);
  syncCargoToggleButtons();
  renderCatalog();
  pushState({ search: { hiddenCargos: [...hiddenCargos] } }, 0);
});

els.sidebarCatFilters?.addEventListener("click", (e: MouseEvent) => {
  if (!(e.target instanceof Element)) return;
  const btn = e.target.closest<HTMLElement>(".cat-toggle-btn");
  if (!btn) return;
  const cat = btn.dataset.cat;
  if (!cat || !isFilterCategory(cat)) return;
  if (hiddenCategories.has(cat)) hiddenCategories.delete(cat);
  else hiddenCategories.add(cat);
  syncCategoryToggleButtons();
  renderCatalog();
  pushState({ search: { hiddenCategories: [...hiddenCategories] } }, 0);
});

els.catalogSearch.addEventListener("input", () => {
  searchFilter = els.catalogSearch.value;
  renderCatalog();
  pushState({ search: { catalogQuery: searchFilter } }, 180);
});

els.catalogSearch.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Escape") {
    e.preventDefault();
    els.catalogSearch.blur();
    els.catalogList.focus({ preventScroll: true });
  }
});

function toggleSplitPane(): void {
  if (els.paneSecondary.classList.contains("hidden")) {
    ensureSecondaryPane();
    pushState({ splitOpen: true });
  } else {
    closeSecondaryPane();
  }
}

els.btnCloseSecondary.addEventListener("click", () => closeSecondaryPane());

els.btnPrevPage.addEventListener("click", () => {
  const vp = getActiveVp();
  vp.scrollToPage(vp.currentPage - 1, true);
});
els.btnNextPage.addEventListener("click", () => {
  const vp = getActiveVp();
  vp.scrollToPage(vp.currentPage + 1, true);
});
els.inputPage.addEventListener("change", () => {
  const vp = getActiveVp();
  const n = parseInt(els.inputPage.value, 10);
  if (!Number.isNaN(n)) vp.scrollToPage(n, true);
});

els.btnZoomIn.addEventListener("click", () => getActiveVp().zoomBy(1.25));
els.btnZoomOut.addEventListener("click", () => getActiveVp().zoomBy(0.8));
els.labelZoom.addEventListener("click", () => getActiveVp().fitWidth(true));

function selectOrResetTool(tool: ViewportTool): void {
  const vp = getActiveVp();
  vp.setTool(vp.interactionTool === tool ? "pan" : tool);
}

els.btnToolSelect.addEventListener("click", () => selectOrResetTool("select"));
els.btnToolPan.addEventListener("click", () => selectOrResetTool("pan"));
els.btnToolPen.addEventListener("click", () => selectOrResetTool("pen"));
els.btnToolHighlighter.addEventListener("click", () => selectOrResetTool("highlighter"));
els.btnToolEraser.addEventListener("click", () => selectOrResetTool("eraser"));

els.drawSwatches.addEventListener("click", (e: MouseEvent) => {
  if (!(e.target instanceof Element)) return;
  const sw = e.target.closest<HTMLElement>(".swatch");
  if (!sw) return;
  const color = sw.dataset.color;
  if (!color) return;
  const vp = getActiveVp();
  if (vp.interactionTool === "eraser") vp.setTool("pen");
  vp.setDrawColor(color);
  pushDrawPrefs();
  vp.focus();
});

els.inputDrawColor.addEventListener("input", () => {
  const vp = getActiveVp();
  if (vp.interactionTool === "eraser") vp.setTool("pen");
  vp.setDrawColor(els.inputDrawColor.value);
  pushDrawPrefs();
});

els.inputDrawWidth.addEventListener("input", () => {
  const vp = getActiveVp();
  vp.setDrawWidth(parseFloat(els.inputDrawWidth.value));
  pushDrawPrefs();
});
els.inputDrawWidth.addEventListener("change", () => {
  els.inputDrawWidth.blur();
  getActiveVp().focus();
});

els.btnPenStyle?.addEventListener("click", () => {
  const vp = getActiveVp();
  const next: PenStyle = vp.penStyle === "fountain" ? "ballpoint" : "fountain";
  primaryVp.setPenStyle(next);
  if (secondaryVp) secondaryVp.setPenStyle(next);
  pushDrawPrefs();
  vp.focus();
});

els.btnPenOnly?.addEventListener("click", () => {
  const vp = getActiveVp();
  const next = !vp.penOnlyMode;
  primaryVp.setPenOnlyMode(next);
  if (secondaryVp) secondaryVp.setPenOnlyMode(next);
  pushDrawPrefs();
  vp.focus();
});

els.btnDrawUndo.addEventListener("click", () => {
  const vp = getActiveVp();
  vp.undo();
  vp.focus();
});
els.btnDrawRedo.addEventListener("click", () => {
  const vp = getActiveVp();
  vp.redo();
  vp.focus();
});
let pendingClearVp: GpuPdfViewport | null = null;

function closeClearPageModal(restoreFocus = true): void {
  const modal = els.clearPageModal;
  if (modal) {
    modal.classList.remove("is-open");
    modal.classList.add("hidden");
  }
  const vp = pendingClearVp;
  pendingClearVp = null;
  if (restoreFocus) (vp ?? getActiveVp()).focus();
}

function openClearPageModal(vp: GpuPdfViewport): void {
  const count = vp.getDrawState().pageStrokes;
  if (count === 0) return;
  const modal = els.clearPageModal;
  if (!modal) {
    vp.clearCurrentPage();
    vp.focus();
    return;
  }
  pendingClearVp = vp;
  if (els.clearPageDesc) {
    els.clearPageDesc.textContent = `Página ${vp.currentPage} • ${count} ${count === 1 ? "traço" : "traços"}`;
  }
  modal.classList.remove("hidden");
  modal.classList.add("is-open");
  els.btnClearPageCancel?.focus();
}

els.btnDrawClear.addEventListener("click", () => {
  openClearPageModal(getActiveVp());
});
els.btnClearPageCancel?.addEventListener("click", () => closeClearPageModal());
els.clearPageModal?.addEventListener("click", (e: MouseEvent) => {
  if (e.target === els.clearPageModal) closeClearPageModal();
});
els.btnClearPageConfirm?.addEventListener("click", () => {
  const vp = pendingClearVp ?? getActiveVp();
  vp.clearCurrentPage();
  closeClearPageModal();
});

function normalizeShaderMode(mode: number): 0 | 2 {
  return mode === 2 ? 2 : 0;
}

function syncShaderToggleUi(mode: number): void {
  if (!els.btnShaderToggle) return;
  const isSepia = normalizeShaderMode(mode) === 2;
  els.btnShaderToggle.classList.toggle("is-sepia", isSepia);
  els.btnShaderToggle.setAttribute("aria-pressed", String(isSepia));
  els.btnShaderToggle.setAttribute(
    "aria-label",
    isSepia ? "Cor da página: Sépia" : "Cor da página: Original"
  );
}

els.btnShaderToggle.addEventListener("click", () => {
  const nextMode = normalizeShaderMode(primaryVp.shaderMode) === 2 ? 0 : 2;
  primaryVp.setShaderMode(nextMode);
  if (secondaryVp) secondaryVp.setShaderMode(nextMode);
  syncShaderToggleUi(nextMode);
  els.btnShaderToggle.blur();
});

// Draggable Floating Docks & Smooth Scroll Controls
const DOCK_PAD = 8;
const dockControllers: { draw: DockController | null; scroll: DockController | null } = {
  draw: null,
  scroll: null,
};

function normalizeDockPos(raw: unknown): DockRatioPos | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as { xRatio?: unknown; yRatio?: unknown };
  const xRatio = Number(candidate.xRatio);
  const yRatio = Number(candidate.yRatio);
  if (!Number.isFinite(xRatio) || !Number.isFinite(yRatio)) return null;
  return {
    xRatio: Math.max(0, Math.min(1, xRatio)),
    yRatio: Math.max(0, Math.min(1, yRatio)),
  };
}

function getViewportAvailableArea(): { w: number; h: number; rightInset: number } {
  const grid = els.viewportGrid;
  if (!grid) return { w: 0, h: 0, rightInset: 0 };
  const rect = grid.getBoundingClientRect();
  const answerPanel = els.answerPanel;
  const answerOpen = Boolean(answerPanel && !answerPanel.classList.contains("hidden"));
  const rightInset =
    answerOpen && answerPanel ? Math.max(0, answerPanel.getBoundingClientRect().width + 1) : 0;
  return { w: rect.width, h: rect.height, rightInset };
}

function createDraggableDock(
  dockEl: HTMLElement | null,
  stateKey: "drawDockPos" | "scrollDockPos",
  defaultRightOffset: number | null = null
): DockController | null {
  const viewportGrid = els.viewportGrid;
  if (!dockEl || !viewportGrid) return null;
  const handle = dockEl.querySelector<HTMLElement>(".dock-drag-handle");
  let savedPos: DockRatioPos | null = null;
  let drag: DockDragState | null = null;

  const getBounds = () => {
    const { w, h, rightInset } = getViewportAvailableArea();
    const dockW = dockEl.offsetWidth || 50;
    const dockH = dockEl.offsetHeight || 120;
    const availW = Math.max(dockW + DOCK_PAD * 2, w - rightInset);
    return {
      minX: DOCK_PAD,
      maxX: Math.max(DOCK_PAD, availW - dockW - DOCK_PAD),
      minY: DOCK_PAD,
      maxY: Math.max(DOCK_PAD, h - dockH - DOCK_PAD),
      rightInset,
    };
  };

  const applyPos = (): void => {
    if (defaultRightOffset !== null) {
      const { rightInset } = getViewportAvailableArea();
      const gap = window.innerWidth <= 900 ? 6 : defaultRightOffset;
      viewportGrid.style.setProperty("--scroll-dock-right", `${Math.round(rightInset + gap)}px`);
    }
    if (!savedPos) {
      dockEl.style.left = "";
      dockEl.style.top = "";
      dockEl.style.right = "";
      dockEl.style.transform = "";
      return;
    }
    if (dockEl.classList.contains("hidden")) return;
    const { minX, maxX, minY, maxY } = getBounds();
    const x = Math.round(minX + savedPos.xRatio * (maxX - minX));
    const y = Math.round(minY + savedPos.yRatio * (maxY - minY));
    dockEl.style.left = `${x}px`;
    dockEl.style.top = `${y}px`;
    dockEl.style.right = "auto";
    dockEl.style.transform = "none";
  };

  const stopDrag = (commit: boolean): void => {
    if (!drag) return;
    const { pointerId, lastX, lastY, moved } = drag;
    drag = null;
    dockEl.classList.remove("is-dragging");
    try {
      if (handle?.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    } catch {}
    if (commit && moved) {
      const { minX, maxX, minY, maxY } = getBounds();
      savedPos = {
        xRatio: maxX > minX ? Math.max(0, Math.min(1, (lastX - minX) / (maxX - minX))) : 0,
        yRatio: maxY > minY ? Math.max(0, Math.min(1, (lastY - minY) / (maxY - minY))) : 0,
      };
      pushState({ view: { [stateKey]: savedPos } });
    }
  };

  if (handle) {
    handle.addEventListener("pointerdown", (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const gridRect = viewportGrid.getBoundingClientRect();
      const dockRect = dockEl.getBoundingClientRect();
      const startLeft = dockRect.left - gridRect.left;
      const startTop = dockRect.top - gridRect.top;
      drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startLeft,
        startTop,
        lastX: startLeft,
        lastY: startTop,
        moved: false,
      };
      dockEl.style.left = `${Math.round(startLeft)}px`;
      dockEl.style.top = `${Math.round(startTop)}px`;
      dockEl.style.right = "auto";
      dockEl.style.transform = "none";
      dockEl.classList.add("is-dragging");
      try {
        handle.setPointerCapture(e.pointerId);
      } catch {}
    });

    handle.addEventListener("pointermove", (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true;
      const { minX, maxX, minY, maxY } = getBounds();
      const x = Math.max(minX, Math.min(maxX, drag.startLeft + dx));
      const y = Math.max(minY, Math.min(maxY, drag.startTop + dy));
      drag.lastX = x;
      drag.lastY = y;
      dockEl.style.left = `${Math.round(x)}px`;
      dockEl.style.top = `${Math.round(y)}px`;
    });

    handle.addEventListener("pointerup", (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      stopDrag(true);
    });

    handle.addEventListener("pointercancel", (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      stopDrag(true);
    });

    handle.addEventListener("lostpointercapture", () => stopDrag(true));

    handle.addEventListener("dblclick", (e: MouseEvent) => {
      e.preventDefault();
      savedPos = null;
      applyPos();
      pushState({ view: { [stateKey]: null } });
    });
  }

  return {
    setPos(raw: unknown) {
      savedPos = normalizeDockPos(raw);
      applyPos();
    },
    layout: applyPos,
  };
}

function layoutFloatingDocks(): void {
  dockControllers.draw?.layout();
  dockControllers.scroll?.layout();
}

dockControllers.draw = createDraggableDock(els.drawDock, "drawDockPos", null);
dockControllers.scroll = createDraggableDock(els.scrollDock, "scrollDockPos", 10);

if (typeof ResizeObserver !== "undefined" && els.viewportGrid) {
  const dockRo = new ResizeObserver(() => layoutFloatingDocks());
  dockRo.observe(els.viewportGrid);
  if (els.answerPanel) dockRo.observe(els.answerPanel);
}
window.addEventListener("resize", layoutFloatingDocks);

let activeScrollBtn: HTMLButtonElement | null = null;
let activeScrollBtnDownAt = 0;

function stopDockScroll(btn: HTMLButtonElement | null, triggerTapStep = false, dir = 0): void {
  if (!btn || activeScrollBtn !== btn) return;
  const elapsed = performance.now() - activeScrollBtnDownAt;
  activeScrollBtn = null;
  btn.classList.remove("is-pressed");
  const vp = getActiveVp();
  vp.setScrollInput(0, 0, false);
  if (triggerTapStep && elapsed < 190 && dir !== 0) {
    vp.smoothScrollByScreen(0, dir * 0.09);
  }
}

function bindScrollDockButton(btn: HTMLButtonElement | null, dir: number): void {
  if (!btn) return;
  btn.addEventListener("pointerdown", (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    activeScrollBtn = btn;
    activeScrollBtnDownAt = performance.now();
    btn.classList.add("is-pressed");
    getActiveVp().setScrollInput(0, dir * 0.45, false);
    try {
      btn.setPointerCapture(e.pointerId);
    } catch {}
  });
  btn.addEventListener("pointerup", () => stopDockScroll(btn, true, dir));
  btn.addEventListener("pointercancel", () => stopDockScroll(btn, false, dir));
  btn.addEventListener("lostpointercapture", () => stopDockScroll(btn, false, dir));
}

bindScrollDockButton(els.btnScrollUp, -1);
bindScrollDockButton(els.btnScrollDown, 1);
window.addEventListener("blur", () => {
  if (activeScrollBtn) stopDockScroll(activeScrollBtn, false, 0);
});

// Fullscreen
function getNativeFullscreenEl(): Element | null {
  const doc = document as WebkitDocument;
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
}

function syncFullscreenUi(): void {
  const nativeActive = Boolean(getNativeFullscreenEl());
  const fallbackActive = document.body.classList.contains("app-fullscreen");
  const isFs = nativeActive || fallbackActive;
  els.btnFullscreen.classList.toggle("active", isFs);
  els.btnFullscreen.querySelector(".icon-fs-enter")?.classList.toggle("hidden", isFs);
  els.btnFullscreen.querySelector(".icon-fs-exit")?.classList.toggle("hidden", !isFs);
  els.btnExitFullscreen.classList.toggle("hidden", !fallbackActive);
}

async function toggleFullscreen(): Promise<void> {
  const doc = document as WebkitDocument;
  const nativeEl = getNativeFullscreenEl();
  if (nativeEl) {
    try {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
    } catch {}
    document.body.classList.remove("app-fullscreen");
    syncFullscreenUi();
    return;
  }

  if (document.body.classList.contains("app-fullscreen")) {
    document.body.classList.remove("app-fullscreen");
    syncFullscreenUi();
    return;
  }

  const root = document.documentElement as WebkitHTMLElement;
  try {
    if (root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: "hide" }).catch(() => root.requestFullscreen());
    } else if (root.webkitRequestFullscreen) {
      await root.webkitRequestFullscreen();
    } else {
      document.body.classList.add("app-fullscreen");
    }
  } catch {
    document.body.classList.add("app-fullscreen");
  }
  syncFullscreenUi();
}

let autoFullscreenDisabledByUser = false;

function isMobileOrTabletDevice(): boolean {
  const nav = navigator as NavigatorWithUAData;
  if (nav.userAgentData?.mobile) return true;
  const ua = nav.userAgent || "";
  if (/Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle|PlayBook/i.test(ua)) return true;
  // iPadOS reports MacIntel with touch points
  if (nav.platform === "MacIntel" && nav.maxTouchPoints > 1) return true;
  if (window.matchMedia?.("(pointer: coarse)").matches && nav.maxTouchPoints > 0) return true;
  return false;
}

async function enterNativeFullscreenSilent(): Promise<boolean> {
  if (autoFullscreenDisabledByUser || getNativeFullscreenEl()) return true;
  const root = document.documentElement as WebkitHTMLElement;
  if (!root.requestFullscreen && !root.webkitRequestFullscreen) return false;
  try {
    if (root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: "hide" }).catch(() => root.requestFullscreen());
    } else if (root.webkitRequestFullscreen) {
      await root.webkitRequestFullscreen();
    }
    const ok = Boolean(getNativeFullscreenEl());
    if (ok) document.body.classList.remove("app-fullscreen");
    syncFullscreenUi();
    return ok;
  } catch {
    return false;
  }
}

function isStandaloneFullscreen(): boolean {
  const nav = navigator as NavigatorWithUAData & { standalone?: boolean };
  return (
    Boolean(window.matchMedia?.("(display-mode: fullscreen)").matches) ||
    Boolean(nav.standalone)
  );
}

const fsGateOverlay = $<HTMLElement>("fs-gate-overlay");

function hideFsGateOverlay(): void {
  if (!fsGateOverlay || fsGateOverlay.classList.contains("hidden")) return;
  fsGateOverlay.classList.add("is-hidden");
  setTimeout(() => fsGateOverlay.classList.add("hidden"), 220);
}

function shouldShowFsGate(): boolean {
  if (autoFullscreenDisabledByUser) return false;
  if (getNativeFullscreenEl() || isStandaloneFullscreen()) return false;
  return true;
}

function syncFsGateOverlay(): void {
  if (!fsGateOverlay) return;
  if (shouldShowFsGate()) {
    const label = fsGateOverlay.querySelector<HTMLElement>(".fs-gate-label");
    if (label) {
      label.textContent = isMobileOrTabletDevice() ? "Toque para entrar" : "Clique para entrar";
    }
    fsGateOverlay.classList.remove("hidden", "is-hidden");
  } else {
    hideFsGateOverlay();
  }
}

function bindFsGateOverlay(): void {
  if (!fsGateOverlay) return;
  const activate = (e: Event): void => {
    e.preventDefault();
    e.stopPropagation();
    enterNativeFullscreenSilent();
    hideFsGateOverlay();
  };
  fsGateOverlay.addEventListener("click", activate);
  fsGateOverlay.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") activate(e);
  });
}

bindFsGateOverlay();

function setupAutoFullscreenForTouchDevice(): Promise<void> {
  if (isStandaloneFullscreen()) return Promise.resolve();
  if (!isMobileOrTabletDevice()) {
    syncFsGateOverlay();
    return Promise.resolve();
  }
  // Maximize app chrome synchronously so it is already full-bleed under the boot overlay.
  if (!getNativeFullscreenEl()) {
    document.body.classList.add("app-fullscreen");
    syncFullscreenUi();
  }
  // Try native immediately (works in some WebViews/kiosk/PWAs).
  const attempt = enterNativeFullscreenSilent().then((ok) => {
    if (!ok && !autoFullscreenDisabledByUser && !getNativeFullscreenEl()) {
      document.body.classList.add("app-fullscreen");
      syncFullscreenUi();
    }
    syncFsGateOverlay();
  });
  const timeout = new Promise<void>((resolve) => {
    setTimeout(() => {
      syncFsGateOverlay();
      resolve();
    }, 600);
  });
  return Promise.race([attempt, timeout]);
}

els.btnFullscreen.addEventListener("click", () => {
  if (getNativeFullscreenEl() || document.body.classList.contains("app-fullscreen")) {
    autoFullscreenDisabledByUser = true;
  }
  toggleFullscreen();
});
els.btnExitFullscreen.addEventListener("click", () => {
  autoFullscreenDisabledByUser = true;
  toggleFullscreen();
});
document.addEventListener("fullscreenchange", () => {
  syncFullscreenUi();
  if (getNativeFullscreenEl()) hideFsGateOverlay();
});
document.addEventListener("webkitfullscreenchange", () => {
  syncFullscreenUi();
  if (getNativeFullscreenEl()) hideFsGateOverlay();
});
const autoFullscreenReady = setupAutoFullscreenForTouchDevice();

// In-PDF Search
function clearSearchDebounce(): void {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
}

function resetSearchState(): void {
  clearSearchDebounce();
  searchRunId++;
  searchMatches = [];
  searchIdx = 0;
  els.pdfSearchInput.dataset.lastQuery = "";
  els.pdfSearchStatus.textContent = "0/0";
  els.pdfSearchStatus.title = "";
  primaryVp.setSearchHighlights("", new Map());
  if (secondaryVp) secondaryVp.setSearchHighlights("", new Map());
}

let searchCompact = false;

function syncSearchHasQueryClass(): void {
  els.searchBar.classList.toggle("has-query", Boolean(els.pdfSearchInput.value.trim()));
}

function updateSearchCompactMode(): void {
  if (!els.toolbar || !els.workspace) return;
  const w = els.toolbar.clientWidth;
  const nextCompact = isMobileLayout() || (searchCompact ? w < 1090 : w < 1040);
  if (nextCompact !== searchCompact) {
    searchCompact = nextCompact;
    els.workspace.classList.toggle("search-compact", searchCompact);
    if (searchCompact) {
      if (!els.pdfSearchInput.value.trim() && document.activeElement !== els.pdfSearchInput) {
        els.searchBar.classList.add("hidden");
      }
    } else {
      els.searchBar.classList.remove("hidden");
    }
  }
  if (searchCompact) {
    const rect = els.toolbar.getBoundingClientRect();
    els.searchBar.style.top = `${Math.round(rect.bottom + 6)}px`;
  } else {
    els.searchBar.style.top = "";
  }
}

if (typeof ResizeObserver !== "undefined" && els.toolbar) {
  new ResizeObserver(() => updateSearchCompactMode()).observe(els.toolbar);
}
window.addEventListener("resize", updateSearchCompactMode);
updateSearchCompactMode();

function openSearch(): void {
  if (isMobileLayout()) {
    setOptionsOpen(false);
  }
  updateSearchCompactMode();
  els.searchBar.classList.remove("hidden");
  els.pdfSearchInput.focus();
  els.pdfSearchInput.select();
}

function closeSearch(): void {
  els.pdfSearchInput.value = "";
  syncSearchHasQueryClass();
  resetSearchState();
  if (searchCompact) {
    els.searchBar.classList.add("hidden");
  }
  getActiveVp().focus();
}

async function runPdfSearch(): Promise<void> {
  clearSearchDebounce();
  const q = els.pdfSearchInput.value.trim();
  const vp = getActiveVp();
  if (!q) {
    resetSearchState();
    return;
  }
  if (!vp.doc) {
    els.pdfSearchStatus.textContent = "Carregando...";
    return;
  }
  const runId = ++searchRunId;
  els.pdfSearchInput.dataset.lastQuery = els.pdfSearchInput.value;
  els.pdfSearchStatus.textContent = "Buscando...";
  try {
    const matches = await vp.searchDocument(q, (done: number, total: number, count: number) => {
      if (runId !== searchRunId) return;
      els.pdfSearchStatus.textContent = `${done}/${total} pág (${count})`;
    });
    if (runId !== searchRunId) return;
    searchMatches = matches;
    searchIdx = 0;
    const firstMatch = searchMatches[0];
    if (firstMatch) {
      const pageCount = new Set(searchMatches.map((m) => m.pageNum)).size;
      els.pdfSearchStatus.textContent = `1/${searchMatches.length}`;
      els.pdfSearchStatus.title = `${searchMatches.length} ocorrência(s) em ${pageCount} página(s)`;
      vp.focusSearchMatch(firstMatch, searchMatches);
    } else if (vp.lastSearchHasText === false) {
      els.pdfSearchStatus.textContent = "Sem texto";
      els.pdfSearchStatus.title = "Este PDF não possui camada de texto extraível";
    } else {
      els.pdfSearchStatus.textContent = "0/0";
      els.pdfSearchStatus.title = "";
    }
  } catch (err) {
    if (runId !== searchRunId) return;
    console.error("[search] Erro ao buscar no PDF:", err);
    els.pdfSearchStatus.textContent = "Erro";
  }
}

function stepSearch(delta: number): void {
  if (els.pdfSearchInput.dataset.lastQuery !== els.pdfSearchInput.value) {
    runPdfSearch();
    return;
  }
  if (searchMatches.length === 0) return;
  searchIdx = (searchIdx + delta + searchMatches.length) % searchMatches.length;
  const match = searchMatches[searchIdx];
  if (!match) return;
  els.pdfSearchStatus.textContent = `${searchIdx + 1}/${searchMatches.length}`;
  getActiveVp().focusSearchMatch(match, searchMatches);
}

els.btnSearchToggle.addEventListener("click", openSearch);
els.btnSearchClose.addEventListener("click", closeSearch);
els.btnSearchNext.addEventListener("click", () => stepSearch(1));
els.btnSearchPrev.addEventListener("click", () => stepSearch(-1));
els.pdfSearchInput.addEventListener("input", () => {
  clearSearchDebounce();
  syncSearchHasQueryClass();
  const q = els.pdfSearchInput.value.trim();
  if (!q) {
    resetSearchState();
    return;
  }
  searchDebounceTimer = setTimeout(() => {
    runPdfSearch();
  }, 220);
});
els.pdfSearchInput.addEventListener("search", () => {
  runPdfSearch();
});
els.pdfSearchInput.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (
      searchMatches.length > 0 &&
      els.pdfSearchInput.dataset.lastQuery === els.pdfSearchInput.value
    ) {
      stepSearch(e.shiftKey ? -1 : 1);
    } else {
      runPdfSearch();
    }
  } else if (e.key === "Escape") {
    closeSearch();
  }
});

// Upload PDF(s) to persistent synced library
async function uploadPdfFiles(fileList: FileList | File[]): Promise<void> {
  const pdfs = [...fileList].filter((f) => Boolean(f) && f.name.toLowerCase().endsWith(".pdf"));
  if (pdfs.length === 0) return;

  let firstUploaded: CatalogDoc | null = null;
  for (const file of pdfs) {
    if (els.catalogStats) els.catalogStats.textContent = `Enviando ${file.name}...`;
    try {
      const form = new FormData();
      form.append("file", file, file.name);
      const res = await fetch("/api/pdfs", { method: "POST", body: form });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as ApiErrorResponse;
        alert(err.error || `Falha ao enviar ${file.name}.`);
        continue;
      }
      const data = (await res.json()) as UploadPdfResponse;
      if (data.catalog) catalogData = data.catalog;
      if (!firstUploaded && data.file) firstUploaded = data.file;
    } catch {
      alert(`Erro de rede ao enviar ${file.name}.`);
    }
  }

  renderCatalog();
  if (firstUploaded) {
    openPdfInPane(activePane, firstUploaded);
  }
}

els.localFileInput.addEventListener("change", () => {
  if (els.localFileInput.files?.length) uploadPdfFiles(els.localFileInput.files);
  els.localFileInput.value = "";
});

window.addEventListener("dragover", (e: DragEvent) => {
  if (e.dataTransfer?.types?.includes("Files")) {
    e.preventDefault();
    els.dropOverlay.classList.remove("hidden");
  }
});
window.addEventListener("dragleave", (e: DragEvent) => {
  if (e.relatedTarget === null) {
    els.dropOverlay.classList.add("hidden");
  }
});
window.addEventListener("drop", (e: DragEvent) => {
  e.preventDefault();
  els.dropOverlay.classList.add("hidden");
  if (e.dataTransfer?.files?.length) uploadPdfFiles(e.dataTransfer.files);
});

// Global Keyboard Shortcuts + Vim-style HJKL smooth scrolling
const heldScrollKeys = new Set<ScrollKey>();

function isTextInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
  if (el.tagName === "INPUT") {
    const type = (el.getAttribute("type") || "text").toLowerCase();
    return !["range", "button", "checkbox", "radio", "file", "submit", "reset"].includes(type);
  }
  return false;
}

function resolveScrollKey(e: KeyboardEvent): ScrollKey | null {
  switch (e.code) {
    case "KeyH":
      return "h";
    case "KeyJ":
      return "j";
    case "KeyK":
      return "k";
    case "KeyL":
      return "l";
    case "ArrowLeft":
      return "arrowleft";
    case "ArrowDown":
      return "arrowdown";
    case "ArrowUp":
      return "arrowup";
    case "ArrowRight":
      return "arrowright";
    default: {
      const k = e.key?.toLowerCase();
      if (
        k === "h" ||
        k === "j" ||
        k === "k" ||
        k === "l" ||
        k === "arrowleft" ||
        k === "arrowdown" ||
        k === "arrowup" ||
        k === "arrowright"
      ) {
        return k;
      }
      return null;
    }
  }
}

function syncScrollKeys(shiftKey = false): void {
  const right = heldScrollKeys.has("l") || heldScrollKeys.has("arrowright");
  const left = heldScrollKeys.has("h") || heldScrollKeys.has("arrowleft");
  const down = heldScrollKeys.has("j") || heldScrollKeys.has("arrowdown");
  const up = heldScrollKeys.has("k") || heldScrollKeys.has("arrowup");
  const dirX = (right ? 1 : 0) - (left ? 1 : 0);
  const dirY = (down ? 1 : 0) - (up ? 1 : 0);
  getActiveVp().setScrollInput(dirX, dirY, shiftKey);
}

function clearScrollKeys(): void {
  if (heldScrollKeys.size === 0) return;
  heldScrollKeys.clear();
  primaryVp.setScrollInput(0, 0, false);
  if (secondaryVp) secondaryVp.setScrollInput(0, 0, false);
}

window.addEventListener("blur", clearScrollKeys);

for (const evt of ["gesturestart", "gesturechange", "gestureend"]) {
  document.addEventListener(evt, (e: Event) => e.preventDefault(), { passive: false });
}
document.addEventListener(
  "touchmove",
  (e: TouchEvent) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false }
);
window.addEventListener(
  "wheel",
  (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  },
  { passive: false }
);

window.addEventListener(
  "keyup",
  (e: KeyboardEvent) => {
    const sk = resolveScrollKey(e);
    if (sk && heldScrollKeys.delete(sk)) {
      syncScrollKeys(e.shiftKey);
    }
  },
  true
);

function resolveZoomAction(e: KeyboardEvent): ZoomAction | null {
  if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd" || e.code === "Equal") {
    return "in";
  }
  if (e.key === "-" || e.key === "_" || e.code === "NumpadSubtract" || e.code === "Minus") {
    return "out";
  }
  if (e.key === "0" || e.code === "Numpad0" || e.code === "Digit0") {
    return "reset";
  }
  return null;
}

function applyZoomAction(action: ZoomAction): void {
  const vp = getActiveVp();
  if (action === "in") vp.zoomBy(1.25);
  else if (action === "out") vp.zoomBy(0.8);
  else vp.fitWidth(true);
}

window.addEventListener(
  "keydown",
  (e: KeyboardEvent) => {
    const lower = e.key.toLowerCase();
    if (lower === "escape" && answerSheet.isReportOpen()) {
      e.preventDefault();
      e.stopPropagation();
      answerSheet.closeReportModal();
      return;
    }
    if (lower === "escape" && answerSheet.isExplanationOpen()) {
      e.preventDefault();
      e.stopPropagation();
      answerSheet.closeExplanationModal();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if (lower === "f") {
        e.preventDefault();
        clearScrollKeys();
        openSearch();
        return;
      }
      const zoomAction = resolveZoomAction(e);
      if (zoomAction) {
        e.preventDefault();
        e.stopPropagation();
        applyZoomAction(zoomAction);
        return;
      }
    }
    if (!isTextInputFocused() && (e.ctrlKey || e.metaKey)) {
      if (lower === "z" && !e.shiftKey) {
        e.preventDefault();
        getActiveVp().undo();
        return;
      }
      if (lower === "y" || (lower === "z" && e.shiftKey)) {
        e.preventDefault();
        getActiveVp().redo();
        return;
      }
    }
    if (
      isCatalogNavFocused() &&
      !els.sidebar.classList.contains("collapsed") &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        (document.activeElement === els.catalogList && (e.key === "Home" || e.key === "End"))
      ) {
        e.preventDefault();
        navigateCatalogByKey(e.key);
        return;
      }
      if (document.activeElement === els.catalogList && e.key === "Enter") {
        const idx = getActiveCatalogIndex();
        const file = idx >= 0 ? visibleCatalogFiles[idx] : undefined;
        if (file) {
          e.preventDefault();
          openPdfInPane(activePane, file, { keepCatalogFocus: false });
          return;
        }
      }
      if (document.activeElement === els.catalogList && e.key === "Escape") {
        e.preventDefault();
        getActiveVp().focus();
        return;
      }
    }
    if (els.authOverlay && !els.authOverlay.classList.contains("hidden")) return;
    if (isTextInputFocused() || e.ctrlKey || e.metaKey || e.altKey) return;

    const sk = resolveScrollKey(e);
    if (sk) {
      e.preventDefault();
      if (!heldScrollKeys.has(sk)) {
        heldScrollKeys.add(sk);
      }
      syncScrollKeys(e.shiftKey);
      return;
    }

    const vp = getActiveVp();
    switch (lower) {
      case "g":
        vp.setLayoutMode(vp.layoutMode === "grid" ? "stream" : "grid");
        break;
      case "m":
        vp.setTool("pan");
        break;
      case "v":
        vp.setTool("select");
        break;
      case "d":
        vp.setTool("pen");
        break;
      case "a":
        vp.setTool("highlighter");
        break;
      case "e":
        vp.setTool("eraser");
        break;
      case "escape":
        if (
          (els.filterStateMenu && !els.filterStateMenu.classList.contains("hidden")) ||
          (els.filterYearMenu && !els.filterYearMenu.classList.contains("hidden"))
        ) {
          closeMultiFilterMenus();
        } else if (els.clearPageModal && !els.clearPageModal.classList.contains("hidden")) {
          closeClearPageModal();
        } else if (els.appInfoModal && !els.appInfoModal.classList.contains("hidden")) {
          els.appInfoModal.classList.remove("is-open");
          els.appInfoModal.classList.add("hidden");
        } else if (els.passwordModal && !els.passwordModal.classList.contains("hidden")) {
          els.passwordModal.classList.remove("is-open");
          els.passwordModal.classList.add("hidden");
        } else if (els.messagesModal && !els.messagesModal.classList.contains("hidden")) {
          els.messagesModal.classList.remove("is-open");
          els.messagesModal.classList.add("hidden");
        } else if (answerSheet.isClearAnswersOpen()) {
          answerSheet.closeClearAnswersModal();
        } else if (answerSheet.isReportOpen()) {
          answerSheet.closeReportModal();
        } else if (answerSheet.isExplanationOpen()) {
          answerSheet.closeExplanationModal();
        } else if (performancePanel.isOpen()) {
          performancePanel.setOpen(false);
        } else if (document.body.classList.contains("app-fullscreen")) {
          document.body.classList.remove("app-fullscreen");
          syncFullscreenUi();
        } else if (
          els.searchBar.classList.contains("hidden") ||
          (!searchCompact && !els.pdfSearchInput.value.trim())
        ) {
          if (vp.interactionTool !== "select") vp.setTool("select");
        }
        break;
      case "i":
        performancePanel.toggle();
        break;
      case "f":
        toggleFullscreen();
        break;
      case "b":
        setSidebarOpen(els.sidebar.classList.contains("collapsed"));
        break;
      case "s":
        toggleSplitPane();
        break;
      case "r":
        answerSheet.toggle();
        break;
      case "pagedown":
        e.preventDefault();
        vp.scrollToPage(vp.currentPage + 1, true);
        break;
      case "pageup":
        e.preventDefault();
        vp.scrollToPage(vp.currentPage - 1, true);
        break;
      default: {
        const zoomAction = resolveZoomAction(e);
        if (zoomAction) {
          e.preventDefault();
          applyZoomAction(zoomAction);
        }
        break;
      }
    }
  },
  true
);

let authMode: AuthMode = "login";
let currentUser: PublicUser | null = null;

function updateAdminMessageBadge(count: number): void {
  if (!els.adminMsgBadge) return;
  const n = Math.max(0, Math.round(Number(count) || 0));
  els.adminMsgBadge.textContent = String(n);
  els.adminMsgBadge.classList.toggle("hidden", n === 0);
}

async function loadAdminMessages(): Promise<void> {
  if (!els.messagesList || currentUser?.role !== "admin") return;
  els.messagesList.textContent = "Carregando...";
  try {
    const res = await fetch("/api/admin/messages");
    if (!res.ok) {
      els.messagesList.textContent = "Não foi possível carregar as mensagens.";
      return;
    }
    const data = (await res.json()) as AdminMessagesResponse;
    updateAdminMessageBadge(data.pendingCount || 0);
    els.messagesList.innerHTML = "";
    const msgs = Array.isArray(data.messages) ? data.messages : [];
    if (msgs.length === 0) {
      const empty = document.createElement("p");
      empty.className = "msg-empty";
      empty.textContent = "Nenhuma mensagem interna recebida.";
      els.messagesList.appendChild(empty);
      return;
    }
    for (const m of msgs) {
      const item = document.createElement("div");
      item.className = `msg-item is-${m.status === "resolved" ? "resolved" : m.status === "pending" ? "pending" : "read"}`;

      const head = document.createElement("div");
      head.className = "msg-item-head";

      const sender = document.createElement("span");
      sender.className = "msg-item-sender";
      sender.textContent = m.desiredUsername
        ? `${m.senderName} (@${m.desiredUsername})`
        : m.senderName;

      const meta = document.createElement("span");
      meta.className = "msg-item-meta";
      const dt = new Date(m.createdAt).toLocaleString("pt-BR");
      const statusLabel =
        m.status === "resolved" ? "Resolvida" : m.status === "pending" ? "Pendente" : "Lida";
      meta.textContent = `${statusLabel} • ${dt} • IP ${m.clientIp || "?"}`;

      head.appendChild(sender);
      head.appendChild(meta);

      const body = document.createElement("p");
      body.className = "msg-item-body";
      body.textContent = m.message;

      const actions = document.createElement("div");
      actions.className = "msg-item-actions";

      if (m.status !== "resolved") {
        const doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.className = "msg-act-btn";
        doneBtn.textContent = "Marcar resolvida";
        doneBtn.addEventListener("click", async () => {
          await fetch(`/api/admin/messages/${m.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "resolved" }),
          });
          loadAdminMessages();
        });
        actions.appendChild(doneBtn);
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "msg-act-btn is-danger";
      delBtn.textContent = "Excluir";
      delBtn.addEventListener("click", async () => {
        await fetch(`/api/admin/messages/${m.id}`, { method: "DELETE" });
        loadAdminMessages();
      });
      actions.appendChild(delBtn);

      item.appendChild(head);
      item.appendChild(body);
      item.appendChild(actions);
      els.messagesList.appendChild(item);
    }
  } catch {
    els.messagesList.textContent = "Erro de conexão ao carregar mensagens.";
  }
}

function setAuthMode(mode: AuthMode): void {
  authMode = mode === "request" ? "request" : "login";
  const isReq = authMode === "request";
  els.authTabLogin?.classList.toggle("active", !isReq);
  els.authTabLogin?.setAttribute("aria-selected", String(!isReq));
  els.authTabRegister?.classList.toggle("active", isReq);
  els.authTabRegister?.setAttribute("aria-selected", String(isReq));
  els.authForm?.classList.toggle("hidden", isReq);
  els.requestForm?.classList.toggle("hidden", !isReq);
  els.authError?.classList.add("hidden");
  els.reqError?.classList.add("hidden");
  els.reqSuccess?.classList.add("hidden");
}

function showAuthenticatedUser(user: PublicUser, pendingMessages = 0): void {
  currentUser = user;
  globalThis.__PDFV_USER_ID__ = user.id;
  if (els.userDisplay) {
    els.userDisplay.textContent = `${user.displayName} (@${user.username})`;
    els.userDisplay.title = `Conectado como ${user.displayName} (@${user.username})`;
  }
  const isAdmin = user.role === "admin";
  els.btnAdminMessages?.classList.toggle("hidden", !isAdmin);
  if (isAdmin) updateAdminMessageBadge(pendingMessages);
  els.userBar?.classList.remove("hidden");
  els.authOverlay?.classList.add("hidden");
  syncFsGateOverlay();
  answerSheet.syncUserPrefs();
}

let pendingLogoutPromise: Promise<unknown> | null = null;

function setupAuthUi(): () => void {
  els.authTabLogin?.addEventListener("click", () => setAuthMode("login"));
  els.authTabRegister?.addEventListener("click", () => setAuthMode("request"));

  els.reqMessage?.addEventListener("input", () => {
    if (els.reqCharCount && els.reqMessage) {
      els.reqCharCount.textContent = `${els.reqMessage.value.length}/500`;
    }
  });

  els.authForm?.addEventListener("submit", async (e: SubmitEvent) => {
    e.preventDefault();
    if (!els.authSubmit) return;
    const username = (els.authUsername?.value || "").trim();
    const password = els.authPassword?.value || "";

    if (els.authError) {
      els.authError.textContent = "";
      els.authError.classList.add("hidden");
    }
    els.authSubmit.disabled = true;
    try {
      if (pendingLogoutPromise) {
        await pendingLogoutPromise;
        pendingLogoutPromise = null;
      }
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json().catch(() => ({}))) as AuthResponse;
      if (!res.ok || !data?.user) {
        if (els.authError) {
          els.authError.textContent = data?.error || "Usuário ou senha inválidos.";
          els.authError.classList.remove("hidden");
        }
        return;
      }
      const meRes = await fetch("/api/auth/me").catch(() => null);
      const meData =
        meRes && meRes.ok ? ((await meRes.json().catch(() => ({}))) as AuthResponse) : {};
      showAuthenticatedUser(data.user, Number(meData.pendingMessages || 0));
      await initCatalog();
    } catch {
      if (els.authError) {
        els.authError.textContent = "Erro de conexão com o servidor.";
        els.authError.classList.remove("hidden");
      }
    } finally {
      els.authSubmit.disabled = false;
    }
  });

  els.requestForm?.addEventListener("submit", async (e: SubmitEvent) => {
    e.preventDefault();
    if (!els.reqSubmit) return;
    if (els.reqError) {
      els.reqError.textContent = "";
      els.reqError.classList.add("hidden");
    }
    if (els.reqSuccess) {
      els.reqSuccess.textContent = "";
      els.reqSuccess.classList.add("hidden");
    }
    els.reqSubmit.disabled = true;
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: (els.reqName?.value || "").trim(),
          desiredUsername: (els.reqDesiredUser?.value || "").trim(),
          message: (els.reqMessage?.value || "").trim(),
          website: els.reqWebsite?.value || "",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as ApiErrorResponse;
      if (!res.ok) {
        if (els.reqError) {
          els.reqError.textContent = data?.error || "Não foi possível enviar a mensagem.";
          els.reqError.classList.remove("hidden");
        }
        return;
      }
      if (els.reqSuccess) {
        els.reqSuccess.textContent =
          "Mensagem registrada no servidor. Aguarde o administrador criar seu acesso.";
        els.reqSuccess.classList.remove("hidden");
      }
      els.requestForm?.reset();
      if (els.reqCharCount) els.reqCharCount.textContent = "0/500";
    } catch {
      if (els.reqError) {
        els.reqError.textContent = "Erro de conexão com o servidor.";
        els.reqError.classList.remove("hidden");
      }
    } finally {
      els.reqSubmit.disabled = false;
    }
  });

  function openBlurModal(modalEl: HTMLElement | null): void {
    if (!modalEl) return;
    modalEl.classList.remove("hidden");
    modalEl.classList.add("is-open");
  }

  function closeBlurModal(modalEl: HTMLElement | null): void {
    if (!modalEl) return;
    modalEl.classList.remove("is-open");
    modalEl.classList.add("hidden");
  }

  function updateAppInfoStats(): void {
    if (!els.appInfoDbStats) return;
    const files = catalogData?.files || [];
    if (!currentUser || files.length === 0) {
      els.appInfoDbStats.classList.add("hidden");
      els.appInfoDbStats.textContent = "";
      return;
    }
    const objCount = files.filter((f) => getFileCategories(f).includes("objetiva")).length;
    els.appInfoDbStats.textContent = `${files.length} PDFs na base de dados (${objCount} provas objetivas)`;
    els.appInfoDbStats.classList.remove("hidden");
  }

  els.btnAppInfo?.addEventListener("click", () => {
    updateAppInfoStats();
    openBlurModal(els.appInfoModal);
  });
  els.appInfoModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === els.appInfoModal) closeBlurModal(els.appInfoModal);
  });

  els.btnAdminMessages?.addEventListener("click", () => {
    openBlurModal(els.messagesModal);
    loadAdminMessages();
  });
  els.btnMessagesRefresh?.addEventListener("click", () => loadAdminMessages());
  els.messagesModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === els.messagesModal) closeBlurModal(els.messagesModal);
  });

  function closePasswordModal(): void {
    closeBlurModal(els.passwordModal);
    els.passwordForm?.reset();
    els.pwError?.classList.add("hidden");
    els.pwSuccess?.classList.add("hidden");
  }

  els.btnChangePassword?.addEventListener("click", () => {
    els.passwordForm?.reset();
    els.pwError?.classList.add("hidden");
    els.pwSuccess?.classList.add("hidden");
    openBlurModal(els.passwordModal);
    els.pwCurrent?.focus();
  });
  els.passwordModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === els.passwordModal) closePasswordModal();
  });

  els.passwordForm?.addEventListener("submit", async (e: SubmitEvent) => {
    e.preventDefault();
    if (!els.pwSubmit) return;
    els.pwError?.classList.add("hidden");
    els.pwSuccess?.classList.add("hidden");
    const currentPassword = els.pwCurrent?.value || "";
    const newPassword = els.pwNew?.value || "";
    const confirmPassword = els.pwConfirm?.value || "";

    if (newPassword !== confirmPassword) {
      if (els.pwError) {
        els.pwError.textContent = "A confirmação não confere com a nova senha.";
        els.pwError.classList.remove("hidden");
      }
      return;
    }

    els.pwSubmit.disabled = true;
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as ApiErrorResponse;
      if (!res.ok) {
        if (els.pwError) {
          els.pwError.textContent = data?.error || "Não foi possível alterar a senha.";
          els.pwError.classList.remove("hidden");
        }
        return;
      }
      els.passwordForm?.reset();
      if (els.pwSuccess) {
        els.pwSuccess.textContent =
          "Senha alterada com sucesso. Outras sessões foram encerradas.";
        els.pwSuccess.classList.remove("hidden");
      }
    } catch {
      if (els.pwError) {
        els.pwError.textContent = "Erro de conexão com o servidor.";
        els.pwError.classList.remove("hidden");
      }
    } finally {
      els.pwSubmit.disabled = false;
    }
  });

  const syncAuthViewport = (): void => {
    const overlay = els.authOverlay;
    if (!overlay || overlay.classList.contains("hidden")) return;
    const vv = window.visualViewport;
    if (!vv) {
      overlay.style.removeProperty("--auth-vv-top");
      overlay.style.removeProperty("--auth-vv-height");
      overlay.classList.remove("keyboard-open");
      return;
    }
    overlay.style.setProperty("--auth-vv-top", `${Math.max(0, Math.round(vv.offsetTop))}px`);
    overlay.style.setProperty("--auth-vv-height", `${Math.max(180, Math.round(vv.height))}px`);
    const keyboardOpen = window.innerHeight - vv.height > 120 || vv.height < 560;
    overlay.classList.toggle("keyboard-open", keyboardOpen);
  };

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncAuthViewport);
    window.visualViewport.addEventListener("scroll", syncAuthViewport);
  }
  window.addEventListener("resize", syncAuthViewport);

  els.authOverlay?.addEventListener("focusin", (e: FocusEvent) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    setTimeout(() => {
      syncAuthViewport();
      target.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 150);
  });

  const openAuthModal = (): void => {
    setAuthMode("login");
    els.authOverlay?.classList.remove("hidden");
    syncAuthViewport();
    if (els.authSubmit) els.authSubmit.disabled = false;
    setTimeout(() => els.authUsername?.focus(), 0);
  };

  function performLogout(): void {
    if (activeSyncEventSource) {
      try {
        activeSyncEventSource.close();
      } catch {}
      activeSyncEventSource = null;
    }
    if (statePatchTimer) {
      clearTimeout(statePatchTimer);
      statePatchTimer = null;
    }
    pendingStatePatch = null;
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = null;
    }
    isApplyingRemote = false;

    globalThis.__PDFV_USER_ID__ = null;
    currentUser = null;
    serverState = null;
    catalogData = null;
    activeFiles.primary = null;
    activeFiles.secondary = null;

    // Close all modals/drawers immediately
    pendingClearVp = null;
    for (const m of [els.clearPageModal, els.passwordModal, els.messagesModal, els.appInfoModal]) {
      if (!m) continue;
      m.classList.remove("is-open");
      m.classList.add("hidden");
    }
    try {
      performancePanel.setOpen(false);
    } catch {}
    try {
      answerSheet.resetForLogout();
    } catch {}
    try {
      closeSecondaryPane(false);
    } catch {}
    try {
      primaryVp.clearDocument();
    } catch {}
    try {
      secondaryVp?.clearDocument?.();
    } catch {}
    try {
      setSidebarOpen(true, false);
    } catch {}

    // Reset visible user/catalog UI so next user never sees stale data behind the blur card
    if (els.userDisplay) {
      els.userDisplay.textContent = "";
      els.userDisplay.title = "Conta ativa";
    }
    els.btnAdminMessages?.classList.add("hidden");
    els.userBar?.classList.add("hidden");
    if (els.catalogList) els.catalogList.innerHTML = "";
    if (els.catalogSearch) els.catalogSearch.value = "";
    searchFilter = "";
    if (els.labelNumPages) els.labelNumPages.textContent = "/ 0";
    if (els.inputPage) els.inputPage.value = "1";
    if (els.authUsername) els.authUsername.value = "";
    if (els.authPassword) els.authPassword.value = "";
    if (els.authError) {
      els.authError.textContent = "";
      els.authError.classList.add("hidden");
    }
    document.body.classList.remove("app-fullscreen");
    syncFullscreenUi();

    // Return straight to login screen immediately (no blocking reload)
    openAuthModal();

    // Revoke session server-side in parallel (login waits for this promise before POST /login)
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;
    pendingLogoutPromise = fetch("/api/auth/logout", {
      method: "POST",
      keepalive: true,
      signal: ctrl?.signal,
    })
      .catch(() => {})
      .finally(() => {
        if (tid) clearTimeout(tid);
      });
  }

  els.btnLogout?.addEventListener("click", (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    performLogout();
  });

  return openAuthModal;
}

function hideBootOverlay(): void {
  const el = $<HTMLElement>("boot-overlay");
  if (!el || el.classList.contains("hidden")) return;
  el.classList.add("is-hidden");
  setTimeout(() => el.classList.add("hidden"), 220);
}

async function bootstrapAuth(): Promise<void> {
  const openAuthModal = setupAuthUi();
  try {
    const res = await fetch("/api/auth/me");
    const data: AuthResponse = res.ok
      ? ((await res.json()) as AuthResponse)
      : { authenticated: false };
    if (data.authenticated && data.user) {
      showAuthenticatedUser(data.user, Number(data.pendingMessages || 0));
      await Promise.all([initCatalog(), autoFullscreenReady]);
    } else {
      await autoFullscreenReady;
      openAuthModal();
    }
  } catch {
    await autoFullscreenReady;
    openAuthModal();
  } finally {
    requestAnimationFrame(() => requestAnimationFrame(hideBootOverlay));
  }
}

bootstrapAuth();
