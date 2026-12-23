import { GpuPdfViewport } from "/gpu-pdf-viewport.js?v=11";

const $ = (id) => document.getElementById(id);

const els = {
  sidebar: $("sidebar"),
  catalogStats: $("catalog-stats"),
  catalogSearch: $("catalog-search"),
  categoryPills: $("category-pills"),
  catalogList: $("catalog-list"),
  localFileInput: $("local-file-input"),

  btnToggleSidebar: $("btn-toggle-sidebar"),
  activeDocTitle: $("active-doc-title"),
  activeDocSub: $("active-doc-sub"),
  btnOpenGabarito: $("btn-open-gabarito"),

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
  inputDrawStab: $("input-draw-stab"),
  labelDrawStab: $("label-draw-stab"),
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

let catalogData = null;
let selectedCategory = "all";
let searchFilter = "";
let activePane = "primary"; // "primary" | "secondary"
let activeFiles = { primary: null, secondary: null };
let activeGroups = { primary: null, secondary: null };
let searchMatches = [];
let searchIdx = 0;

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
      }
      if (paneName === activePane) {
        syncToolbarFromState(state);
      }
    },
    onTelemetry: (stats) => {
      if (paneName === activePane) {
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

function setActivePane(pane) {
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
    if (ds.stabilizer !== undefined) {
      els.inputDrawStab.value = String(ds.stabilizer);
      els.labelDrawStab.textContent = `${Math.round(ds.stabilizer * 100)}%`;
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

function closeSecondaryPane() {
  els.paneSecondary.classList.add("hidden");
  els.btnSplitToggle.classList.remove("active");
  if (activePane === "secondary") setActivePane("primary");
}

function openPdfInPane(pane, file, group = null) {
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
  setActivePane(pane);
  renderCatalog();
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

    const header = document.createElement("button");
    header.className = "group-header";
    header.innerHTML = `
      <div>
        <div class="group-title">${String(group.order).padStart(2, "0")}. ${group.title}</div>
        <div class="group-meta">${group.banca} • ${group.year} • ${matchedFiles.length} PDF(s)</div>
      </div>
      <span class="muted">${isExpanded ? "▾" : "▸"}</span>
    `;

    const filesWrap = document.createElement("div");
    filesWrap.className = `group-files${isExpanded ? "" : " hidden"}`;

    header.addEventListener("click", () => {
      const hidden = filesWrap.classList.toggle("hidden");
      header.querySelector("span").textContent = hidden ? "▸" : "▾";
    });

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

async function initCatalog() {
  const res = await fetch("/api/catalog");
  catalogData = await res.json();
  els.catalogStats.textContent = `${catalogData.groups.length} concursos • ${catalogData.totalFiles} PDFs (${formatBytes(catalogData.totalBytes)})`;
  renderCatalog();

  // Auto-open first exam (prefer a crisp exam PDF)
  const firstGroup = catalogData.groups[0];
  if (firstGroup) {
    const preferred =
      firstGroup.files.find((f) => f.category === "prova" && f.sizeBytes < 5_000_000) ||
      firstGroup.files.find((f) => f.category === "prova") ||
      firstGroup.files[0];
    if (preferred) openPdfInPane("primary", preferred, firstGroup);
  }
}

// Toolbar & Event Bindings
els.panePrimary.addEventListener("mousedown", () => setActivePane("primary"));
els.paneSecondary.addEventListener("mousedown", () => setActivePane("secondary"));

els.btnToggleSidebar.addEventListener("click", () => {
  els.sidebar.classList.toggle("collapsed");
});

els.catalogSearch.addEventListener("input", (e) => {
  searchFilter = e.target.value;
  renderCatalog();
});

els.categoryPills.addEventListener("click", (e) => {
  const btn = e.target.closest(".pill");
  if (!btn) return;
  selectedCategory = btn.dataset.cat;
  for (const p of els.categoryPills.querySelectorAll(".pill")) {
    p.classList.toggle("active", p === btn);
  }
  renderCatalog();
});

els.btnOpenGabarito.addEventListener("click", () => {
  const gab = findCompanionGabarito(activeGroups.primary, activeFiles.primary);
  if (gab) openPdfInPane("secondary", gab, activeGroups.primary);
});

els.btnSplitToggle.addEventListener("click", () => {
  if (els.paneSecondary.classList.contains("hidden")) {
    ensureSecondaryPane();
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
  vp.focus();
});

els.inputDrawColor.addEventListener("input", (e) => {
  const vp = getActiveVp();
  if (vp.interactionTool === "eraser") vp.setTool("pen");
  vp.setDrawColor(e.target.value);
});

els.inputDrawWidth.addEventListener("input", (e) => {
  const vp = getActiveVp();
  vp.setDrawWidth(parseFloat(e.target.value));
});
els.inputDrawWidth.addEventListener("change", () => {
  els.inputDrawWidth.blur();
  getActiveVp().focus();
});

els.inputDrawStab.addEventListener("input", (e) => {
  const val = parseFloat(e.target.value);
  primaryVp.setDrawStabilizer(val);
  if (secondaryVp) secondaryVp.setDrawStabilizer(val);
});
els.inputDrawStab.addEventListener("change", () => {
  els.inputDrawStab.blur();
  getActiveVp().focus();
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
});
els.inputSharpen.addEventListener("change", () => {
  els.inputSharpen.blur();
});

els.btnHudToggle.addEventListener("click", () => {
  const hidden = els.gpuHud.classList.toggle("hidden");
  els.btnHudToggle.classList.toggle("active", !hidden);
});

// In-PDF Search
function openSearch() {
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

window.addEventListener("keyup", (e) => {
  const sk = resolveScrollKey(e);
  if (sk && heldScrollKeys.delete(sk)) {
    syncScrollKeys(e.shiftKey);
  }
}, true);

window.addEventListener("keydown", (e) => {
  const lower = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && lower === "f") {
    e.preventDefault();
    clearScrollKeys();
    openSearch();
    return;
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
      if (els.searchBar.classList.contains("hidden") && vp.interactionTool !== "select") {
        vp.setTool("select");
      }
      break;
    case "b":
      els.sidebar.classList.toggle("collapsed");
      break;
    case "s":
      els.btnSplitToggle.click();
      break;
    case "0":
      vp.fitWidth(true);
      break;
    case "=":
    case "+":
      vp.zoomBy(1.2);
      break;
    case "-":
      vp.zoomBy(0.84);
      break;
    case "pagedown":
      e.preventDefault();
      vp.scrollToPage(vp.currentPage + 1, true);
      break;
    case "pageup":
      e.preventDefault();
      vp.scrollToPage(vp.currentPage - 1, true);
      break;
  }
}, true);

initCatalog();
