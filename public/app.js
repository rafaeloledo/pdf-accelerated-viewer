import { GpuPdfViewport } from "/gpu-pdf-viewport.js?v=32";

const $ = (id) => document.getElementById(id);

const els = {
  sidebar: $("sidebar"),
  sidebarBackdrop: $("sidebar-backdrop"),
  btnCloseSidebar: $("btn-close-sidebar"),
  catalogStats: $("catalog-stats"),
  catalogSearch: $("catalog-search"),
  catalogList: $("catalog-list"),
  localFileInput: $("local-file-input"),
  btnEmptyUpload: $("btn-empty-upload"),
  emptyPrimary: $("empty-primary"),

  toolbar: document.querySelector(".toolbar"),
  btnToggleSidebar: $("btn-toggle-sidebar"),
  btnToggleOptions: $("btn-toggle-options"),
  activeDocTitle: $("active-doc-title"),
  activeDocSub: $("active-doc-sub"),

  btnPrevPage: $("btn-prev-page"),
  inputPage: $("input-page"),
  labelNumPages: $("label-num-pages"),
  btnNextPage: $("btn-next-page"),

  btnZoomOut: $("btn-zoom-out"),
  labelZoom: $("label-zoom"),
  btnZoomIn: $("btn-zoom-in"),
  btnFitWidth: $("btn-fit-width"),

  btnToolSelect: $("btn-tool-select"),
  btnToolPan: $("btn-tool-pan"),
  btnToolPen: $("btn-tool-pen"),
  btnToolHighlighter: $("btn-tool-highlighter"),
  btnToolEraser: $("btn-tool-eraser"),

  drawDock: $("draw-dock"),
  drawSwatches: $("draw-swatches"),
  inputDrawColor: $("input-draw-color"),
  inputDrawWidth: $("input-draw-width"),
  labelDrawWidth: $("label-draw-width"),
  btnPenStyle: $("btn-pen-style"),
  btnPenOnly: $("btn-pen-only"),
  btnDrawUndo: $("btn-draw-undo"),
  btnDrawRedo: $("btn-draw-redo"),
  btnDrawClear: $("btn-draw-clear"),

  selectShader: $("select-shader"),
  inputSharpen: $("input-sharpen"),

  btnSearchToggle: $("btn-search-toggle"),
  searchBar: $("search-bar"),
  pdfSearchInput: $("pdf-search-input"),
  pdfSearchStatus: $("pdf-search-status"),
  btnSearchPrev: $("btn-search-prev"),
  btnSearchNext: $("btn-search-next"),
  btnSearchClose: $("btn-search-close"),

  btnSplitToggle: $("btn-split-toggle"),
  btnHudToggle: $("btn-hud-toggle"),
  btnFullscreen: $("btn-fullscreen"),
  btnExitFullscreen: $("btn-exit-fullscreen"),

  panePrimary: $("pane-primary"),
  paneSecondary: $("pane-secondary"),
  badgePrimary: $("badge-primary"),
  secondaryTitle: $("secondary-title"),
  btnCloseSecondary: $("btn-close-secondary"),
  stagePrimary: $("stage-primary"),
  stageSecondary: $("stage-secondary"),
  loadingPrimary: $("loading-primary"),
  loadingSecondary: $("loading-secondary"),

  gpuHud: $("gpu-hud"),
  hudFps: $("hud-fps"),
  hudFrameMs: $("hud-frame-ms"),
  hudVram: $("hud-vram"),
  hudRenders: $("hud-renders"),
  hudGpuName: $("hud-gpu-name"),
  dropOverlay: $("drop-overlay"),
};

let catalogData = { root: "", totalFiles: 0, totalBytes: 0, files: [] };
let searchFilter = "";
let activePane = "primary"; // "primary" | "secondary"
let activeFiles = { primary: null, secondary: null };
let searchMatches = [];
let searchIdx = 0;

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

function setSidebarOpen(open, sync = true) {
  els.sidebar.classList.toggle("collapsed", !open);
  els.sidebarBackdrop.classList.toggle("hidden", !open || !isDrawerLayout());
  if (sync) {
    pushState({ sidebarOpen: Boolean(open) });
  }
}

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
    onTelemetry: (stats) => {
      if (paneName === activePane && !els.gpuHud.classList.contains("hidden")) {
        els.hudFps.textContent = `${stats.fps} FPS`;
        els.hudFrameMs.textContent = `${stats.frameMs.toFixed(2)} ms`;
        els.hudVram.textContent = `${stats.vramMb.toFixed(1)} MB VRAM (${stats.texCount} tex)`;
        els.hudRenders.textContent =
          stats.strokeCount > 0
            ? `Vetores: ${stats.strokeCount} | Fila: ${stats.activeRenders}`
            : `Fila: ${stats.activeRenders}`;
        els.hudGpuName.textContent = `${stats.gpuRenderer} • DPR ${stats.dpr.toFixed(2)}x`;
      }
    },
  });
  return vp;
}

const primaryVp = createViewport("primary", els.stagePrimary, els.loadingPrimary);
let secondaryVp = null;

function getActiveVp() {
  return activePane === "secondary" && secondaryVp ? secondaryVp : primaryVp;
}

function setActivePane(pane, sync = true) {
  if (pane === "secondary" && !secondaryVp) return;
  if (pane !== activePane) {
    primaryVp.setScrollInput(0, 0, false);
    if (secondaryVp) secondaryVp.setScrollInput(0, 0, false);
  }
  activePane = pane;
  els.panePrimary.classList.toggle("active-pane", pane === "primary");
  els.paneSecondary.classList.toggle("active-pane", pane === "secondary");
  const vp = getActiveVp();
  vp.focus();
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
    els.drawDock.classList.toggle("hidden", !isDraw);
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
      els.btnPenStyle.textContent = isFountain ? "Tint." : "Esf.";
      els.btnPenStyle.classList.toggle("active", isFountain);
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
    els.selectShader.value = String(state.shaderMode);
  }
}

function updateHeaderDocInfo() {
  const file = activeFiles[activePane];
  els.emptyPrimary?.classList.toggle("hidden", Boolean(activeFiles.primary));
  if (!file) {
    els.activeDocTitle.textContent = "Adicione ou selecione um PDF";
    els.activeDocSub.textContent = "";
    els.badgePrimary.textContent = "Principal";
    return;
  }

  els.activeDocTitle.textContent = file.title;
  els.activeDocSub.textContent = file.folder
    ? `${file.folder} • ${formatBytes(file.sizeBytes)}`
    : formatBytes(file.sizeBytes);

  if (activePane === "primary") {
    els.badgePrimary.textContent = file.title;
  }
}

function ensureSecondaryPane() {
  els.paneSecondary.classList.remove("hidden");
  els.btnSplitToggle.classList.add("active");
  if (!secondaryVp) {
    secondaryVp = createViewport("secondary", els.stageSecondary, els.loadingSecondary);
    secondaryVp.setShaderMode(primaryVp.shaderMode);
    secondaryVp.setSharpen(primaryVp.sharpen);
  }
}

function closeSecondaryPane(sync = true) {
  els.paneSecondary.classList.add("hidden");
  els.btnSplitToggle.classList.remove("active");
  if (activePane === "secondary") setActivePane("primary", sync);
  if (sync) {
    pushState({ splitOpen: false });
  }
}

function openPdfInPane(pane, file, { sync = true } = {}) {
  if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
    document.activeElement.blur();
  }
  if (pane === "secondary") ensureSecondaryPane();
  activeFiles[pane] = file;

  const vp = pane === "secondary" ? secondaryVp : primaryVp;
  vp.loadPdf(file.url, file.title);
  if (pane === "secondary") {
    els.secondaryTitle.textContent = file.folder ? `${file.folder} — ${file.title}` : file.title;
  }
  setActivePane(pane, sync);
  renderCatalog();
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

function renderCatalog() {
  const files = catalogData?.files || [];
  els.catalogStats.textContent =
    files.length === 0
      ? "Biblioteca vazia"
      : `${files.length} PDF${files.length === 1 ? "" : "s"} • ${formatBytes(catalogData.totalBytes || 0)}`;

  const q = searchFilter.trim().toLowerCase();
  const matched = files.filter((f) => {
    if (!q) return true;
    return (
      f.title.toLowerCase().includes(q) ||
      f.name.toLowerCase().includes(q) ||
      (f.folder && f.folder.toLowerCase().includes(q))
    );
  });

  els.catalogList.innerHTML = "";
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
    } else {
      empty.innerHTML = `<p class="muted">Nenhum PDF encontrado para "${escapeHtml(searchFilter)}".</p>`;
    }
    els.catalogList.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const file of matched) {
    const row = document.createElement("div");
    const isActive =
      activeFiles.primary?.url === file.url || activeFiles.secondary?.url === file.url;
    row.className = `file-row${isActive ? " active" : ""}`;
    row.innerHTML = `
      <div class="file-main">
        <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.title)}</div>
        <div class="file-sub">
          ${file.folder ? `<span class="folder-tag">${escapeHtml(file.folder)}</span>` : ""}
          <span>${formatBytes(file.sizeBytes)}</span>
        </div>
      </div>
      <div class="file-actions">
        <button class="btn-split-file" title="Abrir no painel dividido">Lado</button>
        <button class="btn-delete-file" title="Remover PDF da biblioteca" aria-label="Remover">&#10005;</button>
      </div>
    `;

    row.addEventListener("click", (e) => {
      if (e.target.closest(".btn-split-file") || e.target.closest(".btn-delete-file")) return;
      openPdfInPane(activePane, file);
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

async function refreshCatalog() {
  try {
    const res = await fetch("/api/catalog");
    if (!res.ok) return;
    catalogData = await res.json();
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

    if (has(["search"])) {
      const q = typeof state.search?.catalogQuery === "string" ? state.search.catalogQuery : "";
      if (has(["search", "catalogQuery"]) && els.catalogSearch.value !== q) {
        els.catalogSearch.value = q;
        searchFilter = q;
      }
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
      if (has(["view", "hudOpen"]) && typeof state.view.hudOpen === "boolean") {
        els.gpuHud.classList.toggle("hidden", !state.view.hudOpen);
        els.btnHudToggle.classList.toggle("active", state.view.hudOpen);
      }
      if (has(["view", "shaderMode"]) && typeof state.view.shaderMode === "number") {
        primaryVp.setShaderMode(state.view.shaderMode);
        if (secondaryVp) secondaryVp.setShaderMode(state.view.shaderMode);
        els.selectShader.value = String(state.view.shaderMode);
      }
      if (has(["view", "sharpen"]) && typeof state.view.sharpen === "number") {
        primaryVp.setSharpen(state.view.sharpen);
        if (secondaryVp) secondaryVp.setSharpen(state.view.sharpen);
        els.inputSharpen.value = String(state.view.sharpen);
      }
      if (has(["view", "layoutMode"]) && (state.view.layoutMode === "stream" || state.view.layoutMode === "grid")) {
        primaryVp.setLayoutMode(state.view.layoutMode);
        if (secondaryVp) secondaryVp.setLayoutMode(state.view.layoutMode);
      }
      if (has(["view", "tool"]) && typeof state.view.tool === "string") {
        getActiveVp().setTool(state.view.tool);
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

  renderCatalog();

  if (!activeFiles.primary && catalogData.files.length > 0) {
    openPdfInPane("primary", catalogData.files[0]);
  } else {
    updateHeaderDocInfo();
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
els.btnCloseSidebar.addEventListener("click", () => setSidebarOpen(false));
els.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
els.btnEmptyUpload?.addEventListener("click", () => els.localFileInput.click());

els.catalogSearch.addEventListener("input", (e) => {
  searchFilter = e.target.value;
  renderCatalog();
  pushState({ search: { catalogQuery: searchFilter } }, 180);
});

els.btnSplitToggle.addEventListener("click", () => {
  if (els.paneSecondary.classList.contains("hidden")) {
    ensureSecondaryPane();
    pushState({ splitOpen: true });
  } else {
    closeSecondaryPane();
  }
});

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
els.btnFitWidth.addEventListener("click", () => getActiveVp().fitWidth(true));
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

els.selectShader.addEventListener("change", () => {
  const mode = parseInt(els.selectShader.value, 10);
  primaryVp.setShaderMode(mode);
  if (secondaryVp) secondaryVp.setShaderMode(mode);
  els.selectShader.blur();
});

els.inputSharpen.addEventListener("input", () => {
  const val = parseFloat(els.inputSharpen.value);
  primaryVp.setSharpen(val);
  if (secondaryVp) secondaryVp.setSharpen(val);
  pushState({ view: { sharpen: val } }, 120);
});
els.inputSharpen.addEventListener("change", () => {
  els.inputSharpen.blur();
});

els.btnHudToggle.addEventListener("click", () => {
  const hidden = els.gpuHud.classList.toggle("hidden");
  els.btnHudToggle.classList.toggle("active", !hidden);
  pushState({ view: { hudOpen: !hidden } });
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
function openSearch() {
  if (isMobileLayout()) {
    setOptionsOpen(false);
  }
  els.searchBar.classList.remove("hidden");
  els.pdfSearchInput.focus();
  els.pdfSearchInput.select();
}

function closeSearch() {
  els.searchBar.classList.add("hidden");
  searchMatches = [];
  searchIdx = 0;
  els.pdfSearchStatus.textContent = "0/0";
  primaryVp.setSearchHighlights("", new Map());
  if (secondaryVp) secondaryVp.setSearchHighlights("", new Map());
  getActiveVp().focus();
}

async function runPdfSearch() {
  const q = els.pdfSearchInput.value.trim();
  const vp = getActiveVp();
  if (!q) {
    closeSearch();
    return;
  }
  els.pdfSearchStatus.textContent = "Buscando...";
  searchMatches = await vp.searchDocument(q, (done, total, count) => {
    els.pdfSearchStatus.textContent = `${done}/${total} pág (${count})`;
  });
  searchIdx = 0;
  if (searchMatches.length > 0) {
    els.pdfSearchStatus.textContent = `1/${searchMatches.length}`;
    vp.focusSearchMatch(searchMatches[0], searchMatches);
  } else {
    els.pdfSearchStatus.textContent = "0/0";
  }
}

function stepSearch(delta) {
  if (searchMatches.length === 0) return;
  searchIdx = (searchIdx + delta + searchMatches.length) % searchMatches.length;
  els.pdfSearchStatus.textContent = `${searchIdx + 1}/${searchMatches.length}`;
  getActiveVp().focusSearchMatch(searchMatches[searchIdx], searchMatches);
}

els.btnSearchToggle.addEventListener("click", openSearch);
els.btnSearchClose.addEventListener("click", closeSearch);
els.btnSearchNext.addEventListener("click", () => stepSearch(1));
els.btnSearchPrev.addEventListener("click", () => stepSearch(-1));
els.pdfSearchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (searchMatches.length > 0 && els.pdfSearchInput.dataset.lastQuery === els.pdfSearchInput.value) {
      stepSearch(e.shiftKey ? -1 : 1);
    } else {
      els.pdfSearchInput.dataset.lastQuery = els.pdfSearchInput.value;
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
      if (document.body.classList.contains("app-fullscreen")) {
        document.body.classList.remove("app-fullscreen");
        syncFullscreenUi();
      } else if (els.searchBar.classList.contains("hidden") && vp.interactionTool !== "select") {
        vp.setTool("select");
      }
      break;
    case "f":
      toggleFullscreen();
      break;
    case "b":
      setSidebarOpen(els.sidebar.classList.contains("collapsed"));
      break;
    case "s":
      els.btnSplitToggle.click();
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
