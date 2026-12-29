import { GpuPdfViewport } from "/gpu-pdf-viewport.js?v=36";
import { createAnswerSheetController } from "/answer-sheet.js?v=12";
import { createBiDashboardController } from "/bi-dashboard.js?v=3";
import { fuzzyScore } from "/fuzzy-search.js?v=1";

const $ = (id) => document.getElementById(id);

const els = {
  sidebar: $("sidebar"),
  sidebarResizer: $("sidebar-resizer"),
  sidebarBackdrop: $("sidebar-backdrop"),
  catalogStats: $("catalog-stats"),
  sidebarCatFilters: $("sidebar-cat-filters"),
  filterState: $("filter-state"),
  filterYear: $("filter-year"),
  sidebarFilters: $("sidebar-filters"),
  btnToggleFilter: $("btn-toggle-filter"),
  catalogSearch: $("catalog-search"),
  catalogList: $("catalog-list"),
  localFileInput: $("local-file-input"),
  btnEmptyUpload: $("btn-empty-upload"),
  emptyPrimary: $("empty-primary"),

  workspace: document.querySelector(".workspace"),
  toolbar: document.querySelector(".toolbar"),
  btnToggleSidebar: $("btn-toggle-sidebar"),
  btnToggleOptions: $("btn-toggle-options"),

  btnPrevPage: $("btn-prev-page"),
  inputPage: $("input-page"),
  labelNumPages: $("label-num-pages"),
  btnNextPage: $("btn-next-page"),

  btnZoomOut: $("btn-zoom-out"),
  labelZoom: $("label-zoom"),
  btnZoomIn: $("btn-zoom-in"),

  btnToolSelect: $("btn-tool-select"),
  btnToolPan: $("btn-tool-pan"),
  btnToolPen: $("btn-tool-pen"),
  btnToolHighlighter: $("btn-tool-highlighter"),
  btnToolEraser: $("btn-tool-eraser"),

  drawDock: $("draw-dock"),
  scrollDock: $("scroll-dock"),
  btnScrollUp: $("btn-scroll-up"),
  btnScrollDown: $("btn-scroll-down"),
  viewportGrid: $("viewport-grid"),
  answerResizer: $("answer-resizer"),
  answerPanel: $("answer-panel"),
  drawSwatches: $("draw-swatches"),
  inputDrawColor: $("input-draw-color"),
  inputDrawWidth: $("input-draw-width"),
  labelDrawWidth: $("label-draw-width"),
  btnPenStyle: $("btn-pen-style"),
  btnPenOnly: $("btn-pen-only"),
  btnDrawUndo: $("btn-draw-undo"),
  btnDrawRedo: $("btn-draw-redo"),
  btnDrawClear: $("btn-draw-clear"),

  btnShaderToggle: $("btn-shader-toggle"),

  btnSearchToggle: $("btn-search-toggle"),
  searchBar: $("search-bar"),
  pdfSearchInput: $("pdf-search-input"),
  pdfSearchStatus: $("pdf-search-status"),
  btnSearchPrev: $("btn-search-prev"),
  btnSearchNext: $("btn-search-next"),
  btnSearchClose: $("btn-search-close"),
  btnFullscreen: $("btn-fullscreen"),
  btnExitFullscreen: $("btn-exit-fullscreen"),

  panePrimary: $("pane-primary"),
  paneSecondary: $("pane-secondary"),
  secondaryTitle: $("secondary-title"),
  btnCloseSecondary: $("btn-close-secondary"),
  stagePrimary: $("stage-primary"),
  stageSecondary: $("stage-secondary"),
  loadingPrimary: $("loading-primary"),
  loadingSecondary: $("loading-secondary"),

  dropOverlay: $("drop-overlay"),
};

let catalogData = { root: "", totalFiles: 0, totalBytes: 0, files: [] };
let visibleCatalogFiles = [];
let searchFilter = "";
let hiddenCategories = new Set(); // subset of "edital" | "gabarito" | "objetiva" | "discursiva"
let stateFilter = "";
let yearFilter = "";

const BR_UFS = new Set([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
]);

function getFileYear(file) {
  const src = `${file.folder || ""} ${file.name || ""} ${file.title || ""}`;
  const m = src.match(/(?:^|[^0-9])(20\d{2})(?:[^0-9]|$)/);
  return m ? m[1] : "";
}

function getFileState(file) {
  const folder = String(file.folder || "").toUpperCase();
  const name = String(file.name || "").toUpperCase();
  const nameUf = name.match(/-\s*([A-Z]{2})\s*-\s*20\d{2}/);
  if (nameUf && BR_UFS.has(nameUf[1])) return nameUf[1];
  const folderParts = folder.split(/[_\s-]+/);
  for (const part of folderParts) {
    if (BR_UFS.has(part)) return part;
  }
  for (const part of folderParts) {
    if (/^(TJ|MP|UF|TCE|TRE|TRF|SEFAZ|PG|PC|PM|DP|CM)([A-Z]{2})$/.test(part)) {
      const uf = part.slice(-2);
      if (BR_UFS.has(uf)) return uf;
    }
  }
  return "Federal";
}

function syncFacetSelects() {
  const files = catalogData?.files || [];
  const stateSet = new Set();
  const yearSet = new Set();
  for (const f of files) {
    stateSet.add(getFileState(f));
    const yr = getFileYear(f);
    if (yr) yearSet.add(yr);
  }
  const states = [...stateSet].sort((a, b) => {
    if (a === "Federal") return -1;
    if (b === "Federal") return 1;
    return a.localeCompare(b, "pt-BR");
  });
  const years = [...yearSet].sort((a, b) => b.localeCompare(a));

  if (els.filterState) {
    els.filterState.innerHTML = `<option value="">Todos estados</option>` +
      states.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
    if (stateFilter && !stateSet.has(stateFilter)) stateFilter = "";
    els.filterState.value = stateFilter;
  }
  if (els.filterYear) {
    els.filterYear.innerHTML = `<option value="">Todos anos</option>` +
      years.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join("");
    if (yearFilter && !yearSet.has(yearFilter)) yearFilter = "";
    els.filterYear.value = yearFilter;
  }
}
let activePane = "primary"; // "primary" | "secondary"
let activeFiles = { primary: null, secondary: null };
let searchMatches = [];
let searchIdx = 0;
let searchRunId = 0;
let searchDebounceTimer = null;

// Cross-device server-persisted state + SSE real-time sync
const CLIENT_ID = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
let serverState = null;
let isApplyingRemote = false;
let pendingStatePatch = null;
let statePatchTimer = null;

function isObj(v) {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

function mergeDeep(base, patch) {
  const out = { ...(base || {}) };
  for (const [k, v] of Object.entries(patch || {})) {
    if (isObj(v) && isObj(out[k])) out[k] = mergeDeep(out[k], v);
    else out[k] = v;
  }
  return out;
}

function flushStatePatch() {
  statePatchTimer = null;
  if (!pendingStatePatch) return;
  const patch = pendingStatePatch;
  pendingStatePatch = null;
  fetch("/api/state", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ patch, clientId: CLIENT_ID }),
  }).catch((err) => console.warn("[sync] PATCH /api/state falhou:", err));
}

function pushState(patch, delayMs = 0) {
  if (isApplyingRemote) return;
  serverState = mergeDeep(serverState, patch);
  pendingStatePatch = mergeDeep(pendingStatePatch, patch);
  if (delayMs <= 0) {
    if (statePatchTimer) clearTimeout(statePatchTimer);
    flushStatePatch();
    return;
  }
  if (statePatchTimer) clearTimeout(statePatchTimer);
  statePatchTimer = setTimeout(flushStatePatch, delayMs);
}

function pushDrawings(docUrl, strokes) {
  if (isApplyingRemote || !docUrl) return;
  fetch(`/api/drawings/${encodeURIComponent(docUrl)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ strokes, clientId: CLIENT_ID }),
  })
    .then((res) => {
      if (!res.ok) console.warn(`[sync] PUT /api/drawings falhou (${res.status})`);
    })
    .catch((err) => console.warn("[sync] PUT /api/drawings erro:", err));
}

async function syncDrawingsFromServer(vp, docUrl) {
  if (!docUrl || docUrl.startsWith("local://")) return;
  try {
    const res = await fetch(`/api/drawings/${encodeURIComponent(docUrl)}`);
    if (!res.ok) return;
    const data = await res.json();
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

function findCatalogDoc(docRef) {
  if (!catalogData || !docRef) return null;
  return (
    catalogData.files.find(
      (f) => f.url === docRef.url || (docRef.id && f.id === docRef.id)
    ) || null
  );
}

const drawerMq = window.matchMedia("(max-width: 1024px)");
const compactToolbarMq = window.matchMedia("(max-width: 900px)");

function isDrawerLayout() {
  return drawerMq.matches;
}

function isMobileLayout() {
  return compactToolbarMq.matches;
}

const SIDEBAR_MIN_WIDTH = 240;
const SIDEBAR_DEFAULT_WIDTH = 320;
const SIDEBAR_MAX_WIDTH = 720;
let preferredSidebarWidth = SIDEBAR_DEFAULT_WIDTH;

function getSidebarMaxWidth() {
  return Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, Math.floor(window.innerWidth * 0.65)));
}

function clampSidebarWidth(width) {
  const num = typeof width === "number" && Number.isFinite(width) ? Math.round(width) : SIDEBAR_DEFAULT_WIDTH;
  return Math.max(SIDEBAR_MIN_WIDTH, Math.min(getSidebarMaxWidth(), num));
}

function setSidebarWidth(width, sync = true, delayMs = 0) {
  const raw = typeof width === "number" && Number.isFinite(width) ? Math.round(width) : SIDEBAR_DEFAULT_WIDTH;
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

function initSidebarResizer() {
  const resizer = els.sidebarResizer;
  if (!resizer) return;
  let dragState = null;

  const stopDrag = (commit) => {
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

  resizer.addEventListener("pointerdown", (e) => {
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

  resizer.addEventListener("pointermove", (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    setSidebarWidth(dragState.startWidth + (e.clientX - dragState.startX), false);
  });

  resizer.addEventListener("pointerup", (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    stopDrag(true);
  });

  resizer.addEventListener("pointercancel", (e) => {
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

  resizer.addEventListener("keydown", (e) => {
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

let autoFitTimer = null;
let autoFitRaf1 = null;
let autoFitRaf2 = null;
let sidebarTransitioning = false;
let activeWaitCleanup = null;

function cancelPendingAutoFit() {
  if (activeWaitCleanup) {
    activeWaitCleanup();
    activeWaitCleanup = null;
  }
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

function runAutoFitWidth() {
  for (const vp of [primaryVp, secondaryVp]) {
    if (vp && vp.numPages > 0 && vp.layoutMode !== "grid") {
      vp._resize();
      vp.fitWidth(true);
    }
  }
}

function flushAutoFitAfterLayout() {
  cancelPendingAutoFit();
  autoFitRaf1 = requestAnimationFrame(() => {
    autoFitRaf1 = null;
    autoFitRaf2 = requestAnimationFrame(() => {
      autoFitRaf2 = null;
      runAutoFitWidth();
    });
  });
}

function waitForPanelThenFit(panelEl, maxWaitMs = 260) {
  cancelPendingAutoFit();
  sidebarTransitioning = panelEl === els.sidebar;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    sidebarTransitioning = false;
    activeWaitCleanup = null;
    if (autoFitTimer !== null) {
      clearTimeout(autoFitTimer);
      autoFitTimer = null;
    }
    panelEl?.removeEventListener("transitionend", onEnd);
    panelEl?.removeEventListener("transitioncancel", onEnd);
    flushAutoFitAfterLayout();
  };
  const onEnd = (e) => {
    if (
      e.target === panelEl &&
      (e.propertyName === "width" || e.propertyName === "min-width" || e.propertyName === "flex-basis")
    ) {
      finish();
    }
  };
  activeWaitCleanup = () => {
    sidebarTransitioning = false;
    panelEl?.removeEventListener("transitionend", onEnd);
    panelEl?.removeEventListener("transitioncancel", onEnd);
  };
  if (panelEl) {
    panelEl.addEventListener("transitionend", onEnd);
    panelEl.addEventListener("transitioncancel", onEnd);
  }
  autoFitTimer = setTimeout(finish, maxWaitMs);
}

function scheduleAutoFitWidth(delayMs = 0) {
  if (sidebarTransitioning) return;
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

function setSidebarOpen(open, sync = true) {
  const wasCollapsed = els.sidebar.classList.contains("collapsed");
  const nextCollapsed = !open;
  els.sidebar.classList.toggle("collapsed", nextCollapsed);
  els.sidebarBackdrop.classList.toggle("hidden", !open || !isDrawerLayout());
  if (sync) {
    pushState({ sidebarOpen: Boolean(open) });
  }
  if (wasCollapsed !== nextCollapsed && !isDrawerLayout()) {
    waitForPanelThenFit(els.sidebar, 260);
  }
}

initSidebarResizer();

const ANSWER_MIN_WIDTH = 260;
const ANSWER_DEFAULT_WIDTH = 336;
const ANSWER_MAX_WIDTH = 680;
let preferredAnswerWidth = ANSWER_DEFAULT_WIDTH;

function getAnswerMaxWidth() {
  return Math.max(ANSWER_MIN_WIDTH, Math.min(ANSWER_MAX_WIDTH, Math.floor(window.innerWidth * 0.6)));
}

function clampAnswerWidth(width) {
  const num = typeof width === "number" && Number.isFinite(width) ? Math.round(width) : ANSWER_DEFAULT_WIDTH;
  return Math.max(ANSWER_MIN_WIDTH, Math.min(getAnswerMaxWidth(), num));
}

function setAnswerWidth(width, sync = true, delayMs = 0) {
  const raw = typeof width === "number" && Number.isFinite(width) ? Math.round(width) : ANSWER_DEFAULT_WIDTH;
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

function initAnswerResizer() {
  const resizer = els.answerResizer;
  const panel = els.answerPanel;
  if (!resizer || !panel) return;
  let dragState = null;

  const stopDrag = (commit) => {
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

  resizer.addEventListener("pointerdown", (e) => {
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

  resizer.addEventListener("pointermove", (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    setAnswerWidth(dragState.startWidth + (dragState.startX - e.clientX), false);
  });

  resizer.addEventListener("pointerup", (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    stopDrag(true);
  });

  resizer.addEventListener("pointercancel", (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    stopDrag(true);
  });

  resizer.addEventListener("lostpointercapture", () => stopDrag(true));

  resizer.addEventListener("dblclick", () => {
    if (isDrawerLayout() || panel.classList.contains("hidden")) return;
    setAnswerWidth(ANSWER_DEFAULT_WIDTH, true);
    scheduleAutoFitWidth(0);
  });

  resizer.addEventListener("keydown", (e) => {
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

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createViewport(paneName, stageEl, loadingEl) {
  const vp = new GpuPdfViewport(stageEl, {
    onStateChange: (state) => {
      if (state.loading !== undefined) {
        loadingEl.classList.toggle("hidden", !state.loading);
        const fill = loadingEl.querySelector(".loading-fill");
        if (fill && state.progress !== null && state.progress !== undefined) {
          fill.style.width = `${Math.max(10, state.progress)}%`;
        }
        if (state.loading === false && vp.docUrl) {
          const savedPage = serverState?.pages?.[vp.docUrl];
          if (typeof savedPage === "number" && savedPage >= 1 && savedPage <= vp.numPages && savedPage !== vp.currentPage) {
            vp.scrollToPage(savedPage, false);
          }
          syncDrawingsFromServer(vp, vp.docUrl);
        }
      }
      if (state.currentPage !== undefined && state.loading === undefined && vp.docUrl) {
        pushState({ pages: { [vp.docUrl]: state.currentPage } }, 180);
      }
      if (state.layoutMode !== undefined) {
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
    onStrokesChange: (docUrl, strokes) => {
      pushDrawings(docUrl, strokes);
    },
    onSearchMatchSelect: (match, idx) => {
      if (paneName !== activePane) return;
      if (searchMatches.length === 0) return;
      const resolvedIdx = idx >= 0 && idx < searchMatches.length ? idx : searchMatches.indexOf(match);
      if (resolvedIdx >= 0) {
        searchIdx = resolvedIdx;
        els.pdfSearchStatus.textContent = `${searchIdx + 1}/${searchMatches.length}`;
        vp.focusSearchMatch(searchMatches[searchIdx], searchMatches);
      }
    },
  });
  return vp;
}

const primaryVp = createViewport("primary", els.stagePrimary, els.loadingPrimary);
let secondaryVp = null;

const answerSheet = createAnswerSheetController({
  clientId: CLIENT_ID,
  getActiveDoc: () => activeFiles[activePane] || null,
  onToggle: () => scheduleAutoFitWidth(0),
});

const biDashboard = createBiDashboardController({
  onOpenDoc: (docUrl) => {
    const file = catalogData?.files?.find((f) => f.url === docUrl);
    if (file) openPdfInPane(activePane, file);
  },
});

function getActiveVp() {
  return activePane === "secondary" && secondaryVp ? secondaryVp : primaryVp;
}

function setActivePane(pane, sync = true, focusViewport = true) {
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

function syncToolbarFromState(state) {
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
  }
  if (state.tool !== undefined) {
    els.btnToolSelect.classList.toggle("active", state.tool === "select");
    els.btnToolPan.classList.toggle("active", state.tool === "pan");
    els.btnToolPen.classList.toggle("active", state.tool === "pen");
    els.btnToolHighlighter.classList.toggle("active", state.tool === "highlighter");
    els.btnToolEraser.classList.toggle("active", state.tool === "eraser");
    const isDraw =
      state.tool === "pen" || state.tool === "highlighter" || state.tool === "eraser";
    const wasHidden = els.drawDock.classList.contains("hidden");
    els.drawDock.classList.toggle("hidden", !isDraw);
    if (isDraw && wasHidden) {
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
      els.btnPenStyle.title = isFountain
        ? "Tinteiro (pressão dinâmica da caneta) — clique para Esferográfica"
        : "Esferográfica (traço uniforme) — clique para Tinteiro";
    }
    if (ds.penOnlyMode !== undefined && els.btnPenOnly) {
      els.btnPenOnly.classList.toggle("active", Boolean(ds.penOnlyMode));
      els.btnPenOnly.title = ds.penOnlyMode
        ? "Rejeição de palma ATIVA: só a caneta desenha; dedos rolam/dão zoom"
        : "Rejeição de palma DESATIVADA: toque e caneta desenham";
    }
    for (const sw of els.drawSwatches.querySelectorAll(".swatch")) {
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

function updateHeaderDocInfo() {
  const file = activeFiles[activePane];
  els.emptyPrimary?.classList.toggle("hidden", Boolean(activeFiles.primary));
  document.title = file
    ? `${file.title} — PDF Dispatcher`
    : "PDF Dispatcher — Leitor e Editor WebGL2";
}

function ensureSecondaryPane() {
  els.paneSecondary.classList.remove("hidden");
  if (!secondaryVp) {
    secondaryVp = createViewport("secondary", els.stageSecondary, els.loadingSecondary);
    secondaryVp.setShaderMode(primaryVp.shaderMode);
    secondaryVp.setSharpen(primaryVp.sharpen);
  }
}

function closeSecondaryPane(sync = true) {
  els.paneSecondary.classList.add("hidden");
  if (activePane === "secondary") setActivePane("primary", sync);
  if (sync) {
    pushState({ splitOpen: false });
  }
}

function openPdfInPane(pane, file, { sync = true, keepCatalogFocus = false } = {}) {
  if (!keepCatalogFocus && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
    document.activeElement.blur();
  }
  if (pane === "secondary") ensureSecondaryPane();
  activeFiles[pane] = file;
  if (pane === activePane) resetSearchState();

  const vp = pane === "secondary" ? secondaryVp : primaryVp;
  vp.loadPdf(file.url, file.title);
  if (pane === "secondary") {
    els.secondaryTitle.textContent = file.folder ? `${file.folder} — ${file.title}` : file.title;
  }
  setActivePane(pane, sync, !keepCatalogFocus);
  renderCatalog();
  if (keepCatalogFocus) {
    const idx = visibleCatalogFiles.findIndex((f) => f.url === file.url);
    if (idx >= 0) {
      const activeRow = els.catalogList.querySelectorAll(".file-row")[idx];
      activeRow?.scrollIntoView({ block: "nearest" });
    }
  }
  if (sync && !file.url.startsWith("local://")) {
    const docRef = { id: file.id, name: file.name, title: file.title, folder: file.folder, sizeBytes: file.sizeBytes, url: file.url };
    if (pane === "secondary") {
      pushState({ secondaryDoc: docRef, splitOpen: true });
    } else {
      pushState({ primaryDoc: docRef });
    }
  }
}

function clearPaneIfMatches(docUrl) {
  for (const pane of ["primary", "secondary"]) {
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

async function deleteLibraryFile(file) {
  if (!confirm(`Remover "${file.title}" da biblioteca e apagar suas anotações?`)) return;
  const rel = file.id.split("/").map(encodeURIComponent).join("/");
  try {
    const res = await fetch(`/api/pdfs/${rel}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || "Não foi possível remover o PDF.");
      return;
    }
    clearPaneIfMatches(file.url);
    await refreshCatalog();
  } catch {
    alert("Erro de conexão ao remover o PDF.");
  }
}

function getFileCategories(file) {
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
    /gabarito[_ ]definitiv[ao]|gabarito[_ ]oficial|gabarito[_ ]extraoficial|alteracoes[_ ]gabaritos/.test(raw) ||
    (hasGabaritoWord && !/objetiv/.test(raw));
  if (isGabaritoDoc) {
    return ["gabarito"];
  }
  const hasObj = /objetiv|caderno|prova/.test(raw);
  const hasDisc = /discursiv|pratica|espelho|padrao[_ ]resposta|redacao/.test(raw);
  if (hasObj && !hasDisc) return ["objetiva"];
  const cats = [];
  if (/objetiv/.test(raw)) cats.push("objetiva");
  if (hasDisc) cats.push("discursiva");
  return cats.length > 0 ? cats : ["outros"];
}

function isFileVisibleByCategory(file) {
  if (hiddenCategories.size === 0) return true;
  const cats = getFileCategories(file);
  if (cats.includes("outros")) return true;
  return cats.some((c) => !hiddenCategories.has(c));
}

function syncCategoryToggleButtons() {
  if (!els.sidebarCatFilters) return;
  for (const btn of els.sidebarCatFilters.querySelectorAll(".cat-toggle-btn")) {
    const cat = btn.dataset.cat;
    const hidden = hiddenCategories.has(cat);
    btn.classList.toggle("is-visible", !hidden);
    btn.classList.toggle("is-hidden", hidden);
    btn.setAttribute("aria-pressed", String(!hidden));
  }
}

function renderCatalog() {
  const files = catalogData?.files || [];
  const facetFiltered = files.filter((f) => {
    if (!isFileVisibleByCategory(f)) return false;
    if (stateFilter && getFileState(f) !== stateFilter) return false;
    if (yearFilter && getFileYear(f) !== yearFilter) return false;
    return true;
  });

  const q = searchFilter.trim();
  let matched;
  if (!q) {
    matched = facetFiltered;
  } else {
    const scored = [];
    for (let i = 0; i < facetFiltered.length; i++) {
      const f = facetFiltered[i];
      const hay = `${f.folder || ""} ${f.title || ""} ${f.name || ""}`;
      const score = fuzzyScore(hay, q);
      if (score > 0) scored.push({ f, score, idx: i });
    }
    scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
    matched = scored.map((item) => item.f);
  }

  const hasFacetFilter = hiddenCategories.size > 0 || Boolean(stateFilter) || Boolean(yearFilter);
  els.catalogStats.textContent =
    files.length === 0
      ? "Biblioteca vazia"
      : hasFacetFilter
      ? `${facetFiltered.length}/${files.length} PDFs • ${formatBytes(catalogData.totalBytes || 0)}`
      : `${files.length} PDF${files.length === 1 ? "" : "s"} • ${formatBytes(catalogData.totalBytes || 0)}`;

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
      empty.querySelector("button").addEventListener("click", () => els.localFileInput.click());
    } else if (searchFilter.trim()) {
      empty.innerHTML = `<p class="muted">Nenhum PDF encontrado para "${escapeHtml(searchFilter)}".</p>`;
    } else {
      empty.innerHTML = `<p class="muted">Todos os PDFs das categorias selecionadas estão ocultos.</p>`;
    }
    els.catalogList.appendChild(empty);
    return;
  }

  const currentFile = activeFiles[activePane] || activeFiles.primary;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < matched.length; i++) {
    const file = matched[i];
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
    row.innerHTML = `
      <div class="file-main">
        <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.title)}</div>
        <div class="file-sub">
          ${file.unsynced ? `<span class="unsynced-tag" title="PDF adicionado pela UI — sincronize pelo chat para mapear gabarito e explicações">Não sincronizado</span>` : ""}
          ${file.folder ? `<span class="folder-tag">${escapeHtml(file.folder)}</span>` : ""}
          <span>${formatBytes(file.sizeBytes)}</span>
        </div>
      </div>
      <div class="file-actions">
        <button class="btn-split-file" type="button" title="Abrir no painel dividido" aria-label="Abrir no painel dividido">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>
          </svg>
        </button>
        <button class="btn-delete-file" type="button" title="Remover PDF da biblioteca" aria-label="Remover">&#10005;</button>
      </div>
    `;

    row.addEventListener("click", (e) => {
      if (e.target.closest(".btn-split-file") || e.target.closest(".btn-delete-file")) return;
      openPdfInPane(activePane, file, { keepCatalogFocus: true });
      els.catalogList.focus({ preventScroll: true });
    });

    row.querySelector(".btn-split-file").addEventListener("click", (e) => {
      e.stopPropagation();
      openPdfInPane("secondary", file);
    });

    row.querySelector(".btn-delete-file").addEventListener("click", (e) => {
      e.stopPropagation();
      deleteLibraryFile(file);
    });

    frag.appendChild(row);
  }

  els.catalogList.appendChild(frag);
}

function getActiveCatalogIndex() {
  const currentFile = activeFiles[activePane] || activeFiles.primary;
  if (!currentFile) return -1;
  return visibleCatalogFiles.findIndex((f) => f.url === currentFile.url);
}

function isCatalogNavFocused() {
  const active = document.activeElement;
  return active === els.catalogList || active === els.catalogSearch;
}

function navigateCatalogByKey(key) {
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
  openPdfInPane(activePane, visibleCatalogFiles[nextIdx], { keepCatalogFocus: true });
  return true;
}

async function refreshCatalog() {
  try {
    const res = await fetch("/api/catalog");
    if (!res.ok) return;
    catalogData = await res.json();
    syncFacetSelects();
    renderCatalog();
  } catch {}
}

function applySyncedState(state, patch = null) {
  if (!state || typeof state !== "object") return;
  const has = (pathArr) => {
    if (!patch) return true;
    let cur = patch;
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
        if (q.trim()) {
          setCatalogFilterOpen(true, false);
        }
      }
      if (has(["search", "hiddenCategories"]) && Array.isArray(state.search?.hiddenCategories)) {
        const valid = new Set(["edital", "gabarito", "objetiva", "discursiva"]);
        hiddenCategories = new Set(state.search.hiddenCategories.filter((c) => valid.has(c)));
        syncCategoryToggleButtons();
      }
      if (has(["search", "stateFilter"]) && typeof state.search?.stateFilter === "string") {
        stateFilter = state.search.stateFilter;
        if (els.filterState) els.filterState.value = stateFilter;
      }
      if (has(["search", "yearFilter"]) && typeof state.search?.yearFilter === "string") {
        yearFilter = state.search.yearFilter;
        if (els.filterYear) els.filterYear.value = yearFilter;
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
      if (has(["view", "layoutMode"]) && (state.view.layoutMode === "stream" || state.view.layoutMode === "grid")) {
        primaryVp.setLayoutMode(state.view.layoutMode);
        if (secondaryVp) secondaryVp.setLayoutMode(state.view.layoutMode);
      }
      if (has(["view", "tool"]) && typeof state.view.tool === "string") {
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

    if (has(["activePane"]) && (state.activePane === "primary" || state.activePane === "secondary")) {
      setActivePane(state.activePane, false);
    }

    if (has(["pages"]) && isObj(state.pages)) {
      for (const vp of [primaryVp, secondaryVp]) {
        if (!vp || !vp.docUrl || vp.numPages === 0) continue;
        const pNum = state.pages[vp.docUrl];
        if (typeof pNum === "number" && pNum >= 1 && pNum <= vp.numPages && pNum !== vp.currentPage) {
          vp.scrollToPage(pNum, true);
        }
      }
    }
  } finally {
    isApplyingRemote = false;
  }
}

function connectSyncEvents() {
  if (typeof EventSource === "undefined") return;
  const es = new EventSource("/api/events");
  let connectedOnce = false;
  es.addEventListener("connected", async () => {
    if (connectedOnce) {
      await refreshCatalog();
      try {
        const res = await fetch("/api/state");
        if (res.ok) {
          const st = await res.json();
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
  es.addEventListener("catalog", async (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.action === "deleted" && data.url) {
        clearPaneIfMatches(data.url);
      }
    } catch {}
    await refreshCatalog();
  });
  es.addEventListener("state", (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.clientId === CLIENT_ID) return;
      serverState = data.state;
      applySyncedState(data.state, data.patch || null);
    } catch {}
  });
  es.addEventListener("drawings", (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.clientId === CLIENT_ID) return;
      for (const vp of [primaryVp, secondaryVp]) {
        if (vp && vp.docUrl === data.docKey) {
          isApplyingRemote = true;
          try {
            vp.replaceStrokes(data.strokes);
          } finally {
            isApplyingRemote = false;
          }
        }
      }
    } catch {}
  });
  es.addEventListener("answers", (ev) => {
    try {
      const data = JSON.parse(ev.data);
      if (data.clientId !== CLIENT_ID) {
        answerSheet.handleRemoteUpdate(data.docKey, data.sheet);
      }
      biDashboard.scheduleRefresh();
    } catch {}
  });
}

function pushDrawPrefs() {
  pushState({ draw: {
    penColor: primaryVp.penColor,
    penWidth: primaryVp.penWidth,
    highlighterColor: primaryVp.highlighterColor,
    highlighterWidth: primaryVp.highlighterWidth,
    penStyle: primaryVp.penStyle,
    penOnlyMode: primaryVp.penOnlyMode,
  }}, 40);
}

async function initCatalog() {
  const [catRes, stateRes] = await Promise.all([
    fetch("/api/catalog"),
    fetch("/api/state").catch(() => null),
  ]);
  catalogData = await catRes.json();
  serverState = stateRes && stateRes.ok ? await stateRes.json() : null;

  if (serverState && serverState.updatedAt > 0) {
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

  if (!activeFiles.primary && catalogData.files.length > 0) {
    openPdfInPane("primary", catalogData.files[0]);
  } else {
    updateHeaderDocInfo();
    answerSheet.syncActiveDoc();
  }

  connectSyncEvents();
}

// Toolbar & Event Bindings
els.panePrimary.addEventListener("pointerdown", () => setActivePane("primary"));
els.paneSecondary.addEventListener("pointerdown", () => setActivePane("secondary"));

function setOptionsOpen(open, sync = true) {
  els.toolbar?.classList.toggle("options-open", open);
  els.btnToggleOptions?.classList.toggle("active", open);
  els.btnToggleOptions?.setAttribute("aria-expanded", String(open));
  if (sync) {
    pushState({ view: { optionsOpen: Boolean(open) } });
  }
}

els.btnToggleOptions?.addEventListener("click", () => {
  const isOpen = els.toolbar?.classList.contains("options-open");
  setOptionsOpen(!isOpen);
});

els.btnToggleSidebar.addEventListener("click", () => {
  setSidebarOpen(els.sidebar.classList.contains("collapsed"));
});
els.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
els.btnEmptyUpload?.addEventListener("click", () => els.localFileInput.click());

function setCatalogFilterOpen(open, focusInput = true) {
  if (!els.sidebarFilters || !els.btnToggleFilter) return;
  const isOpen = Boolean(open);
  els.sidebarFilters.classList.toggle("hidden", !isOpen);
  els.btnToggleFilter.classList.toggle("active", isOpen);
  els.btnToggleFilter.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    if (focusInput) {
      els.catalogSearch.focus();
      els.catalogSearch.select();
    }
  } else if (searchFilter) {
    searchFilter = "";
    els.catalogSearch.value = "";
    renderCatalog();
    pushState({ search: { catalogQuery: "" } }, 0);
  }
}

els.filterState?.addEventListener("change", () => {
  stateFilter = els.filterState.value;
  renderCatalog();
  pushState({ search: { stateFilter } }, 0);
});

els.filterYear?.addEventListener("change", () => {
  yearFilter = els.filterYear.value;
  renderCatalog();
  pushState({ search: { yearFilter } }, 0);
});

els.sidebarCatFilters?.addEventListener("click", (e) => {
  const btn = e.target.closest(".cat-toggle-btn");
  if (!btn) return;
  const cat = btn.dataset.cat;
  if (!cat) return;
  if (hiddenCategories.has(cat)) hiddenCategories.delete(cat);
  else hiddenCategories.add(cat);
  syncCategoryToggleButtons();
  renderCatalog();
  pushState({ search: { hiddenCategories: [...hiddenCategories] } }, 0);
});

els.btnToggleFilter?.addEventListener("click", () => {
  const currentlyOpen = !els.sidebarFilters.classList.contains("hidden");
  setCatalogFilterOpen(!currentlyOpen, true);
});

els.catalogSearch.addEventListener("input", (e) => {
  searchFilter = e.target.value;
  renderCatalog();
  pushState({ search: { catalogQuery: searchFilter } }, 180);
});

els.catalogSearch.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    setCatalogFilterOpen(false, false);
    els.catalogList.focus({ preventScroll: true });
  }
});

function toggleSplitPane() {
  if (els.paneSecondary.classList.contains("hidden")) {
    ensureSecondaryPane();
    pushState({ splitOpen: true });
  } else {
    closeSecondaryPane();
  }
}

els.btnCloseSecondary.addEventListener("click", closeSecondaryPane);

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

els.btnToolSelect.addEventListener("click", () => getActiveVp().setTool("select"));
els.btnToolPan.addEventListener("click", () => getActiveVp().setTool("pan"));
els.btnToolPen.addEventListener("click", () => getActiveVp().setTool("pen"));
els.btnToolHighlighter.addEventListener("click", () => getActiveVp().setTool("highlighter"));
els.btnToolEraser.addEventListener("click", () => getActiveVp().setTool("eraser"));

els.drawSwatches.addEventListener("click", (e) => {
  const sw = e.target.closest(".swatch");
  if (!sw) return;
  const vp = getActiveVp();
  if (vp.interactionTool === "eraser") vp.setTool("pen");
  vp.setDrawColor(sw.dataset.color);
  pushDrawPrefs();
  vp.focus();
});

els.inputDrawColor.addEventListener("input", (e) => {
  const vp = getActiveVp();
  if (vp.interactionTool === "eraser") vp.setTool("pen");
  vp.setDrawColor(e.target.value);
  pushDrawPrefs();
});

els.inputDrawWidth.addEventListener("input", (e) => {
  const vp = getActiveVp();
  vp.setDrawWidth(parseFloat(e.target.value));
  pushDrawPrefs();
});
els.inputDrawWidth.addEventListener("change", () => {
  els.inputDrawWidth.blur();
  getActiveVp().focus();
});

els.btnPenStyle?.addEventListener("click", () => {
  const vp = getActiveVp();
  const next = vp.penStyle === "fountain" ? "ballpoint" : "fountain";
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
els.btnDrawClear.addEventListener("click", () => {
  const vp = getActiveVp();
  vp.clearCurrentPage();
  vp.focus();
});

function normalizeShaderMode(mode) {
  return mode === 2 ? 2 : 0;
}

function syncShaderToggleUi(mode) {
  if (!els.btnShaderToggle) return;
  const isSepia = normalizeShaderMode(mode) === 2;
  els.btnShaderToggle.classList.toggle("is-sepia", isSepia);
  els.btnShaderToggle.setAttribute("aria-pressed", String(isSepia));
  els.btnShaderToggle.setAttribute("aria-label", isSepia ? "Cor da página: Sépia" : "Cor da página: Original");
  els.btnShaderToggle.title = isSepia
    ? "Cor da página: Sépia (clique para Original)"
    : "Cor da página: Original (clique para Sépia)";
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
const dockControllers = { draw: null, scroll: null };

function normalizeDockPos(raw) {
  if (!raw || typeof raw !== "object") return null;
  const xRatio = Number(raw.xRatio);
  const yRatio = Number(raw.yRatio);
  if (!Number.isFinite(xRatio) || !Number.isFinite(yRatio)) return null;
  return {
    xRatio: Math.max(0, Math.min(1, xRatio)),
    yRatio: Math.max(0, Math.min(1, yRatio)),
  };
}

function getViewportAvailableArea() {
  const grid = els.viewportGrid;
  if (!grid) return { w: 0, h: 0, rightInset: 0 };
  const rect = grid.getBoundingClientRect();
  const answerOpen = els.answerPanel && !els.answerPanel.classList.contains("hidden");
  const rightInset = answerOpen ? Math.max(0, els.answerPanel.getBoundingClientRect().width + 1) : 0;
  return { w: rect.width, h: rect.height, rightInset };
}

function createDraggableDock(dockEl, stateKey, defaultRightOffset = null) {
  if (!dockEl || !els.viewportGrid) return null;
  const handle = dockEl.querySelector(".dock-drag-handle");
  let savedPos = null;
  let drag = null;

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

  const applyPos = () => {
    if (defaultRightOffset !== null) {
      const { rightInset } = getViewportAvailableArea();
      const gap = window.innerWidth <= 900 ? 6 : defaultRightOffset;
      els.viewportGrid.style.setProperty("--scroll-dock-right", `${Math.round(rightInset + gap)}px`);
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

  const stopDrag = (commit) => {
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
    handle.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const gridRect = els.viewportGrid.getBoundingClientRect();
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

    handle.addEventListener("pointermove", (e) => {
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

    handle.addEventListener("pointerup", (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      stopDrag(true);
    });

    handle.addEventListener("pointercancel", (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      stopDrag(true);
    });

    handle.addEventListener("lostpointercapture", () => stopDrag(true));

    handle.addEventListener("dblclick", (e) => {
      e.preventDefault();
      savedPos = null;
      applyPos();
      pushState({ view: { [stateKey]: null } });
    });
  }

  return {
    setPos(raw) {
      savedPos = normalizeDockPos(raw);
      applyPos();
    },
    layout: applyPos,
  };
}

function layoutFloatingDocks() {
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

let activeScrollBtn = null;
let activeScrollBtnDownAt = 0;

function stopDockScroll(btn, triggerTapStep = false, dir = 0) {
  if (!btn || activeScrollBtn !== btn) return;
  const elapsed = performance.now() - activeScrollBtnDownAt;
  activeScrollBtn = null;
  btn.classList.remove("is-pressed");
  const vp = getActiveVp();
  vp.setScrollInput(0, 0, false);
  if (triggerTapStep && elapsed < 190 && dir !== 0) {
    vp.smoothScrollByScreen(0, dir * 0.21);
  }
}

function bindScrollDockButton(btn, dir) {
  if (!btn) return;
  btn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    activeScrollBtn = btn;
    activeScrollBtnDownAt = performance.now();
    btn.classList.add("is-pressed");
    getActiveVp().setScrollInput(0, dir, false);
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
function getNativeFullscreenEl() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function syncFullscreenUi() {
  const nativeActive = Boolean(getNativeFullscreenEl());
  const fallbackActive = document.body.classList.contains("app-fullscreen");
  const isFs = nativeActive || fallbackActive;
  els.btnFullscreen.classList.toggle("active", isFs);
  els.btnFullscreen.title = isFs ? "Sair da Tela Cheia (F)" : "Tela Cheia (F)";
  els.btnFullscreen.querySelector(".icon-fs-enter")?.classList.toggle("hidden", isFs);
  els.btnFullscreen.querySelector(".icon-fs-exit")?.classList.toggle("hidden", !isFs);
  els.btnExitFullscreen.classList.toggle("hidden", !fallbackActive);
}

async function toggleFullscreen() {
  const nativeEl = getNativeFullscreenEl();
  if (nativeEl) {
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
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

  const root = document.documentElement;
  try {
    if (root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: "hide" }).catch(() => root.requestFullscreen());
    } else if (root.webkitRequestFullscreen) {
      root.webkitRequestFullscreen();
    } else {
      document.body.classList.add("app-fullscreen");
    }
  } catch {
    document.body.classList.add("app-fullscreen");
  }
  syncFullscreenUi();
}

els.btnFullscreen.addEventListener("click", toggleFullscreen);
els.btnExitFullscreen.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", syncFullscreenUi);
document.addEventListener("webkitfullscreenchange", syncFullscreenUi);

// In-PDF Search
function clearSearchDebounce() {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
}

function resetSearchState() {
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

function syncSearchHasQueryClass() {
  els.searchBar.classList.toggle("has-query", Boolean(els.pdfSearchInput.value.trim()));
}

function updateSearchCompactMode() {
  if (!els.toolbar || !els.workspace) return;
  const w = els.toolbar.clientWidth;
  const nextCompact = isMobileLayout() || (searchCompact ? w < 990 : w < 940);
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

function openSearch() {
  if (isMobileLayout()) {
    setOptionsOpen(false);
  }
  updateSearchCompactMode();
  els.searchBar.classList.remove("hidden");
  els.pdfSearchInput.focus();
  els.pdfSearchInput.select();
}

function closeSearch() {
  els.pdfSearchInput.value = "";
  syncSearchHasQueryClass();
  resetSearchState();
  if (searchCompact) {
    els.searchBar.classList.add("hidden");
  }
  getActiveVp().focus();
}

async function runPdfSearch() {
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
    const matches = await vp.searchDocument(q, (done, total, count) => {
      if (runId !== searchRunId) return;
      els.pdfSearchStatus.textContent = `${done}/${total} pág (${count})`;
    });
    if (runId !== searchRunId) return;
    searchMatches = matches;
    searchIdx = 0;
    if (searchMatches.length > 0) {
      const pageCount = new Set(searchMatches.map((m) => m.pageNum)).size;
      els.pdfSearchStatus.textContent = `1/${searchMatches.length}`;
      els.pdfSearchStatus.title = `${searchMatches.length} ocorrência(s) em ${pageCount} página(s)`;
      vp.focusSearchMatch(searchMatches[0], searchMatches);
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

function stepSearch(delta) {
  if (els.pdfSearchInput.dataset.lastQuery !== els.pdfSearchInput.value) {
    runPdfSearch();
    return;
  }
  if (searchMatches.length === 0) return;
  searchIdx = (searchIdx + delta + searchMatches.length) % searchMatches.length;
  els.pdfSearchStatus.textContent = `${searchIdx + 1}/${searchMatches.length}`;
  getActiveVp().focusSearchMatch(searchMatches[searchIdx], searchMatches);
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
els.pdfSearchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (searchMatches.length > 0 && els.pdfSearchInput.dataset.lastQuery === els.pdfSearchInput.value) {
      stepSearch(e.shiftKey ? -1 : 1);
    } else {
      runPdfSearch();
    }
  } else if (e.key === "Escape") {
    closeSearch();
  }
});

// Upload PDF(s) to persistent synced library
async function uploadPdfFiles(fileList) {
  const pdfs = [...fileList].filter((f) => f && f.name.toLowerCase().endsWith(".pdf"));
  if (pdfs.length === 0) return;

  let firstUploaded = null;
  for (const file of pdfs) {
    els.catalogStats.textContent = `Enviando ${file.name}...`;
    try {
      const form = new FormData();
      form.append("file", file, file.name);
      const res = await fetch("/api/pdfs", { method: "POST", body: form });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || `Falha ao enviar ${file.name}.`);
        continue;
      }
      const data = await res.json();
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

els.localFileInput.addEventListener("change", (e) => {
  if (e.target.files?.length) uploadPdfFiles(e.target.files);
  e.target.value = "";
});

window.addEventListener("dragover", (e) => {
  if (e.dataTransfer?.types?.includes("Files")) {
    e.preventDefault();
    els.dropOverlay.classList.remove("hidden");
  }
});
window.addEventListener("dragleave", (e) => {
  if (e.relatedTarget === null) {
    els.dropOverlay.classList.add("hidden");
  }
});
window.addEventListener("drop", (e) => {
  e.preventDefault();
  els.dropOverlay.classList.add("hidden");
  if (e.dataTransfer?.files?.length) uploadPdfFiles(e.dataTransfer.files);
});

// Global Keyboard Shortcuts + Vim-style HJKL smooth scrolling
const heldScrollKeys = new Set();

function isTextInputFocused() {
  const el = document.activeElement;
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
  if (el.tagName === "INPUT") {
    const type = (el.getAttribute("type") || "text").toLowerCase();
    return !["range", "button", "checkbox", "radio", "file", "submit", "reset"].includes(type);
  }
  return false;
}

function resolveScrollKey(e) {
  switch (e.code) {
    case "KeyH": return "h";
    case "KeyJ": return "j";
    case "KeyK": return "k";
    case "KeyL": return "l";
    case "ArrowLeft": return "arrowleft";
    case "ArrowDown": return "arrowdown";
    case "ArrowUp": return "arrowup";
    case "ArrowRight": return "arrowright";
    default: {
      const k = e.key?.toLowerCase();
      if (
        k === "h" || k === "j" || k === "k" || k === "l" ||
        k === "arrowleft" || k === "arrowdown" || k === "arrowup" || k === "arrowright"
      ) {
        return k;
      }
      return null;
    }
  }
}

function syncScrollKeys(shiftKey = false) {
  const right = heldScrollKeys.has("l") || heldScrollKeys.has("arrowright");
  const left = heldScrollKeys.has("h") || heldScrollKeys.has("arrowleft");
  const down = heldScrollKeys.has("j") || heldScrollKeys.has("arrowdown");
  const up = heldScrollKeys.has("k") || heldScrollKeys.has("arrowup");
  const dirX = (right ? 1 : 0) - (left ? 1 : 0);
  const dirY = (down ? 1 : 0) - (up ? 1 : 0);
  getActiveVp().setScrollInput(dirX, dirY, shiftKey);
}

function clearScrollKeys() {
  if (heldScrollKeys.size === 0) return;
  heldScrollKeys.clear();
  primaryVp.setScrollInput(0, 0, false);
  if (secondaryVp) secondaryVp.setScrollInput(0, 0, false);
}

window.addEventListener("blur", clearScrollKeys);

for (const evt of ["gesturestart", "gesturechange", "gestureend"]) {
  document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener("touchmove", (e) => {
  if (e.touches.length > 1) e.preventDefault();
}, { passive: false });
window.addEventListener("wheel", (e) => {
  if (e.ctrlKey || e.metaKey) e.preventDefault();
}, { passive: false });

window.addEventListener("keyup", (e) => {
  const sk = resolveScrollKey(e);
  if (sk && heldScrollKeys.delete(sk)) {
    syncScrollKeys(e.shiftKey);
  }
}, true);

function resolveZoomAction(e) {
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

function applyZoomAction(action) {
  const vp = getActiveVp();
  if (action === "in") vp.zoomBy(1.25);
  else if (action === "out") vp.zoomBy(0.8);
  else vp.fitWidth(true);
}

window.addEventListener("keydown", (e) => {
  const lower = e.key.toLowerCase();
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
      if (idx >= 0 && visibleCatalogFiles[idx]) {
        e.preventDefault();
        openPdfInPane(activePane, visibleCatalogFiles[idx], { keepCatalogFocus: false });
        return;
      }
    }
    if (document.activeElement === els.catalogList && e.key === "Escape") {
      e.preventDefault();
      getActiveVp().focus();
      return;
    }
  }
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
      if (answerSheet.isExplanationOpen()) {
        answerSheet.closeExplanationModal();
      } else if (biDashboard.isOpen()) {
        biDashboard.setOpen(false);
      } else if (document.body.classList.contains("app-fullscreen")) {
        document.body.classList.remove("app-fullscreen");
        syncFullscreenUi();
      } else if (els.searchBar.classList.contains("hidden") || (!searchCompact && !els.pdfSearchInput.value.trim())) {
        if (vp.interactionTool !== "select") vp.setTool("select");
      }
      break;
    case "i":
      biDashboard.toggle();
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
}, true);

initCatalog();
