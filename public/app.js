import { GpuPdfViewport } from "/gpu-pdf-viewport.js?v=32";
import { renderStudyMarkdown } from "/study-renderer.js?v=1";

const $ = (id) => document.getElementById(id);

const els = {
  sidebar: $("sidebar"),
  sidebarBackdrop: $("sidebar-backdrop"),
  btnCloseSidebar: $("btn-close-sidebar"),
  catalogStats: $("catalog-stats"),
  catalogSearch: $("catalog-search"),
  categoryPills: $("category-pills"),
  catalogList: $("catalog-list"),
  localFileInput: $("local-file-input"),

  toolbar: document.querySelector(".toolbar"),
  btnToggleSidebar: $("btn-toggle-sidebar"),
  btnToggleOptions: $("btn-toggle-options"),
  activeDocTitle: $("active-doc-title"),
  activeDocSub: $("active-doc-sub"),
  btnOpenGabarito: $("btn-open-gabarito"),
  btnOpenStudy: $("btn-open-study"),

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
  btnLayoutStream: $("btn-layout-stream"),
  btnLayoutGrid: $("btn-layout-grid"),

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
  studyPanel: $("study-panel"),
  studyTitle: $("study-title"),
  studyProgressLabel: $("study-progress-label"),
  studyProgressFill: $("study-progress-fill"),
  studyToc: $("study-toc"),
  studyContent: $("study-content"),
  btnStudyCopy: $("btn-study-copy"),
  btnStudyExpand: $("btn-study-expand"),
  btnStudyClose: $("btn-study-close"),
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

let catalogData = null;
let selectedCategory = "all";
let searchFilter = "";
let activePane = "primary"; // "primary" | "secondary"
let activeFiles = { primary: null, secondary: null };
let activeGroups = { primary: null, secondary: null };
let searchMatches = [];
let searchIdx = 0;
let activeStudyGroup = null;
let activeStudyMarkdown = "";
let activeStudyChecks = new Set();
let activeStudyTotalChecks = 0;
const studyCache = new Map();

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
      // One-time migration: push existing localStorage drawings to the server
      pushDrawings(docUrl, localStrokes);
    }
  } catch {}
}

function findCatalogDoc(docRef) {
  if (!catalogData || !docRef) return null;
  const group = catalogData.groups.find((g) => g.id === docRef.groupId) || null;
  if (!group) return null;
  const file =
    group.files.find((f) => f.url === docRef.url || f.name === docRef.fileName) || null;
  if (!file) return null;
  return { group, file };
}

function loadStudyChecks(groupId) {
  const fromServer = serverState?.study?.checks?.[groupId];
  if (Array.isArray(fromServer)) {
    return new Set(fromServer.filter((n) => typeof n === "number"));
  }
  try {
    const raw = localStorage.getItem(`pdf-viewer-study-checks:${groupId}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((n) => typeof n === "number")) : new Set();
  } catch {
    return new Set();
  }
}

function saveStudyChecks(groupId, set) {
  const arr = [...set];
  try {
    localStorage.setItem(`pdf-viewer-study-checks:${groupId}`, JSON.stringify(arr));
  } catch {}
  pushState({ study: { checks: { [groupId]: arr } } });
}

function updateStudyProgress() {
  const total = activeStudyTotalChecks;
  const done = [...activeStudyChecks].filter((n) => n < total).length;
  els.studyProgressLabel.textContent = total > 0 ? `${done}/${total} revisados` : "";
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  els.studyProgressFill.style.width = `${pct}%`;
}

function closeStudyPanel(sync = true) {
  els.studyPanel.classList.add("hidden");
  els.studyPanel.classList.remove("expanded");
  els.btnStudyExpand.textContent = "Expandir";
  els.btnOpenStudy.classList.remove("active");
  if (sync) {
    pushState({ study: { open: false, expanded: false } });
  }
}

async function openStudyMaterial(group, { sync = true, expanded = false } = {}) {
  if (!group || !group.hasStudyMaterial) return;
  activeStudyGroup = group;
  els.studyPanel.classList.remove("hidden");
  els.studyPanel.classList.toggle("expanded", Boolean(expanded));
  els.btnStudyExpand.textContent = expanded ? "Lado a Lado" : "Expandir";
  els.btnOpenStudy.classList.add("active");
  if (sync) {
    pushState({ study: { open: true, groupId: group.id, expanded: Boolean(expanded) } });
  }
  els.studyTitle.textContent = `${String(group.order).padStart(2, "0")}. ${group.title} (${group.banca} ${group.year})`;
  els.studyToc.innerHTML = "";
  els.studyContent.innerHTML = '<p class="muted">Carregando material de estudo...</p>';
  els.studyProgressLabel.textContent = "";
  els.studyProgressFill.style.width = "0%";

  let md = studyCache.get(group.id);
  if (md === undefined) {
    try {
      const res = await fetch(`/api/study/${encodeURIComponent(group.id)}`);
      if (!res.ok) throw new Error("not found");
      const data = await res.json();
      md = data.markdown || "";
      studyCache.set(group.id, md);
    } catch {
      els.studyContent.innerHTML = '<p class="muted">Não foi possível carregar o material de estudo deste concurso.</p>';
      return;
    }
  }

  activeStudyMarkdown = md;
  activeStudyChecks = loadStudyChecks(group.id);
  const { html, toc, totalChecks } = renderStudyMarkdown(md, activeStudyChecks);
  activeStudyTotalChecks = totalChecks;
  els.studyContent.innerHTML = html;
  els.studyContent.scrollTop = 0;

  const tocFrag = document.createDocumentFragment();
  for (const item of toc) {
    const btn = document.createElement("button");
    btn.className = "study-toc-pill";
    btn.textContent = item.title;
    btn.addEventListener("click", () => {
      const target = document.getElementById(item.id);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    tocFrag.appendChild(btn);
  }
  els.studyToc.appendChild(tocFrag);
  updateStudyProgress();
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
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
  if (state.layoutMode !== undefined) {
    els.btnLayoutStream.classList.toggle("active", state.layoutMode === "stream");
    els.btnLayoutGrid.classList.toggle("active", state.layoutMode === "grid");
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

function findCompanionGabarito(group, file) {
  if (!group || !file) return null;
  if (file.category === "gabarito") return null;
  const gabFiles = group.files.filter((f) => f.category === "gabarito");
  if (gabFiles.length === 0) return null;

  const lower = file.name.toLowerCase();
  if (lower.includes("manha")) {
    return gabFiles.find((f) => f.name.toLowerCase().includes("manha")) || gabFiles[0];
  }
  if (lower.includes("tarde")) {
    return gabFiles.find((f) => f.name.toLowerCase().includes("tarde")) || gabFiles[0];
  }
  if (lower.includes("basico")) {
    return gabFiles.find((f) => f.name.toLowerCase().includes("basico")) || gabFiles[0];
  }
  if (lower.includes("discursiva")) {
    return gabFiles.find((f) => f.name.toLowerCase().includes("padrao") || f.name.toLowerCase().includes("espelho")) || gabFiles[0];
  }
  const cargoMatch = lower.match(/cargo\d+/);
  if (cargoMatch) {
    return gabFiles.find((f) => f.name.toLowerCase().includes(cargoMatch[0])) || gabFiles[0];
  }
  return gabFiles[0];
}

function updateHeaderDocInfo() {
  const file = activeFiles[activePane];
  const group = activeGroups[activePane];
  if (!file) {
    els.activeDocTitle.textContent = "Selecione um PDF no acervo";
    els.activeDocSub.textContent = "";
    els.btnOpenGabarito.classList.add("hidden");
    return;
  }

  els.activeDocTitle.textContent = file.title;
  els.activeDocSub.textContent = group
    ? `${group.title} • ${group.banca} ${group.year} • ${formatBytes(file.sizeBytes)}`
    : formatBytes(file.sizeBytes);

  if (activePane === "primary") {
    els.badgePrimary.textContent = file.title;
  }

  const companion = findCompanionGabarito(activeGroups.primary, activeFiles.primary);
  els.btnOpenGabarito.classList.toggle("hidden", !companion);

  const studyGroup = activeGroups[activePane] ?? activeGroups.primary;
  const hasStudy = Boolean(studyGroup?.hasStudyMaterial);
  els.btnOpenStudy.classList.toggle("hidden", !hasStudy);
  els.btnOpenStudy.classList.toggle(
    "active",
    !els.studyPanel.classList.contains("hidden") && activeStudyGroup?.id === studyGroup?.id
  );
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

function openPdfInPane(pane, file, group = null, { sync = true } = {}) {
  if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
    document.activeElement.blur();
  }
  if (pane === "secondary") ensureSecondaryPane();
  activeFiles[pane] = file;
  activeGroups[pane] = group;

  const vp = pane === "secondary" ? secondaryVp : primaryVp;
  vp.loadPdf(file.url, file.title);
  if (pane === "secondary") {
    els.secondaryTitle.textContent = group ? `${group.title} — ${file.title}` : file.title;
  }
  setActivePane(pane, sync);
  renderCatalog();
  if (sync && group && !file.url.startsWith("local://")) {
    const docRef = { groupId: group.id, fileName: file.name, url: file.url };
    if (pane === "secondary") {
      pushState({ secondaryDoc: docRef, splitOpen: true });
    } else {
      pushState({ primaryDoc: docRef });
    }
  }
}

function renderCatalog() {
  if (!catalogData) return;
  const q = searchFilter.trim().toLowerCase();
  const frag = document.createDocumentFragment();

  for (const group of catalogData.groups) {
    const groupText = `${group.title} ${group.banca} ${group.year}`.toLowerCase();
    const matchedFiles = group.files.filter((f) => {
      const catOk = selectedCategory === "all" || f.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return groupText.includes(q) || f.title.toLowerCase().includes(q) || f.name.toLowerCase().includes(q);
    });

    if (matchedFiles.length === 0) continue;

    const card = document.createElement("div");
    card.className = "group-card";

    const isExpanded =
      q.length > 0 ||
      selectedCategory !== "all" ||
      activeGroups.primary?.id === group.id ||
      activeGroups.secondary?.id === group.id ||
      group.order <= 3;

    const header = document.createElement("div");
    header.className = "group-header";
    header.setAttribute("role", "button");
    header.tabIndex = 0;
    header.innerHTML = `
      <div class="group-header-main">
        <div class="group-title">${String(group.order).padStart(2, "0")}. ${group.title}</div>
        <div class="group-meta">${group.banca} • ${group.year} • ${matchedFiles.length} PDF(s)</div>
      </div>
      <div class="group-header-actions">
        ${group.hasStudyMaterial ? `<button type="button" class="btn-group-study" title="Abrir material de estudo">Guia</button>` : ""}
        <span class="group-chevron muted">${isExpanded ? "▾" : "▸"}</span>
      </div>
    `;

    const filesWrap = document.createElement("div");
    filesWrap.className = `group-files${isExpanded ? "" : " hidden"}`;

    const toggleGroup = () => {
      const hidden = filesWrap.classList.toggle("hidden");
      header.querySelector(".group-chevron").textContent = hidden ? "▸" : "▾";
    };

    header.addEventListener("click", (e) => {
      if (e.target.closest(".btn-group-study")) return;
      toggleGroup();
    });
    header.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.closest(".btn-group-study")) return;
        e.preventDefault();
        toggleGroup();
      }
    });

    const studyBtn = header.querySelector(".btn-group-study");
    if (studyBtn) {
      studyBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openStudyMaterial(group);
      });
    }

    for (const file of matchedFiles) {
      const row = document.createElement("div");
      const isActive =
        activeFiles.primary?.url === file.url || activeFiles.secondary?.url === file.url;
      row.className = `file-row${isActive ? " active" : ""}`;
      row.innerHTML = `
        <div class="file-main">
          <div class="file-name" title="${file.name}">${file.title}</div>
          <div class="file-sub">
            <span class="cat-tag cat-${file.category}">${file.category}</span>
            <span>${formatBytes(file.sizeBytes)}</span>
          </div>
        </div>
        <button class="btn-split-file" title="Abrir no painel dividido">Lado</button>
      `;

      row.addEventListener("click", (e) => {
        if (e.target.closest(".btn-split-file")) return;
        openPdfInPane(activePane, file, group);
      });

      row.querySelector(".btn-split-file").addEventListener("click", (e) => {
        e.stopPropagation();
        openPdfInPane("secondary", file, group);
      });

      filesWrap.appendChild(row);
    }

    card.appendChild(header);
    card.appendChild(filesWrap);
    frag.appendChild(card);
  }

  els.catalogList.innerHTML = "";
  els.catalogList.appendChild(frag);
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
      const cat = typeof state.search?.category === "string" ? state.search.category : "all";
      if (has(["search", "catalogQuery"]) && els.catalogSearch.value !== q) {
        els.catalogSearch.value = q;
        searchFilter = q;
      }
      if (has(["search", "category"])) {
        selectedCategory = cat;
        for (const p of els.categoryPills.querySelectorAll(".pill")) {
          p.classList.toggle("active", p.dataset.cat === cat);
        }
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

    if (has(["primaryDoc"]) && state.primaryDoc) {
      const resolved = findCatalogDoc(state.primaryDoc);
      if (resolved && activeFiles.primary?.url !== resolved.file.url) {
        openPdfInPane("primary", resolved.file, resolved.group, { sync: false });
      }
    }

    if (has(["splitOpen"]) || has(["secondaryDoc"])) {
      if (state.splitOpen) {
        ensureSecondaryPane();
        if (state.secondaryDoc) {
          const resolved = findCatalogDoc(state.secondaryDoc);
          if (resolved && activeFiles.secondary?.url !== resolved.file.url) {
            openPdfInPane("secondary", resolved.file, resolved.group, { sync: false });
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

    if (has(["study"]) && state.study) {
      if (state.study.open && state.study.groupId) {
        const group = catalogData?.groups.find((g) => g.id === state.study.groupId);
        if (group?.hasStudyMaterial) {
          if (activeStudyGroup?.id !== group.id || els.studyPanel.classList.contains("hidden")) {
            openStudyMaterial(group, { sync: false, expanded: Boolean(state.study.expanded) });
          } else {
            els.studyPanel.classList.toggle("expanded", Boolean(state.study.expanded));
            els.btnStudyExpand.textContent = state.study.expanded ? "Lado a Lado" : "Expandir";
          }
        }
      } else if (has(["study", "open"]) && !state.study.open) {
        closeStudyPanel(false);
      }

      if (has(["study", "checks"]) && activeStudyGroup) {
        const checksArr = state.study.checks?.[activeStudyGroup.id];
        if (Array.isArray(checksArr)) {
          activeStudyChecks = new Set(checksArr.filter((n) => typeof n === "number"));
          for (const input of els.studyContent.querySelectorAll('input[type="checkbox"][data-check-idx]')) {
            const idx = Number(input.dataset.checkIdx);
            const checked = activeStudyChecks.has(idx);
            input.checked = checked;
            input.closest(".md-check-item")?.classList.toggle("checked", checked);
          }
          updateStudyProgress();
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
      // Catch up after server restart or tablet sleep/Wi-Fi reconnect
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

  const studyCount = catalogData.groups.filter((g) => g.hasStudyMaterial).length;
  els.catalogStats.textContent = `${catalogData.groups.length} concursos • ${catalogData.totalFiles} PDFs (${formatBytes(catalogData.totalBytes)})${studyCount > 0 ? ` • ${studyCount} guias` : ""}`;

  if (serverState && serverState.updatedAt > 0) {
    applySyncedState(serverState, null);
  } else {
    // First boot: initialize server with current local defaults/preferences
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

  if (!activeFiles.primary) {
    const firstGroup = catalogData.groups[0];
    if (firstGroup) {
      const preferred =
        firstGroup.files.find((f) => f.category === "prova" && f.sizeBytes < 5_000_000) ||
        firstGroup.files.find((f) => f.category === "prova") ||
        firstGroup.files[0];
      if (preferred) openPdfInPane("primary", preferred, firstGroup);
    }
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

els.catalogSearch.addEventListener("input", (e) => {
  searchFilter = e.target.value;
  renderCatalog();
  pushState({ search: { catalogQuery: searchFilter } }, 180);
});

els.categoryPills.addEventListener("click", (e) => {
  const btn = e.target.closest(".pill");
  if (!btn) return;
  selectedCategory = btn.dataset.cat;
  for (const p of els.categoryPills.querySelectorAll(".pill")) {
    p.classList.toggle("active", p === btn);
  }
  renderCatalog();
  pushState({ search: { category: selectedCategory } });
});

els.btnOpenGabarito.addEventListener("click", () => {
  const gab = findCompanionGabarito(activeGroups.primary, activeFiles.primary);
  if (gab) openPdfInPane("secondary", gab, activeGroups.primary);
});

els.btnOpenStudy.addEventListener("click", () => {
  const group = activeGroups[activePane] ?? activeGroups.primary;
  if (!group?.hasStudyMaterial) return;
  if (!els.studyPanel.classList.contains("hidden") && activeStudyGroup?.id === group.id) {
    closeStudyPanel();
  } else {
    openStudyMaterial(group);
  }
});

els.btnStudyClose.addEventListener("click", closeStudyPanel);

els.btnStudyExpand.addEventListener("click", () => {
  const expanded = els.studyPanel.classList.toggle("expanded");
  els.btnStudyExpand.textContent = expanded ? "Lado a Lado" : "Expandir";
  pushState({ study: { expanded } });
});

els.btnStudyCopy.addEventListener("click", async () => {
  if (!activeStudyMarkdown) return;
  try {
    await navigator.clipboard.writeText(activeStudyMarkdown);
    els.btnStudyCopy.textContent = "Copiado!";
    setTimeout(() => {
      els.btnStudyCopy.textContent = "Copiar";
    }, 1500);
  } catch {}
});

els.studyContent.addEventListener("change", (e) => {
  const input = e.target.closest('input[type="checkbox"][data-check-idx]');
  if (!input || !activeStudyGroup) return;
  const idx = Number(input.dataset.checkIdx);
  if (input.checked) activeStudyChecks.add(idx);
  else activeStudyChecks.delete(idx);
  input.closest(".md-check-item")?.classList.toggle("checked", input.checked);
  saveStudyChecks(activeStudyGroup.id, activeStudyChecks);
  updateStudyProgress();
});

els.btnSplitToggle.addEventListener("click", () => {
  if (els.paneSecondary.classList.contains("hidden")) {
    ensureSecondaryPane();
    pushState({ splitOpen: true });
    const gab = findCompanionGabarito(activeGroups.primary, activeFiles.primary);
    if (gab && !activeFiles.secondary) {
      openPdfInPane("secondary", gab, activeGroups.primary);
    }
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

els.btnLayoutStream.addEventListener("click", () => getActiveVp().setLayoutMode("stream"));
els.btnLayoutGrid.addEventListener("click", () => getActiveVp().setLayoutMode("grid"));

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

// Fullscreen (Native Fullscreen API + mobile fallback reading mode)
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

// Local PDF File Picker + Drag & Drop
async function loadLocalFile(file) {
  if (!file || !file.name.toLowerCase().endsWith(".pdf")) return;
  const buf = new Uint8Array(await file.arrayBuffer());
  const localMeta = {
    name: file.name,
    title: file.name.replace(/\.pdf$/i, ""),
    category: "outros",
    sizeBytes: file.size,
    url: `local://${file.name}`,
  };
  activeFiles[activePane] = localMeta;
  activeGroups[activePane] = null;
  getActiveVp().loadPdf(buf, file.name);
  updateHeaderDocInfo();
}

els.localFileInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (file) loadLocalFile(file);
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
  const file = e.dataTransfer?.files?.[0];
  if (file) loadLocalFile(file);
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

// Block native browser pinch/gesture/ctrl-wheel zoom so PDF zoom limits (min 65%) apply everywhere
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
      if (!els.studyPanel.classList.contains("hidden")) {
        closeStudyPanel();
      } else if (document.body.classList.contains("app-fullscreen")) {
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
