import * as pdfjsLib from "/vendor/pdfjs/build/pdf.min.mjs";
import {
  STROKE_VS,
  STROKE_FS,
  COMPOSITE_VS,
  COMPOSITE_FS,
  hexToRgbNorm,
  buildStrokeSegments,
  computeStrokeBounds,
  hitTestStroke,
  loadPersistedStrokes,
  savePersistedStrokes,
} from "/gpu-vector-strokes.js?v=16";

const PEN_PREFS_KEY = "provas-gpu-pen-prefs-v1";
const PALM_GRACE_MS = 650;

function loadPenPrefs() {
  try {
    const raw = localStorage.getItem(PEN_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      if (typeof parsed.penColor === "string" && parsed.penColor.toLowerCase() === "#111827") {
        parsed.penColor = "#000000";
      }
      return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

function savePenPrefs(prefs) {
  try {
    localStorage.setItem(PEN_PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/build/pdf.worker.min.mjs";

const PAGE_GAP = 28;
const GRID_GAP = 24;
const MIN_ZOOM = 0.65;
const MAX_ZOOM = 8.0;
const PREVIEW_SCALE = 0.45;
const MAX_CONCURRENT_RENDERS = 2;
const VRAM_BUDGET_BYTES = 280 * 1024 * 1024; // 280 MB per viewport
const MAX_PAGE_TEX_DIM = 3072;

const SHADOW_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
uniform vec4 uCamera; // camX, camY, 2*zoom/vpW, 2*zoom/vpH
uniform vec4 uRect;   // x, y, w, h in world coords
out vec2 vUv;
void main() {
  vec2 world = uRect.xy + aPos * uRect.zw;
  vec2 ndc = (world - uCamera.xy) * uCamera.zw;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = aPos;
}`;

const SHADOW_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec2 uSize;      // expanded quad size in screen px
uniform float uPad;      // shadow pad in screen px
uniform float uDarkBg;   // 1.0 for dark canvas, 0.0 for light
out vec4 outColor;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

void main() {
  vec2 px = (vUv - 0.5) * uSize;
  vec2 halfInner = max(uSize * 0.5 - vec2(uPad), vec2(1.0));
  float dist = sdBox(px, halfInner);
  float alpha = exp(-max(dist, 0.0) * (3.2 / max(uPad, 1.0)));
  alpha *= step(0.001, dist);
  float strength = mix(0.22, 0.55, uDarkBg);
  outColor = vec4(0.0, 0.0, 0.0, alpha * strength);
}`;

const PAGE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
uniform vec4 uCamera;
uniform vec4 uRect;
uniform vec4 uUvRect; // u0, v0, du, dv
out vec2 vUv;
out vec2 vLocal;
void main() {
  vec2 world = uRect.xy + aPos * uRect.zw;
  vec2 ndc = (world - uCamera.xy) * uCamera.zw;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
  vUv = uUvRect.xy + aPos * uUvRect.zw;
  vLocal = aPos;
}`;

const PAGE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;

uniform sampler2D uTex;
uniform int uHasTex;
uniform int uMode;       // 0=original, 1=night, 2=sepia, 3=high-contrast
uniform float uSharpen;  // 0..1
uniform float uAlpha;
uniform float uTime;
uniform vec2 uTexelSize;
uniform float uHighlight; // 0..1 border accent (grid hover / active page)
uniform vec3 uAccent;

out vec4 outColor;

vec3 applyGrading(vec3 c) {
  if (uMode == 1) {
    // Smart dark mode: invert luminance while keeping color chroma intact
    float luma = dot(c, vec3(0.299, 0.587, 0.114));
    float invLuma = 1.0 - luma;
    float target = mix(0.068, 0.92, pow(invLuma, 0.95));
    vec3 chroma = c - vec3(luma);
    vec3 paperTint = mix(vec3(0.0, 0.008, 0.022), vec3(0.0), invLuma);
    return clamp(vec3(target) + chroma * 0.85 + paperTint, 0.0, 1.0);
  }
  if (uMode == 2) {
    // Warm sepia paper comfort
    vec3 paper = vec3(0.968, 0.926, 0.835);
    vec3 ink = vec3(0.145, 0.115, 0.085);
    float luma = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 chroma = (c - vec3(luma)) * 0.72;
    return clamp(mix(ink, paper, luma) + chroma, 0.0, 1.0);
  }
  if (uMode == 3) {
    // High contrast crisp text boost
    vec3 x = clamp((c - 0.5) * 1.48 + 0.5, 0.0, 1.0);
    return pow(x, vec3(1.08));
  }
  return c;
}

void main() {
  vec3 color;
  if (uHasTex == 0) {
    // Procedural skeleton shimmer on GPU while PDF page rasterizes
    vec3 base = (uMode == 1) ? vec3(0.10, 0.115, 0.145) :
                (uMode == 2) ? vec3(0.94, 0.90, 0.82) : vec3(0.95, 0.96, 0.98);
    float diag = sin((vLocal.x * 4.5 + vLocal.y * 2.5 - uTime * 2.6) * 3.14159);
    float wave = smoothstep(0.3, 1.0, diag) * 0.045;
    color = base + vec3(wave);
  } else {
    vec4 tex = texture(uTex, vUv);
    color = tex.rgb;
    if (uSharpen > 0.01) {
      vec3 n = texture(uTex, vUv + vec2(0.0, -uTexelSize.y)).rgb;
      vec3 s = texture(uTex, vUv + vec2(0.0,  uTexelSize.y)).rgb;
      vec3 e = texture(uTex, vUv + vec2( uTexelSize.x, 0.0)).rgb;
      vec3 w = texture(uTex, vUv + vec2(-uTexelSize.x, 0.0)).rgb;
      vec3 blur = (n + s + e + w) * 0.25;
      color = clamp(color + (color - blur) * (uSharpen * 0.95), 0.0, 1.0);
    }
    color = applyGrading(color);
  }

  if (uHighlight > 0.01) {
    vec2 edge = min(vLocal, 1.0 - vLocal);
    float border = 1.0 - smoothstep(0.0, 0.014, min(edge.x, edge.y));
    color = mix(color, uAccent, border * uHighlight * 0.85);
  }

  outColor = vec4(color, uAlpha);
}`;

const SOLID_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
uniform vec4 uCamera;
uniform vec4 uRect;
void main() {
  vec2 world = uRect.xy + aPos * uRect.zw;
  vec2 ndc = (world - uCamera.xy) * uCamera.zw;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
}`;

const SOLID_FS = `#version 300 es
precision highp float;
uniform vec4 uColor;
out vec4 outColor;
void main() {
  outColor = uColor;
}`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${log}`);
  }
  return shader;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`Program link error: ${gl.getProgramInfoLog(prog)}`);
  }
  return prog;
}

export class GpuPdfViewport {
  /**
   * @param {HTMLElement} rootEl
   * @param {{ onStateChange?: (state: any) => void, onTelemetry?: (stats: any) => void }} callbacks
   */
  constructor(rootEl, callbacks = {}) {
    this.rootEl = rootEl;
    this.callbacks = callbacks;

    this.canvas = document.createElement("canvas");
    this.canvas.className = "gpu-canvas";

    this.scrollHost = document.createElement("div");
    this.scrollHost.className = "gpu-scroll-host";
    this.scrollHost.tabIndex = 0;

    this.scrollSpacer = document.createElement("div");
    this.scrollSpacer.className = "gpu-scroll-spacer";

    this.scrollSticky = document.createElement("div");
    this.scrollSticky.className = "gpu-scroll-sticky";

    this.textOverlay = document.createElement("div");
    this.textOverlay.className = "text-overlay";

    this.scrollSticky.appendChild(this.textOverlay);
    this.scrollSpacer.appendChild(this.scrollSticky);
    this.scrollHost.appendChild(this.scrollSpacer);

    this.rootEl.appendChild(this.canvas);
    this.rootEl.appendChild(this.scrollHost);

    // Floating stylus hover ring cursor (visible when hovering a pen over the screen)
    this.penHoverEl = document.createElement("div");
    this.penHoverEl.className = "pen-hover-cursor hidden";
    this.rootEl.appendChild(this.penHoverEl);

    // VS Code-style overview ruler / minimap for search matches
    this.searchMapEl = document.createElement("div");
    this.searchMapEl.className = "search-overview-map hidden";
    this.searchMapEl.setAttribute("aria-label", "Mapa de ocorrências da busca");
    this.searchMapCanvas = document.createElement("canvas");
    this.searchMapCanvas.className = "search-map-canvas";
    this.searchMapTooltip = document.createElement("div");
    this.searchMapTooltip.className = "search-map-tooltip hidden";
    this.searchMapEl.appendChild(this.searchMapCanvas);
    this.searchMapEl.appendChild(this.searchMapTooltip);
    this.rootEl.appendChild(this.searchMapEl);
    this._searchMapDirty = true;
    this._searchMapLastKey = "";
    this._searchMapDragging = false;
    this._searchMapPointerId = null;
    this._searchMapDragMoved = false;
    this._searchMapDownY = 0;
    this._allSearchMatches = [];

    this._scrollDomain = {
      minX: -300,
      maxX: 300,
      minY: 0,
      maxY: 800,
      rangeX: 1,
      rangeY: 1,
    };
    this._lastSyncedScrollLeft = 0;
    this._lastSyncedScrollTop = 0;
    this._spacerW = 0;
    this._spacerH = 0;
    this._lastSyncCamX = NaN;
    this._lastSyncCamY = NaN;
    this._lastSyncZoom = NaN;
    this._lastSyncMaxY = NaN;

    this._lastTextSyncKey = "";
    this._renderScanDirty = true;

    this.gl = this.canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });

    if (!this.gl) {
      throw new Error("WebGL2 não suportado neste navegador.");
    }

    this._initGL();
    this._resetDocState();

    // Camera & physics state
    this.camX = 0;
    this.camY = 0;
    this.zoom = 1.0;
    this.targetCamX = null;
    this.targetCamY = null;
    this.targetZoom = null;
    this.velX = 0;
    this.velY = 0;
    this.keyDirX = 0;
    this.keyDirY = 0;
    this.keyBoost = false;
    this._lastTickTime = performance.now();

    // Display options
    this.layoutMode = "stream"; // "stream" | "grid"
    this.shaderMode = 0;        // 0=original, 1=night, 2=sepia, 3=contrast
    this.sharpen = 0.25;
    this.interactionTool = "select"; // "select" | "pan" | "pen" | "highlighter" | "eraser"

    // Vector drawing state (per-tool defaults, restored from localStorage)
    const prefs = loadPenPrefs();
    this.penColor = typeof prefs.penColor === "string" ? prefs.penColor : "#000000";
    this.penWidth = typeof prefs.penWidth === "number" ? prefs.penWidth : 2.0;
    this.highlighterColor = typeof prefs.highlighterColor === "string" ? prefs.highlighterColor : "#fde047";
    this.highlighterWidth = typeof prefs.highlighterWidth === "number" ? prefs.highlighterWidth : 14.0;
    this.penStyle = prefs.penStyle === "ballpoint" ? "ballpoint" : "fountain";
    this.penOnlyMode = prefs.penOnlyMode !== undefined ? Boolean(prefs.penOnlyMode) : true;
    this.eraserRadius = 12.0;
    this.activeStroke = null;
    this.activePointerId = null;
    this._activePointerType = null;
    this._lastPenTime = 0;
    this._stylusDetected = false;
    this._tempEraser = false;
    this._predictedPoints = [];
    this._touchScrollState = null;
    this.isErasing = false;
    this._erasedBatch = [];
    this._lastDrawSample = null;
    this._smoothCursor = null;

    // Telemetry
    this.fpsFrames = 0;
    this.fpsLastTime = performance.now();
    this.currentFps = 0;
    this.lastFrameMs = 0;
    this.vramBytes = 0;
    this.hoveredPage = 0;
    this.spacePressed = false;
    this.isDragging = false;
    this.dragMoved = false;
    this.dragLastX = 0;
    this.dragLastY = 0;
    this.dragDownPage = 0;
    this._pinchState = null;
    this._streamMaxW = 0;

    // Search highlights: Map<pageNum, Array<{x,y,w,h,active}>> in 1x world page-local coords
    this.searchHighlights = new Map();
    this.activeSearchQuery = "";

    this._bindEvents();
    this._resize();
    this.resizeObserver = new ResizeObserver(() => this._resize());
    this.resizeObserver.observe(this.rootEl);

    this._rafId = requestAnimationFrame((t) => this._tick(t));
  }

  _initGL() {
    const gl = this.gl;
    this.maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.anisoExt =
      gl.getExtension("EXT_texture_filter_anisotropic") ||
      gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
    this.maxAniso = this.anisoExt
      ? Math.min(8, gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
      : 1;

    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    this.gpuRenderer = debugInfo
      ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);

    this.shadowProg = createProgram(gl, SHADOW_VS, SHADOW_FS);
    this.pageProg = createProgram(gl, PAGE_VS, PAGE_FS);
    this.solidProg = createProgram(gl, SOLID_VS, SOLID_FS);
    this.strokeProg = createProgram(gl, STROKE_VS, STROKE_FS);
    this.compositeProg = createProgram(gl, COMPOSITE_VS, COMPOSITE_FS);

    this.strokeLoc = {
      uCamera: gl.getUniformLocation(this.strokeProg, "uCamera"),
      uPageOffset: gl.getUniformLocation(this.strokeProg, "uPageOffset"),
      uAaWorld: gl.getUniformLocation(this.strokeProg, "uAaWorld"),
      uColor: gl.getUniformLocation(this.strokeProg, "uColor"),
      uAlpha: gl.getUniformLocation(this.strokeProg, "uAlpha"),
    };

    this.compositeLoc = {
      uTex: gl.getUniformLocation(this.compositeProg, "uTex"),
      uOpacity: gl.getUniformLocation(this.compositeProg, "uOpacity"),
      uMultiply: gl.getUniformLocation(this.compositeProg, "uMultiply"),
    };

    this.shadowLoc = {
      uCamera: gl.getUniformLocation(this.shadowProg, "uCamera"),
      uRect: gl.getUniformLocation(this.shadowProg, "uRect"),
      uSize: gl.getUniformLocation(this.shadowProg, "uSize"),
      uPad: gl.getUniformLocation(this.shadowProg, "uPad"),
      uDarkBg: gl.getUniformLocation(this.shadowProg, "uDarkBg"),
    };

    this.pageLoc = {
      uCamera: gl.getUniformLocation(this.pageProg, "uCamera"),
      uRect: gl.getUniformLocation(this.pageProg, "uRect"),
      uUvRect: gl.getUniformLocation(this.pageProg, "uUvRect"),
      uTex: gl.getUniformLocation(this.pageProg, "uTex"),
      uHasTex: gl.getUniformLocation(this.pageProg, "uHasTex"),
      uMode: gl.getUniformLocation(this.pageProg, "uMode"),
      uSharpen: gl.getUniformLocation(this.pageProg, "uSharpen"),
      uAlpha: gl.getUniformLocation(this.pageProg, "uAlpha"),
      uTime: gl.getUniformLocation(this.pageProg, "uTime"),
      uTexelSize: gl.getUniformLocation(this.pageProg, "uTexelSize"),
      uHighlight: gl.getUniformLocation(this.pageProg, "uHighlight"),
      uAccent: gl.getUniformLocation(this.pageProg, "uAccent"),
    };

    this.solidLoc = {
      uCamera: gl.getUniformLocation(this.solidProg, "uCamera"),
      uRect: gl.getUniformLocation(this.solidProg, "uRect"),
      uColor: gl.getUniformLocation(this.solidProg, "uColor"),
    };

    // Unit quad VAO [0,0]..[1,1]
    this.quadVao = gl.createVertexArray();
    gl.bindVertexArray(this.quadVao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
      gl.STATIC_DRAW
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.quadVbo = vbo;

    // Instanced vector stroke VAO + reusable dynamic VBO
    this.strokeVao = gl.createVertexArray();
    gl.bindVertexArray(this.strokeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 0);
    gl.enableVertexAttribArray(1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribDivisor(1, 1);
    gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);

    this.liveStrokeVbo = gl.createBuffer();

    // Offscreen FBO for artifact-free MAX-coverage translucent vector highlighter
    this.strokeFbo = gl.createFramebuffer();
    this.strokeTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.strokeTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.strokeFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.strokeTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this._fboW = 2;
    this._fboH = 2;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  _resetDocState() {
    this.doc = null;
    this.docUrl = null;
    this.loadingTask = null;
    this.numPages = 0;
    this.pages = []; // { pageNum, w, h, x, y, pdfPage, previewTex, hiTex, detailTex, ... }
    this.activeRenders = new Map(); // key -> { renderTask }
    this.textLayers = new Map();    // pageNum -> { wrapper, textLayerDiv, rendered }
    this.textCache = new Map();     // pageNum -> textContent
    this.searchIndexCache = new Map(); // pageNum -> { norm, mapItem, mapStart, mapEnd, hasText }
    this.lastSearchHasText = true;
    this.searchToken = 0;
    this.strokesByPage = new Map(); // pageNum -> Array<stroke>
    this.undoStack = [];
    this.redoStack = [];
    this.activeStroke = null;
    this.isErasing = false;
    this._erasedBatch = [];
    this.detailTimer = null;
    this.worldBounds = { minX: -300, maxX: 300, minY: 0, maxY: 800 };
    this.currentPage = 1;
    this.loadToken = (this.loadToken || 0) + 1;
  }

  _disposeStrokeBuffers() {
    if (!this.strokesByPage) return;
    const gl = this.gl;
    for (const list of this.strokesByPage.values()) {
      for (const s of list) {
        if (s._gpuBuf) {
          gl.deleteBuffer(s._gpuBuf);
          s._gpuBuf = null;
        }
      }
    }
  }

  _disposeTextures() {
    const gl = this.gl;
    for (const p of this.pages) {
      if (p.previewTex) gl.deleteTexture(p.previewTex.tex);
      if (p.hiTex) gl.deleteTexture(p.hiTex.tex);
      if (p.detailTex) gl.deleteTexture(p.detailTex.tex);
    }
    this.vramBytes = 0;
  }

  _cancelAllRenders() {
    for (const entry of this.activeRenders.values()) {
      try {
        entry.renderTask?.cancel();
      } catch {}
    }
    this.activeRenders.clear();
  }

  async loadPdf(source, label = "") {
    const myToken = (this.loadToken || 0) + 1;
    this.loadToken = myToken;
    this._cancelAllRenders();
    this._disposeTextures();
    this._disposeStrokeBuffers();
    this.textOverlay.innerHTML = "";
    const prevTask = this.loadingTask;
    this.loadingTask = null;
    if (prevTask) {
      try { await prevTask.destroy(); } catch {}
      if (this.loadToken !== myToken) return;
    }
    this._resetDocState();
    this.loadToken = myToken;
    this.docUrl = typeof source === "string" ? source : label;
    this.strokesByPage = loadPersistedStrokes(this.docUrl);

    this._emitState({ loading: true, progress: 0, error: null });

    try {
      const loadingTask = pdfjsLib.getDocument({
        url: typeof source === "string" ? source : undefined,
        data: source instanceof Uint8Array || source instanceof ArrayBuffer ? source : undefined,
        cMapUrl: "/vendor/pdfjs/cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "/vendor/pdfjs/standard_fonts/",
        iccUrl: "/vendor/pdfjs/iccs/",
        wasmUrl: "/vendor/pdfjs/wasm/",
        rangeChunkSize: 65536 * 2,
      });
      this.loadingTask = loadingTask;

      loadingTask.onProgress = ({ loaded, total }) => {
        if (this.loadToken !== myToken) return;
        const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : null;
        this._emitState({ loading: true, progress: pct });
      };

      const doc = await loadingTask.promise;
      if (this.loadToken !== myToken) {
        try { await loadingTask.destroy(); } catch {}
        return;
      }

      this.doc = doc;
      this.numPages = doc.numPages;

      // Fetch page 1 first for instant initial layout
      const firstPage = await doc.getPage(1);
      if (this.loadToken !== myToken) return;
      const vp1 = firstPage.getViewport({ scale: 1.0 });

      this.pages = Array.from({ length: doc.numPages }, (_, idx) => ({
        pageNum: idx + 1,
        w: vp1.width,
        h: vp1.height,
        x: 0,
        y: 0,
        pdfPage: idx === 0 ? firstPage : null,
        sizeResolved: idx === 0,
        previewTex: null,
        hiTex: null,
        detailTex: null,
        lastUsed: 0,
      }));

      this._computeLayout();
      this.fitWidth(false);
      this.scrollToPage(1, false);
      this._emitState({ loading: false, progress: 100, numPages: this.numPages, currentPage: 1 });

      // Resolve remaining page dimensions gently in background batches
      this._resolveRemainingPageSizes(myToken);
    } catch (err) {
      if (this.loadToken !== myToken) return;
      console.error("PDF load error:", err);
      this._emitState({ loading: false, error: err?.message || "Erro ao carregar PDF." });
    }
  }

  async _resolveRemainingPageSizes(token) {
    for (let i = 2; i <= this.numPages; i++) {
      if (this.loadToken !== token || !this.doc) return;
      const slot = this.pages[i - 1];
      if (!slot.sizeResolved) {
        try {
          const p = slot.pdfPage || (await this.doc.getPage(i));
          if (this.loadToken !== token) return;
          slot.pdfPage = p;
          const vp = p.getViewport({ scale: 1.0 });
          if (Math.abs(vp.width - slot.w) > 0.5 || Math.abs(vp.height - slot.h) > 0.5) {
            slot.w = vp.width;
            slot.h = vp.height;
            slot.sizeResolved = true;
            this._computeLayout();
          } else {
            slot.sizeResolved = true;
          }
        } catch {}
      }
      if (i % 10 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  }

  _computeLayout() {
    if (this.pages.length === 0) return;
    this._lastTextSyncKey = "";
    this._renderScanDirty = true;

    if (this.layoutMode === "grid") {
      const maxCols = this.vpW < 640 ? 3 : this.vpW < 1024 ? 4 : 7;
      const cols = Math.max(2, Math.min(maxCols, Math.ceil(Math.sqrt(this.pages.length))));
      let colW = 0;
      for (const p of this.pages) colW = Math.max(colW, p.w);

      const totalW = cols * colW + (cols - 1) * GRID_GAP;
      const startX = -totalW / 2;
      let curY = GRID_GAP;

      for (let r = 0; r < Math.ceil(this.pages.length / cols); r++) {
        let rowH = 0;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          if (idx >= this.pages.length) break;
          rowH = Math.max(rowH, this.pages[idx].h);
        }
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          if (idx >= this.pages.length) break;
          const p = this.pages[idx];
          p.x = startX + c * (colW + GRID_GAP) + (colW - p.w) / 2;
          p.y = curY + (rowH - p.h) / 2;
        }
        curY += rowH + GRID_GAP;
      }

      this.worldBounds = {
        minX: startX - GRID_GAP,
        maxX: startX + totalW + GRID_GAP,
        minY: 0,
        maxY: curY,
      };
    } else {
      let curY = PAGE_GAP;
      let maxW = 0;
      for (const p of this.pages) {
        p.x = -p.w / 2;
        p.y = curY;
        curY += p.h + PAGE_GAP;
        maxW = Math.max(maxW, p.w);
      }
      this._streamMaxW = maxW;
      this.worldBounds = {
        minX: -maxW / 2 - PAGE_GAP,
        maxX: maxW / 2 + PAGE_GAP,
        minY: 0,
        maxY: curY,
      };
    }
  }

  setLayoutMode(mode) {
    if (mode !== "stream" && mode !== "grid") return;
    if (this.layoutMode === mode) return;
    const focusPage = this.currentPage || 1;
    this.layoutMode = mode;
    this._computeLayout();
    this.velX = 0;
    this.velY = 0;

    if (mode === "grid") {
      this.textOverlay.style.display = "none";
      const totalW = this.worldBounds.maxX - this.worldBounds.minX;
      const gridPad = this.vpW < 640 ? 24 : this.vpW < 1024 ? 36 : 48;
      const fitZ = Math.max(0.08, Math.min(0.55, (this.vpW - gridPad) / Math.max(totalW, 1)));
      this.zoom = fitZ;
      this.targetZoom = null;
      const p = this.pages[focusPage - 1];
      this.camX = 0;
      this.camY = p ? p.y + p.h / 2 : 0;
      this.targetCamX = null;
      this.targetCamY = null;
    } else {
      this.textOverlay.style.display = "";
      this.fitWidth(false);
      this.scrollToPage(focusPage, false);
    }
    this._emitState({ layoutMode: this.layoutMode, zoom: this.zoom });
  }

  setShaderMode(mode) {
    this.shaderMode = mode;
    this._emitState({ shaderMode: mode });
  }

  setSharpen(value) {
    this.sharpen = Math.max(0, Math.min(1, value));
  }

  setTool(tool) {
    this.interactionTool = tool;
    this._updateCursor();
    this._emitState({ tool });
  }

  _isDrawTool() {
    return (
      this.interactionTool === "pen" ||
      this.interactionTool === "highlighter" ||
      this.interactionTool === "eraser"
    );
  }

  _saveDrawPrefs() {
    savePenPrefs({
      penColor: this.penColor,
      penWidth: this.penWidth,
      highlighterColor: this.highlighterColor,
      highlighterWidth: this.highlighterWidth,
      penStyle: this.penStyle,
      penOnlyMode: this.penOnlyMode,
    });
  }

  setDrawColor(hex) {
    if (this.interactionTool === "highlighter") {
      this.highlighterColor = hex;
    } else {
      this.penColor = hex;
    }
    this._saveDrawPrefs();
    this._emitState({});
  }

  setDrawWidth(width) {
    const val = Math.max(0.8, Math.min(48, Number(width) || 2.0));
    if (this.interactionTool === "highlighter") {
      this.highlighterWidth = val;
    } else {
      this.penWidth = val;
    }
    this._saveDrawPrefs();
    this._emitState({});
  }

  setPenStyle(style) {
    this.penStyle = style === "ballpoint" ? "ballpoint" : "fountain";
    this._saveDrawPrefs();
    this._emitState({});
  }

  setPenOnlyMode(enabled) {
    this.penOnlyMode = Boolean(enabled);
    this._saveDrawPrefs();
    this._updateCursor();
    this._emitState({});
  }

  getDrawState() {
    let totalStrokes = 0;
    let pageStrokes = 0;
    if (this.strokesByPage) {
      for (const [pNum, list] of this.strokesByPage.entries()) {
        totalStrokes += list.length;
        if (pNum === this.currentPage) pageStrokes = list.length;
      }
    }
    return {
      canUndo: this.undoStack ? this.undoStack.length > 0 : false,
      canRedo: this.redoStack ? this.redoStack.length > 0 : false,
      totalStrokes,
      pageStrokes,
      penColor: this.penColor,
      penWidth: this.penWidth,
      highlighterColor: this.highlighterColor,
      highlighterWidth: this.highlighterWidth,
      penStyle: this.penStyle,
      penOnlyMode: this.penOnlyMode,
      stylusDetected: this._stylusDetected,
    };
  }

  setPenPrefs(prefs, persistLocal = true) {
    if (!prefs || typeof prefs !== "object") return;
    if (typeof prefs.penColor === "string") {
      this.penColor = prefs.penColor.toLowerCase() === "#111827" ? "#000000" : prefs.penColor;
    }
    if (typeof prefs.penWidth === "number") this.penWidth = Math.max(0.8, Math.min(48, prefs.penWidth));
    if (typeof prefs.highlighterColor === "string") this.highlighterColor = prefs.highlighterColor;
    if (typeof prefs.highlighterWidth === "number") this.highlighterWidth = Math.max(0.8, Math.min(48, prefs.highlighterWidth));
    if (prefs.penStyle === "ballpoint" || prefs.penStyle === "fountain") this.penStyle = prefs.penStyle;
    if (typeof prefs.penOnlyMode === "boolean") this.penOnlyMode = prefs.penOnlyMode;
    if (persistLocal) this._saveDrawPrefs();
    this._updateCursor();
    this._emitState({});
  }

  getStrokesSnapshot() {
    const flat = [];
    if (!this.strokesByPage) return flat;
    for (const list of this.strokesByPage.values()) {
      for (const s of list) {
        flat.push({
          id: s.id,
          pageNum: s.pageNum,
          tool: s.tool,
          color: s.tool !== "highlighter" && (s.color || "").toLowerCase() === "#111827" ? "#000000" : s.color,
          width: s.width,
          opacity: s.tool === "highlighter" ? (s.opacity ?? 0.44) : 1.0,
          penStyle: s.penStyle,
          hasPressure: s.hasPressure || undefined,
          points: s.points.map((p) => {
            const pt = {
              x: Math.round(p.x * 100) / 100,
              y: Math.round(p.y * 100) / 100,
              p: Math.round((p.p ?? 0.6) * 1000) / 1000,
            };
            if (p.t) pt.t = Math.round(p.t);
            return pt;
          }),
        });
      }
    }
    return flat;
  }

  replaceStrokes(strokesArray) {
    this._disposeStrokeBuffers();
    const map = new Map();
    if (Array.isArray(strokesArray)) {
      for (const raw of strokesArray) {
        if (!raw || !raw.pageNum || !Array.isArray(raw.points) || raw.points.length === 0) continue;
        const s = { ...raw };
        if (s.tool !== "highlighter") {
          s.opacity = 1.0;
          if ((s.color || "").toLowerCase() === "#111827") s.color = "#000000";
        }
        s.rgb = hexToRgbNorm(s.color);
        s.bounds = computeStrokeBounds(s);
        if (!map.has(s.pageNum)) map.set(s.pageNum, []);
        map.get(s.pageNum).push(s);
      }
    }
    this.strokesByPage = map;
    savePersistedStrokes(this.docUrl, this.strokesByPage);
    this._emitState({});
  }

  _persistStrokes() {
    savePersistedStrokes(this.docUrl, this.strokesByPage);
    if (this.callbacks.onStrokesChange) {
      this.callbacks.onStrokesChange(this.docUrl, this.getStrokesSnapshot());
    }
    this._emitState({});
  }

  _addStrokeObject(stroke) {
    if (!this.strokesByPage.has(stroke.pageNum)) {
      this.strokesByPage.set(stroke.pageNum, []);
    }
    this.strokesByPage.get(stroke.pageNum).push(stroke);
  }

  _removeStrokeObject(stroke) {
    const list = this.strokesByPage.get(stroke.pageNum);
    if (!list) return;
    const idx = list.indexOf(stroke);
    if (idx !== -1) list.splice(idx, 1);
  }

  undo() {
    if (!this.undoStack || this.undoStack.length === 0) return;
    const action = this.undoStack.pop();
    if (action.type === "add") {
      this._removeStrokeObject(action.stroke);
    } else if (action.type === "remove") {
      for (const s of action.strokes) this._addStrokeObject(s);
    }
    this.redoStack.push(action);
    this._persistStrokes();
  }

  redo() {
    if (!this.redoStack || this.redoStack.length === 0) return;
    const action = this.redoStack.pop();
    if (action.type === "add") {
      this._addStrokeObject(action.stroke);
    } else if (action.type === "remove") {
      for (const s of action.strokes) this._removeStrokeObject(s);
    }
    this.undoStack.push(action);
    this._persistStrokes();
  }

  clearCurrentPage() {
    const list = this.strokesByPage.get(this.currentPage);
    if (!list || list.length === 0) return;
    const removed = list.slice();
    list.length = 0;
    this.undoStack.push({ type: "remove", strokes: removed });
    this.redoStack.length = 0;
    this._persistStrokes();
  }

  setScrollInput(dirX, dirY, boost = false) {
    const prevX = this.keyDirX;
    const prevY = this.keyDirY;
    this.keyDirX = Math.max(-1, Math.min(1, dirX));
    this.keyDirY = Math.max(-1, Math.min(1, dirY));
    this.keyBoost = boost;

    if (this.keyDirX !== 0 || this.keyDirY !== 0) {
      this.targetCamX = null;
      this.targetCamY = null;
      const tapImpulse = (boost ? 18 : 10) / this.zoom;
      if (this.keyDirX !== 0 && this.keyDirX !== prevX) {
        this.velX = this.keyDirX * tapImpulse;
      }
      if (this.keyDirY !== 0 && this.keyDirY !== prevY) {
        this.velY = this.keyDirY * tapImpulse;
      }
    }
  }

  smoothScrollByScreen(fracX, fracY) {
    const bounds = this._getCameraBounds();
    const baseZ = this.targetZoom ?? this.zoom;
    const dxWorld = (fracX * this.vpW) / Math.max(0.08, baseZ);
    const dyWorld = (fracY * this.vpH) / Math.max(0.08, baseZ);
    this.velX = 0;
    this.velY = 0;
    this.targetCamX = Math.max(bounds.minX, Math.min(bounds.maxX, (this.targetCamX ?? this.camX) + dxWorld));
    this.targetCamY = Math.max(bounds.minY, Math.min(bounds.maxY, (this.targetCamY ?? this.camY) + dyWorld));
  }

  _updateCursor() {
    const drawingInStream = this._isDrawTool() && this.layoutMode === "stream" && !this.spacePressed;
    if (this.isDragging) {
      this.rootEl.style.cursor = "grabbing";
    } else if (this.layoutMode === "grid" || this.interactionTool === "pan" || this.spacePressed) {
      this.rootEl.style.cursor = "grab";
    } else if (drawingInStream) {
      this.rootEl.style.cursor = this.interactionTool === "eraser" ? "cell" : "crosshair";
    } else {
      this.rootEl.style.cursor = "default";
    }
    this.scrollHost.style.touchAction = drawingInStream ? "none" : "pan-x pan-y";
    const enableText =
      this.layoutMode === "stream" &&
      this.interactionTool === "select" &&
      !this.spacePressed &&
      !this.isDragging;
    this.textOverlay.style.pointerEvents = enableText ? "auto" : "none";
  }

  getMinZoom() {
    if (this.layoutMode === "grid") return 0.08;
    return MIN_ZOOM; // >= 65%
  }

  fitWidth(animate = true) {
    if (this.pages.length === 0) return;
    const p = this.pages[Math.max(0, this.currentPage - 1)] || this.pages[0];
    const pad = this.vpW < 520 ? 16 : this.vpW < 1024 ? 28 : 56;
    const targetZ = Math.max(this.getMinZoom(), Math.min(3.0, (this.vpW - pad) / p.w));
    if (animate) {
      this.targetZoom = targetZ;
      this.targetCamX = 0;
    } else {
      this.zoom = targetZ;
      this.camX = 0;
      this.targetZoom = null;
      this.targetCamX = null;
    }
    this._emitState({ zoom: targetZ });
  }

  fitPage(animate = true) {
    if (this.pages.length === 0) return;
    const p = this.pages[Math.max(0, this.currentPage - 1)] || this.pages[0];
    const zx = (this.vpW - 48) / p.w;
    const zy = (this.vpH - 48) / p.h;
    const targetZ = Math.max(this.getMinZoom(), Math.min(3.0, Math.min(zx, zy)));
    const targetY = p.y + p.h / 2;
    if (animate) {
      this.targetZoom = targetZ;
      this.targetCamX = p.x + p.w / 2;
      this.targetCamY = targetY;
    } else {
      this.zoom = targetZ;
      this.camX = p.x + p.w / 2;
      this.camY = targetY;
      this.targetZoom = null;
      this.targetCamX = null;
      this.targetCamY = null;
    }
    this._emitState({ zoom: targetZ });
  }

  zoomBy(factor, screenX = this.vpW / 2, screenY = this.vpH / 2) {
    const minZ = this.getMinZoom();
    const baseZ = this.targetZoom ?? this.zoom;
    const nextZ = Math.max(minZ, Math.min(MAX_ZOOM, baseZ * factor));
    const wx = this.camX + (screenX - this.vpW / 2) / this.zoom;
    const wy = this.camY + (screenY - this.vpH / 2) / this.zoom;
    this.zoom = nextZ;
    this.targetZoom = null;
    this.camX = wx - (screenX - this.vpW / 2) / nextZ;
    this.camY = wy - (screenY - this.vpH / 2) / nextZ;
    this.targetCamX = null;
    this.targetCamY = null;
    this._clampCamera();
    this._emitState({ zoom: this.zoom });
  }

  setZoom(nextZ) {
    const minZ = this.getMinZoom();
    const clamped = Math.max(minZ, Math.min(MAX_ZOOM, nextZ));
    this.targetZoom = clamped;
    this._emitState({ zoom: clamped });
  }

  scrollToPage(pageNum, animate = true) {
    if (this.pages.length === 0) return;
    const clamped = Math.max(1, Math.min(this.numPages, pageNum));
    const p = this.pages[clamped - 1];
    const halfViewH = (this.vpH / 2) / (this.targetZoom ?? this.zoom);
    const targetY =
      this.layoutMode === "stream"
        ? p.y + Math.min(p.h / 2, Math.max(0, halfViewH - 18))
        : p.y + p.h / 2;
    const targetX = p.x + p.w / 2;

    this.velX = 0;
    this.velY = 0;
    if (animate) {
      this.targetCamX = targetX;
      this.targetCamY = targetY;
    } else {
      this.camX = targetX;
      this.camY = targetY;
      this.targetCamX = null;
      this.targetCamY = null;
      this._clampCamera();
      this._syncScrollHostFromCamera(true);
    }
    this.currentPage = clamped;
    this._emitState({ currentPage: clamped });
  }

  setSearchHighlights(query, hitsByPage) {
    this.activeSearchQuery = query;
    this.searchHighlights = hitsByPage || new Map();
    const flat = [];
    for (const hits of this.searchHighlights.values()) {
      for (const h of hits) flat.push(h);
    }
    this._allSearchMatches = flat;
    this._searchMapDirty = true;
    if (this.searchMapEl) {
      const show = this.searchHighlights.size > 0;
      this.searchMapEl.classList.toggle("hidden", !show);
      if (!show && this.searchMapTooltip) {
        this.searchMapTooltip.classList.add("hidden");
      }
      if (show) this._updateSearchMap(true);
    }
    this._applyTextLayerHighlights();
  }

  focus() {
    this.scrollHost.focus({ preventScroll: true });
  }

  _getCameraBounds() {
    const halfW = (this.vpW / 2) / this.zoom;
    const halfH = (this.vpH / 2) / this.zoom;

    let minX = this.worldBounds.minX + halfW;
    let maxX = this.worldBounds.maxX - halfW;
    if (
      (this.layoutMode === "stream" && this._streamMaxW > 0 && this._streamMaxW * this.zoom <= this.vpW) ||
      minX > maxX
    ) {
      const midX = (this.worldBounds.minX + this.worldBounds.maxX) / 2;
      minX = midX;
      maxX = midX;
    }

    let minY = this.worldBounds.minY + halfH;
    let maxY = this.worldBounds.maxY - halfH;
    if (minY > maxY) {
      const midY = (this.worldBounds.minY + this.worldBounds.maxY) / 2;
      minY = midY;
      maxY = midY;
    }

    return { minX, maxX, minY, maxY };
  }

  _getScrollDomain() {
    const { minX, maxX, minY, maxY } = this._getCameraBounds();

    const MAX_SCROLL_RANGE = 6_000_000;
    const rawRangeX = Math.max(0, Math.round((maxX - minX) * this.zoom));
    const rawRangeY = Math.max(0, Math.round((maxY - minY) * this.zoom));
    const rangeX = Math.min(MAX_SCROLL_RANGE, rawRangeX);
    const rangeY = Math.min(MAX_SCROLL_RANGE, rawRangeY);

    return { minX, maxX, minY, maxY, rangeX, rangeY };
  }

  _pollExternalScroll() {
    if (this.pages.length === 0) return false;
    const sl = this.scrollHost.scrollLeft;
    const st = this.scrollHost.scrollTop;
    const dx = sl - this._lastSyncedScrollLeft;
    const dy = st - this._lastSyncedScrollTop;
    if (Math.abs(dx) < 0.75 && Math.abs(dy) < 0.75) return false;

    this._lastSyncedScrollLeft = sl;
    this._lastSyncedScrollTop = st;

    const dom = this._scrollDomain;
    if (dom.rangeX > 0) {
      this.camX = dom.minX + (sl / dom.rangeX) * (dom.maxX - dom.minX);
    }
    if (dom.rangeY > 0) {
      this.camY = dom.minY + (st / dom.rangeY) * (dom.maxY - dom.minY);
    }
    this.targetCamX = null;
    this.targetCamY = null;
    this.velX = 0;
    this.velY = 0;
    this._clampCamera();
    this._lastSyncCamX = this.camX;
    this._lastSyncCamY = this.camY;
    this._lastSyncZoom = this.zoom;
    return true;
  }

  _syncScrollHostFromCamera(force = false) {
    if (this.pages.length === 0) return;
    const dom = this._getScrollDomain();
    this._scrollDomain = dom;

    const hostW = Math.max(1, this.scrollHost.clientWidth || this.vpW);
    const hostH = Math.max(1, this.scrollHost.clientHeight || this.vpH);
    const wantW = Math.round(hostW + dom.rangeX);
    const wantH = Math.round(hostH + dom.rangeY);

    const spacerChanged =
      Math.abs(wantW - this._spacerW) > 1 || Math.abs(wantH - this._spacerH) > 1;
    if (spacerChanged) {
      this._spacerW = wantW;
      this._spacerH = wantH;
      this.scrollSpacer.style.width = `${wantW}px`;
      this.scrollSpacer.style.height = `${wantH}px`;
    }

    const camChanged =
      force ||
      spacerChanged ||
      Math.abs(this.camX - this._lastSyncCamX) > 0.01 ||
      Math.abs(this.camY - this._lastSyncCamY) > 0.01 ||
      Math.abs(this.zoom - this._lastSyncZoom) > 0.0001 ||
      this.worldBounds.maxY !== this._lastSyncMaxY;

    if (!camChanged) return;

    const fracX = dom.maxX > dom.minX ? (this.camX - dom.minX) / (dom.maxX - dom.minX) : 0.5;
    const fracY = dom.maxY > dom.minY ? (this.camY - dom.minY) / (dom.maxY - dom.minY) : 0;
    const targetSL = Math.max(0, Math.min(dom.rangeX, fracX * dom.rangeX));
    const targetST = Math.max(0, Math.min(dom.rangeY, fracY * dom.rangeY));

    if (
      Math.abs(this.scrollHost.scrollLeft - targetSL) > 0.75 ||
      Math.abs(this.scrollHost.scrollTop - targetST) > 0.75
    ) {
      this.scrollHost.scrollLeft = targetSL;
      this.scrollHost.scrollTop = targetST;
    }
    this._lastSyncedScrollLeft = this.scrollHost.scrollLeft;
    this._lastSyncedScrollTop = this.scrollHost.scrollTop;
    this._lastSyncCamX = this.camX;
    this._lastSyncCamY = this.camY;
    this._lastSyncZoom = this.zoom;
    this._lastSyncMaxY = this.worldBounds.maxY;
  }

  _resize() {
    const rect = this.rootEl.getBoundingClientRect();
    this.vpW = Math.max(1, rect.width);
    this.vpH = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.0);
    this.canvas.width = Math.round(this.vpW * this.dpr);
    this.canvas.height = Math.round(this.vpH * this.dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    if (this.strokeTex && (this._fboW !== this.canvas.width || this._fboH !== this.canvas.height)) {
      const gl = this.gl;
      this._fboW = Math.max(1, this.canvas.width);
      this._fboH = Math.max(1, this.canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, this.strokeTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this._fboW, this._fboH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
    this.scrollSticky.style.width = `${this.vpW}px`;
    this.scrollSticky.style.height = `${this.vpH}px`;
    const minZ = this.getMinZoom();
    if (this.pages.length > 0 && this.zoom < minZ) {
      this.zoom = minZ;
      this.targetZoom = null;
      this._emitState({ zoom: this.zoom });
    }
    this._clampCamera();
    this._syncScrollHostFromCamera();
  }

  _bindEvents() {
    this._onWheel = (e) => {
      e.preventDefault();
      const rect = this.rootEl.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.deltaMode === 1) { dx *= 24; dy *= 24; }
      else if (e.deltaMode === 2) { dx *= this.vpH * 0.85; dy *= this.vpH * 0.85; }

      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-dy * 0.0024);
        this.zoomBy(factor, sx, sy);
        return;
      }

      if (e.shiftKey && Math.abs(dx) < 1) {
        dx = dy;
        dy = 0;
      }

      if (dx === 0 && dy === 0) return;

      const { minX, maxX, minY, maxY } = this._getCameraBounds();
      this.velX = 0;
      this.velY = 0;

      if (dx !== 0 || this.targetCamX !== null) {
        const baseX = this.targetCamX ?? this.camX;
        this.targetCamX = Math.max(minX, Math.min(maxX, baseX + dx / this.zoom));
      }
      if (dy !== 0 || this.targetCamY !== null) {
        const baseY = this.targetCamY ?? this.camY;
        this.targetCamY = Math.max(minY, Math.min(maxY, baseY + dy / this.zoom));
      }
    };

    this._onScrollHostScroll = () => {
      this._pollExternalScroll();
    };

    this._onMouseDown = (e) => {
      if (this._pinchState) return;
      // Allow clicking native scrollbars without triggering drag-pan
      const hostRect = this.scrollHost.getBoundingClientRect();
      if (
        e.clientX - hostRect.left >= this.scrollHost.clientWidth ||
        e.clientY - hostRect.top >= this.scrollHost.clientHeight
      ) {
        return;
      }

      if (
        document.activeElement instanceof HTMLElement &&
        document.activeElement !== this.scrollHost
      ) {
        this.scrollHost.focus({ preventScroll: true });
      }
      const canPan =
        e.button === 1 ||
        this.layoutMode === "grid" ||
        this.interactionTool === "pan" ||
        this.spacePressed;

      if (!canPan) return;
      e.preventDefault();
      this.isDragging = true;
      this.dragMoved = false;
      this.dragLastX = e.clientX;
      this.dragLastY = e.clientY;
      this.velX = 0;
      this.velY = 0;
      this.targetCamX = null;
      this.targetCamY = null;

      const rect = this.rootEl.getBoundingClientRect();
      const wx = this.camX + (e.clientX - rect.left - this.vpW / 2) / this.zoom;
      const wy = this.camY + (e.clientY - rect.top - this.vpH / 2) / this.zoom;
      this.dragDownPage = this._pageAtWorld(wx, wy);
      this._updateCursor();
    };

    this._onMouseMove = (e) => {
      const rect = this.rootEl.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this.isDragging) {
        const dx = e.clientX - this.dragLastX;
        const dy = e.clientY - this.dragLastY;
        if (Math.hypot(dx, dy) > 3) this.dragMoved = true;
        this.dragLastX = e.clientX;
        this.dragLastY = e.clientY;

        this.camX -= dx / this.zoom;
        this.camY -= dy / this.zoom;
        this.velX = -(dx / this.zoom) * 0.45;
        this.velY = -(dy / this.zoom) * 0.45;
        this._clampCamera();
        return;
      }

      if (this.layoutMode === "grid") {
        const wx = this.camX + (sx - this.vpW / 2) / this.zoom;
        const wy = this.camY + (sy - this.vpH / 2) / this.zoom;
        this.hoveredPage = this._pageAtWorld(wx, wy);
      } else {
        this.hoveredPage = 0;
      }
    };

    this._onMouseUp = () => {
      if (!this.isDragging) return;
      const wasClick = !this.dragMoved && this.layoutMode === "grid" && this.dragDownPage > 0;
      const targetPage = this.dragDownPage;
      this.isDragging = false;
      this._updateCursor();

      if (wasClick) {
        this.currentPage = targetPage;
        this.setLayoutMode("stream");
        this.scrollToPage(targetPage, false);
      }
    };

    this._onDblClick = (e) => {
      if (this.layoutMode === "grid") return;
      if (this.interactionTool === "select" && !this.spacePressed && e.target.closest(".textLayer")) {
        return; // allow word double-click selection
      }
      const rect = this.rootEl.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      if (this.zoom < 1.45) {
        this.zoomBy(1.8 / this.zoom, sx, sy);
      } else {
        this.fitWidth(true);
      }
    };

    this._onKeyDown = (e) => {
      if (e.code === "Space" && !this._isTypingTarget(e.target)) {
        if (!this.spacePressed) {
          this.spacePressed = true;
          this._updateCursor();
        }
      }
    };

    this._onKeyUp = (e) => {
      if (e.code === "Space" && this.spacePressed) {
        this.spacePressed = false;
        this._updateCursor();
      }
    };

    this._screenToWorld = (clientX, clientY) => {
      const rect = this.rootEl.getBoundingClientRect();
      return {
        wx: this.camX + (clientX - rect.left - this.vpW / 2) / this.zoom,
        wy: this.camY + (clientY - rect.top - this.vpH / 2) / this.zoom,
      };
    };

    this._eraseAtWorld = (wx, wy) => {
      const pNum = this._pageAtWorld(wx, wy);
      if (!pNum) return;
      const page = this.pages[pNum - 1];
      const list = this.strokesByPage.get(pNum);
      if (!page || !list || list.length === 0) return;
      const lx = wx - page.x;
      const ly = wy - page.y;
      const radiusWorld = this.eraserRadius / Math.min(2.2, Math.max(0.5, this.zoom));
      for (let i = list.length - 1; i >= 0; i--) {
        const stroke = list[i];
        if (hitTestStroke(stroke, lx, ly, radiusWorld)) {
          list.splice(i, 1);
          this._erasedBatch.push(stroke);
        }
      }
    };

    this._hidePenHover = () => {
      if (this.penHoverEl) this.penHoverEl.classList.add("hidden");
    };

    this._updatePenHover = (e) => {
      if (!this.penHoverEl) return;
      if (
        e.pointerType !== "pen" ||
        this.layoutMode !== "stream" ||
        !this._isDrawTool() ||
        this.spacePressed
      ) {
        this._hidePenHover();
        return;
      }
      const rect = this.rootEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const isErase =
        this._tempEraser ||
        this.interactionTool === "eraser" ||
        e.button === 5 ||
        (e.buttons & 32) !== 0 ||
        e.button === 2 ||
        (e.buttons & 2) !== 0;

      const worldWidth = isErase
        ? (this.eraserRadius * 2) / Math.min(2.2, Math.max(0.5, this.zoom))
        : this.interactionTool === "highlighter"
          ? this.highlighterWidth
          : this.penWidth;
      const diamPx = Math.max(4, Math.min(96, worldWidth * this.zoom));
      const color = isErase
        ? "#f8fafc"
        : this.interactionTool === "highlighter"
          ? this.highlighterColor
          : this.penColor;

      this.penHoverEl.classList.remove("hidden");
      this.penHoverEl.classList.toggle("is-eraser", isErase);
      this.penHoverEl.style.width = `${diamPx}px`;
      this.penHoverEl.style.height = `${diamPx}px`;
      this.penHoverEl.style.borderColor = color;
      this.penHoverEl.style.transform = `translate3d(${x - diamPx / 2}px, ${y - diamPx / 2}px, 0)`;
    };

    this._isPenActiveOrRecent = () => {
      return this._activePointerType === "pen" || performance.now() - this._lastPenTime < PALM_GRACE_MS;
    };

    this._onContextMenu = (e) => {
      if (this._isDrawTool() && (this._isPenActiveOrRecent() || this._stylusDetected)) {
        e.preventDefault();
      }
    };

    this._onPointerDown = (e) => {
      const isPen = e.pointerType === "pen";
      const isTouch = e.pointerType === "touch";

      if (isPen) {
        this._lastPenTime = performance.now();
        if (!this._stylusDetected) {
          this._stylusDetected = true;
          this._emitState({});
        }
      }

      // Palm rejection: ignore touch during/right after pen input, or when pen-only mode is ON
      if (isTouch && (this._isPenActiveOrRecent() || (this.penOnlyMode && this._isDrawTool()))) {
        return;
      }

      if (this._pinchState && !isPen) {
        return;
      }
      if (this.spacePressed || this.layoutMode !== "stream" || !this._isDrawTool()) {
        return;
      }

      // Support Xiaomi Stylus side/barrel button (button 2 / bits 2) and hardware eraser (button 5 / bits 32)
      const penEraseButton =
        isPen && (e.button === 2 || e.button === 5 || (e.buttons & 2) !== 0 || (e.buttons & 32) !== 0);
      if (e.button !== 0 && !penEraseButton) {
        return;
      }

      const hostRect = this.scrollHost.getBoundingClientRect();
      if (
        e.clientX - hostRect.left >= this.scrollHost.clientWidth ||
        e.clientY - hostRect.top >= this.scrollHost.clientHeight
      ) {
        return;
      }
      const { wx, wy } = this._screenToWorld(e.clientX, e.clientY);
      const pNum = this._pageAtWorld(wx, wy);
      if (!pNum) return;

      e.preventDefault();
      this._touchScrollState = null;
      this._pinchState = null;
      this.scrollHost.focus({ preventScroll: true });
      this.activePointerId = e.pointerId;
      this._activePointerType = e.pointerType;
      this._tempEraser = penEraseButton;
      this._predictedPoints = [];
      try { this.rootEl.setPointerCapture(e.pointerId); } catch {}
      this._updatePenHover(e);

      if (this.interactionTool === "eraser" || this._tempEraser) {
        this.isErasing = true;
        this._erasedBatch = [];
        this._eraseAtWorld(wx, wy);
        return;
      }

      const page = this.pages[pNum - 1];
      const lx = Math.max(0, Math.min(page.w, wx - page.x));
      const ly = Math.max(0, Math.min(page.h, wy - page.y));
      const isHighlighter = this.interactionTool === "highlighter";
      const color = isHighlighter ? this.highlighterColor : this.penColor;
      const width = isHighlighter ? this.highlighterWidth : this.penWidth;
      const hasPressure = isPen && e.pressure > 0;
      const pressure = hasPressure ? Math.max(0.02, Math.min(1.0, e.pressure)) : 0.65;
      const tilt = isPen ? Math.hypot(e.tiltX || 0, e.tiltY || 0) : 0;

      this._lastDrawSample = { x: lx, y: ly, t: performance.now(), p: pressure, tilt };
      this._smoothCursor = { x: lx, y: ly, rawX: lx, rawY: ly, p: pressure, tilt };
      this.activeStroke = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        pageNum: pNum,
        tool: this.interactionTool,
        color,
        rgb: hexToRgbNorm(color),
        width,
        opacity: isHighlighter ? 0.44 : 1.0,
        penStyle: isHighlighter ? "highlighter" : this.penStyle,
        hasPressure,
        points: [{ x: lx, y: ly, p: pressure, t: tilt }],
        _straight: false,
        _dirty: true,
        _liveSegCount: 0,
      };
    };

    this._onPointerMove = (e) => {
      if (e.pointerType === "pen") {
        this._lastPenTime = performance.now();
        if (!this._stylusDetected) {
          this._stylusDetected = true;
          this._emitState({});
        }
        this._updatePenHover(e);
      }

      if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;
      const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
      const samples = events.length > 0 ? events : [e];

      if (this.isErasing) {
        for (const ev of samples) {
          const { wx, wy } = this._screenToWorld(ev.clientX, ev.clientY);
          this._eraseAtWorld(wx, wy);
        }
        return;
      }

      if (!this.activeStroke) return;
      const page = this.pages[this.activeStroke.pageNum - 1];
      if (!page) return;

      const isPen = this._activePointerType === "pen";
      // Non-destructive capture: store exact raw stylus/pointer samples without reshaping geometry
      const minStep = isPen
        ? Math.max(0.25, 0.4 / this.zoom)
        : Math.max(0.6, 1.0 / this.zoom);

      for (const ev of samples) {
        const { wx, wy } = this._screenToWorld(ev.clientX, ev.clientY);
        const rawX = Math.max(0, Math.min(page.w, wx - page.x));
        const rawY = Math.max(0, Math.min(page.h, wy - page.y));
        const now = performance.now();

        if (e.shiftKey) {
          const first = this.activeStroke.points[0];
          this.activeStroke.points = [first, { x: rawX, y: rawY, p: first.p ?? 0.65, t: 0 }];
          this.activeStroke._straight = true;
          this.activeStroke._dirty = true;
          this._predictedPoints = [];
          this._smoothCursor = { x: rawX, y: rawY, rawX, rawY, p: first.p ?? 0.65, tilt: 0 };
          continue;
        }
        this.activeStroke._straight = false;

        const prev = this._lastDrawSample;
        let pressure;
        let tilt = prev.tilt || 0;
        if (isPen) {
          const rawP = ev.pressure > 0 ? ev.pressure : e.pressure > 0 ? e.pressure : prev.p;
          if (rawP > 0) this.activeStroke.hasPressure = true;
          pressure = Math.max(0.02, Math.min(1.0, rawP));
          tilt = Math.hypot(ev.tiltX || e.tiltX || 0, ev.tiltY || e.tiltY || 0);
        } else {
          const distTmp = Math.hypot(rawX - prev.x, rawY - prev.y);
          const dt = Math.max(12, now - prev.t);
          const speed = (distTmp * this.zoom) / dt;
          const targetP = Math.max(0.35, Math.min(0.9, 0.82 - speed * 0.16));
          pressure = prev.p * 0.86 + targetP * 0.14;
        }

        this._smoothCursor = { x: rawX, y: rawY, rawX, rawY, p: pressure, tilt };

        const dist = Math.hypot(rawX - prev.x, rawY - prev.y);
        if (dist < minStep) continue;

        this.activeStroke.points.push({ x: rawX, y: rawY, p: pressure, t: tilt });
        this.activeStroke._dirty = true;
        this._lastDrawSample = { x: rawX, y: rawY, t: now, p: pressure, tilt };
      }

      // Low-latency predicted tip preview for stylus (never committed to final stroke)
      this._predictedPoints = [];
      if (isPen && !e.shiftKey && typeof e.getPredictedEvents === "function") {
        const predicted = e.getPredictedEvents();
        const cap = Math.min(2, predicted.length);
        for (let i = 0; i < cap; i++) {
          const pv = predicted[i];
          const { wx, wy } = this._screenToWorld(pv.clientX, pv.clientY);
          const px = Math.max(0, Math.min(page.w, wx - page.x));
          const py = Math.max(0, Math.min(page.h, wy - page.y));
          const pp = pv.pressure > 0 ? pv.pressure : this._smoothCursor?.p ?? 0.65;
          this._predictedPoints.push({ x: px, y: py, p: pp, t: this._smoothCursor?.tilt ?? 0 });
        }
        this.activeStroke._dirty = true;
      }
    };

    this._finishPointerDraw = (e) => {
      if (this.activePointerId === null || (e && e.pointerId !== this.activePointerId)) return;
      try { this.rootEl.releasePointerCapture(this.activePointerId); } catch {}
      const wasPen = this._activePointerType === "pen";
      if (wasPen) this._lastPenTime = performance.now();
      this.activePointerId = null;
      this._activePointerType = null;
      this._tempEraser = false;
      this._predictedPoints = [];

      if (this.isErasing) {
        this.isErasing = false;
        if (this._erasedBatch.length > 0) {
          this.undoStack.push({ type: "remove", strokes: this._erasedBatch.slice() });
          this.redoStack.length = 0;
          this._erasedBatch = [];
          this._persistStrokes();
        }
        return;
      }

      if (this.activeStroke) {
        const stroke = this.activeStroke;
        this.activeStroke = null;

        // Snap final point directly to actual pen lift position (zero short-stop)
        if (!stroke._straight && this._smoothCursor) {
          const last = stroke.points[stroke.points.length - 1];
          const dx = this._smoothCursor.rawX - last.x;
          const dy = this._smoothCursor.rawY - last.y;
          if (Math.hypot(dx, dy) > 0.25 / Math.max(0.5, this.zoom)) {
            stroke.points.push({
              x: this._smoothCursor.rawX,
              y: this._smoothCursor.rawY,
              p: this._smoothCursor.p ?? last.p ?? 0.65,
              t: this._smoothCursor.tilt ?? 0,
            });
          }
        }

        this._smoothCursor = null;
        stroke.bounds = computeStrokeBounds(stroke);
        stroke._dirty = true;
        this._addStrokeObject(stroke);
        this.undoStack.push({ type: "add", stroke });
        this.redoStack.length = 0;
        this._persistStrokes();
      }
    };

    const getTouchPair = (touches) => {
      const rect = this.rootEl.getBoundingClientRect();
      const t0 = touches[0];
      const t1 = touches[1];
      return {
        midX: (t0.clientX + t1.clientX) / 2 - rect.left,
        midY: (t0.clientY + t1.clientY) / 2 - rect.top,
        dist: Math.max(1, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)),
      };
    };

    this._onTouchStart = (e) => {
      // Never cancel an active stylus stroke when resting your palm on the Xiaomi Pad 7!
      if (this._activePointerType === "pen") {
        e.preventDefault();
        return;
      }

      if (e.touches.length === 2) {
        e.preventDefault();
        this._touchScrollState = null;
        this.activeStroke = null;
        this.isErasing = false;
        this.activePointerId = null;
        this._activePointerType = null;
        this._predictedPoints = [];
        this.isDragging = false;
        this._pinchState = getTouchPair(e.touches);
        return;
      }

      // Single-finger smooth scrolling while in pen-only draw mode (if no recent palm/pen activity)
      if (
        e.touches.length === 1 &&
        this._isDrawTool() &&
        this.penOnlyMode &&
        this.layoutMode === "stream" &&
        !this._isPenActiveOrRecent()
      ) {
        const t = e.touches[0];
        this._touchScrollState = { lastX: t.clientX, lastY: t.clientY, lastT: performance.now() };
        this.velX = 0;
        this.velY = 0;
        this.targetCamX = null;
        this.targetCamY = null;
      }
    };

    this._onTouchMove = (e) => {
      if (this._activePointerType === "pen") {
        e.preventDefault();
        return;
      }

      if (this._pinchState && e.touches.length === 2) {
        e.preventDefault();
        const next = getTouchPair(e.touches);
        const factor = next.dist / this._pinchState.dist;
        const minZ = this.getMinZoom();
        const nextZ = Math.max(minZ, Math.min(MAX_ZOOM, this.zoom * factor));
        const wx = this.camX + (this._pinchState.midX - this.vpW / 2) / this.zoom;
        const wy = this.camY + (this._pinchState.midY - this.vpH / 2) / this.zoom;
        this.zoom = nextZ;
        this.targetZoom = null;
        this.targetCamX = null;
        this.targetCamY = null;
        this.velX = 0;
        this.velY = 0;
        this.camX = wx - (next.midX - this.vpW / 2) / nextZ;
        this.camY = wy - (next.midY - this.vpH / 2) / nextZ;
        this._pinchState = next;
        this._clampCamera();
        this._emitState({ zoom: this.zoom });
        return;
      }

      if (this._touchScrollState && e.touches.length === 1 && !this._isPenActiveOrRecent()) {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - this._touchScrollState.lastX;
        const dy = t.clientY - this._touchScrollState.lastY;
        const now = performance.now();
        const dt = Math.max(8, now - this._touchScrollState.lastT);
        this.camX -= dx / this.zoom;
        this.camY -= dy / this.zoom;
        this.velX = (-dx / this.zoom) * (16 / dt);
        this.velY = (-dy / this.zoom) * (16 / dt);
        this._touchScrollState.lastX = t.clientX;
        this._touchScrollState.lastY = t.clientY;
        this._touchScrollState.lastT = now;
        this._clampCamera();
      }
    };

    this._onTouchEnd = (e) => {
      if (e.touches.length < 2) {
        this._pinchState = null;
      }
      if (e.touches.length === 0) {
        this._touchScrollState = null;
      }
    };

    this.scrollHost.addEventListener("scroll", this._onScrollHostScroll, { passive: true });
    this.rootEl.addEventListener("wheel", this._onWheel, { passive: false });
    this.rootEl.addEventListener("touchstart", this._onTouchStart, { passive: false });
    this.rootEl.addEventListener("touchmove", this._onTouchMove, { passive: false });
    this.rootEl.addEventListener("touchend", this._onTouchEnd, { passive: true });
    this.rootEl.addEventListener("touchcancel", this._onTouchEnd, { passive: true });
    this.rootEl.addEventListener("mousedown", this._onMouseDown);
    this.rootEl.addEventListener("pointerdown", this._onPointerDown);
    this.rootEl.addEventListener("pointermove", this._onPointerMove);
    this.rootEl.addEventListener("pointerup", this._finishPointerDraw);
    this.rootEl.addEventListener("pointercancel", this._finishPointerDraw);
    this.rootEl.addEventListener("pointerleave", this._hidePenHover);
    this.rootEl.addEventListener("contextmenu", this._onContextMenu);
    window.addEventListener("mousemove", this._onMouseMove);
    window.addEventListener("mouseup", this._onMouseUp);
    this.rootEl.addEventListener("dblclick", this._onDblClick);
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);

    this._onSearchMapPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      e.stopPropagation();
      this._searchMapDragging = true;
      this._searchMapPointerId = e.pointerId;
      this._searchMapDragMoved = false;
      this._searchMapDownY = e.clientY;
      try { this.searchMapEl.setPointerCapture(e.pointerId); } catch {}
      this._updateSearchMapTooltip(e.clientY);
      this._scrubSearchMapTo(e.clientY, false);
    };
    this._onSearchMapPointerMove = (e) => {
      e.stopPropagation();
      this._updateSearchMapTooltip(e.clientY);
      if (!this._searchMapDragging || e.pointerId !== this._searchMapPointerId) return;
      if (Math.abs(e.clientY - this._searchMapDownY) > 4) {
        this._searchMapDragMoved = true;
      }
      this._scrubSearchMapTo(e.clientY, false);
    };
    this._onSearchMapPointerUp = (e) => {
      if (!this._searchMapDragging || e.pointerId !== this._searchMapPointerId) return;
      e.stopPropagation();
      try { this.searchMapEl.releasePointerCapture(e.pointerId); } catch {}
      const wasClick = !this._searchMapDragMoved;
      this._searchMapDragging = false;
      this._searchMapPointerId = null;
      if (wasClick) {
        this._scrubSearchMapTo(e.clientY, true);
      }
    };
    this._onSearchMapPointerLeave = () => {
      if (!this._searchMapDragging && this.searchMapTooltip) {
        this.searchMapTooltip.classList.add("hidden");
      }
    };
    this._onSearchMapWheel = (e) => {
      e.stopPropagation();
    };
    this.searchMapEl.addEventListener("pointerdown", this._onSearchMapPointerDown);
    this.searchMapEl.addEventListener("pointermove", this._onSearchMapPointerMove);
    this.searchMapEl.addEventListener("pointerup", this._onSearchMapPointerUp);
    this.searchMapEl.addEventListener("pointercancel", this._onSearchMapPointerUp);
    this.searchMapEl.addEventListener("pointerleave", this._onSearchMapPointerLeave);
    this.searchMapEl.addEventListener("wheel", this._onSearchMapWheel, { passive: true });
  }

  _isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
  }

  _pageAtWorld(wx, wy) {
    for (const p of this.pages) {
      if (wx >= p.x && wx <= p.x + p.w && wy >= p.y && wy <= p.y + p.h) {
        return p.pageNum;
      }
    }
    return 0;
  }

  _clampCamera() {
    if (this.pages.length === 0) return;
    const { minX, maxX, minY, maxY } = this._getCameraBounds();

    const nextX = Math.max(minX, Math.min(maxX, this.camX));
    const nextY = Math.max(minY, Math.min(maxY, this.camY));
    if (nextX !== this.camX) this.velX = 0;
    if (nextY !== this.camY) this.velY = 0;
    this.camX = nextX;
    this.camY = nextY;
    if (this.targetCamX !== null) {
      this.targetCamX = Math.max(minX, Math.min(maxX, this.targetCamX));
    }
    if (this.targetCamY !== null) {
      this.targetCamY = Math.max(minY, Math.min(maxY, this.targetCamY));
    }
  }

  _tick(now) {
    const dtSec = Math.min(0.05, Math.max(0.001, (now - this._lastTickTime) * 0.001));
    this._lastTickTime = now;
    const t0 = performance.now();
    this._pollExternalScroll();
    this._updatePhysics(dtSec);
    this._syncScrollHostFromCamera();
    this._renderFrame(now * 0.001);
    const t1 = performance.now();
    this.lastFrameMs = this.lastFrameMs * 0.85 + (t1 - t0) * 0.15;

    this.fpsFrames++;
    if (now - this.fpsLastTime >= 400) {
      this.currentFps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastTime));
      this.fpsFrames = 0;
      this.fpsLastTime = now;
      this._emitTelemetry();
    }

    this._rafId = requestAnimationFrame((t) => this._tick(t));
  }

  _updatePhysics(dtSec = 1 / 60) {
    const frameScale = dtSec * 60;

    if (this.targetZoom !== null) {
      const diff = this.targetZoom - this.zoom;
      if (Math.abs(diff) < 0.001) {
        this.zoom = this.targetZoom;
        this.targetZoom = null;
      } else {
        this.zoom += diff * (1 - Math.exp(-16 * dtSec));
      }
      this._clampCamera();
    }

    if (this.keyDirX !== 0 || this.keyDirY !== 0) {
      const maxSpeedPerFrame = ((this.keyBoost ? 2400 : 1250) / 60) / this.zoom;
      const targetVx = this.keyDirX * maxSpeedPerFrame;
      const targetVy = this.keyDirY * maxSpeedPerFrame;
      const accel = Math.min(1, 0.26 * frameScale);
      this.velX += (targetVx - this.velX) * accel;
      this.velY += (targetVy - this.velY) * accel;
    }

    if (this.targetCamX !== null || this.targetCamY !== null) {
      // Frame-rate-independent exponential smoothing for wheel & scrollToPage animations
      const followAlpha = 1 - Math.exp(-16 * dtSec);
      const settleEps = 0.25 / Math.max(0.08, this.zoom);
      let moving = false;
      if (this.targetCamX !== null) {
        const dx = this.targetCamX - this.camX;
        if (Math.abs(dx) < settleEps) {
          this.camX = this.targetCamX;
          this.targetCamX = null;
        } else {
          this.camX += dx * followAlpha;
          moving = true;
        }
      }
      if (this.targetCamY !== null) {
        const dy = this.targetCamY - this.camY;
        if (Math.abs(dy) < settleEps) {
          this.camY = this.targetCamY;
          this.targetCamY = null;
        } else {
          this.camY += dy * followAlpha;
          moving = true;
        }
      }
      if (moving) this._clampCamera();
    } else if (!this.isDragging && (Math.abs(this.velX) > 0.05 || Math.abs(this.velY) > 0.05)) {
      this.camX += this.velX * frameScale;
      this.camY += this.velY * frameScale;
      const friction = this.keyDirX !== 0 || this.keyDirY !== 0 ? 1 : Math.pow(0.88, frameScale);
      if (this.keyDirX === 0) this.velX *= Math.pow(0.86, frameScale);
      if (this.keyDirY === 0) this.velY *= Math.pow(0.86, frameScale);
      if (Math.abs(this.velX) < 0.05) this.velX = 0;
      if (Math.abs(this.velY) < 0.05) this.velY = 0;
      void friction;
      this._clampCamera();
    }
  }

  _getVisibleRange() {
    const halfW = (this.vpW / 2) / this.zoom;
    const halfH = (this.vpH / 2) / this.zoom;
    const vx0 = this.camX - halfW;
    const vx1 = this.camX + halfW;
    const vy0 = this.camY - halfH;
    const vy1 = this.camY + halfH;

    const visible = [];
    let bestPage = this.currentPage || 1;
    let bestDist = Infinity;

    for (const p of this.pages) {
      if (p.x + p.w >= vx0 && p.x <= vx1 && p.y + p.h >= vy0 && p.y <= vy1) {
        visible.push(p);
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        const d = Math.hypot(cx - this.camX, cy - this.camY);
        if (d < bestDist) {
          bestDist = d;
          bestPage = p.pageNum;
        }
      }
    }

    if (visible.length > 0 && bestPage !== this.currentPage) {
      this.currentPage = bestPage;
      this._emitState({ currentPage: bestPage });
    }

    return { visible, vx0, vx1, vy0, vy1 };
  }

  _renderFrame(timeSec) {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (this.pages.length === 0) return;

    const { visible, vx0, vx1, vy0, vy1 } = this._getVisibleRange();
    const camVec = [this.camX, this.camY, (2 * this.zoom) / this.vpW, (2 * this.zoom) / this.vpH];
    const nowMs = performance.now();

    gl.bindVertexArray(this.quadVao);

    // 1. Draw analytical GPU drop shadows
    gl.useProgram(this.shadowProg);
    gl.uniform4fv(this.shadowLoc.uCamera, camVec);
    const padPx = Math.max(8, Math.min(22, 14 * Math.min(this.zoom, 1.4)));
    const padWorld = padPx / this.zoom;
    gl.uniform1f(this.shadowLoc.uPad, padPx);
    gl.uniform1f(this.shadowLoc.uDarkBg, 1.0);

    for (const p of visible) {
      const rx = p.x - padWorld;
      const ry = p.y - padWorld * 0.72;
      const rw = p.w + padWorld * 2;
      const rh = p.h + padWorld * 2;
      gl.uniform4f(this.shadowLoc.uRect, rx, ry, rw, rh);
      gl.uniform2f(this.shadowLoc.uSize, rw * this.zoom, rh * this.zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // 2. Draw pages (texture pyramid + GPU grading shader)
    gl.useProgram(this.pageProg);
    gl.uniform4fv(this.pageLoc.uCamera, camVec);
    gl.uniform1i(this.pageLoc.uMode, this.shaderMode);
    gl.uniform1f(this.pageLoc.uSharpen, this.sharpen);
    gl.uniform1f(this.pageLoc.uTime, timeSec);
    gl.uniform1i(this.pageLoc.uTex, 0);
    gl.uniform3f(this.pageLoc.uAccent, 0.22, 0.74, 0.97);
    gl.activeTexture(gl.TEXTURE0);

    for (const p of visible) {
      p.lastUsed = nowMs;
      const texEntry = p.hiTex || p.previewTex;
      gl.uniform4f(this.pageLoc.uRect, p.x, p.y, p.w, p.h);
      gl.uniform4f(this.pageLoc.uUvRect, 0, 0, 1, 1);

      const isGridActive =
        this.layoutMode === "grid" &&
        (p.pageNum === this.hoveredPage || p.pageNum === this.currentPage);
      gl.uniform1f(
        this.pageLoc.uHighlight,
        p.pageNum === this.hoveredPage ? 1.0 : isGridActive ? 0.55 : 0.0
      );

      if (texEntry) {
        gl.bindTexture(gl.TEXTURE_2D, texEntry.tex);
        gl.uniform1i(this.pageLoc.uHasTex, 1);
        gl.uniform2f(this.pageLoc.uTexelSize, 1 / texEntry.w, 1 / texEntry.h);
        gl.uniform1f(this.pageLoc.uAlpha, 1.0);
      } else {
        gl.uniform1i(this.pageLoc.uHasTex, 0);
        gl.uniform1f(this.pageLoc.uAlpha, 1.0);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Draw high-DPI detail tile on top if available and current zoom matches
      if (p.detailTex && this.layoutMode === "stream") {
        const dt = p.detailTex;
        gl.bindTexture(gl.TEXTURE_2D, dt.tex);
        gl.uniform4f(this.pageLoc.uRect, dt.wx, dt.wy, dt.ww, dt.wh);
        gl.uniform4f(this.pageLoc.uUvRect, 0, 0, 1, 1);
        gl.uniform1i(this.pageLoc.uHasTex, 1);
        gl.uniform2f(this.pageLoc.uTexelSize, 1 / dt.w, 1 / dt.h);
        gl.uniform1f(this.pageLoc.uHighlight, 0.0);
        gl.uniform1f(this.pageLoc.uAlpha, 1.0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }

    // 3. Draw GPU search highlight boxes (always visible even before/without textLayer)
    if (this.searchHighlights.size > 0) {
      gl.useProgram(this.solidProg);
      gl.uniform4fv(this.solidLoc.uCamera, camVec);
      for (const p of visible) {
        const hits = this.searchHighlights.get(p.pageNum);
        if (!hits || hits.length === 0) continue;
        for (const h of hits) {
          if (h.active) {
            gl.uniform4f(this.solidLoc.uColor, 0.12, 0.78, 0.96, 0.36);
          } else {
            gl.uniform4f(this.solidLoc.uColor, 0.98, 0.74, 0.12, 0.28);
          }
          const rects = h.rects && h.rects.length > 0 ? h.rects : [h];
          for (const r of rects) {
            gl.uniform4f(this.solidLoc.uRect, p.x + r.x, p.y + r.y, r.w, r.h);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
          }
        }
      }
    }

    // 3b. Draw GPU-accelerated vector strokes (instanced tapered capsule SDFs)
    this._renderVectorStrokes(visible, camVec);

    gl.bindVertexArray(null);

    // 4. Sync text layer CSS transforms at 120fps with zero layout thrashing
    this._syncTextLayers(visible);

    // 5. Schedule GPU texture rasterization & LRU eviction
    this._scheduleRenders(visible, vx0, vx1, vy0, vy1);
    this._evictLruTextures(visible);

    // 6. Keep VS Code-style search overview ruler synced
    if (this.searchHighlights.size > 0) {
      this._updateSearchMap(false);
    }
  }

  _ensureStrokeGpuBuffer(stroke, isLive) {
    const gl = this.gl;
    if (isLive) {
      if (stroke._dirty) {
        const segs = buildStrokeSegments(stroke, this._predictedPoints);
        stroke._liveSegCount = segs.length / 6;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.liveStrokeVbo);
        gl.bufferData(gl.ARRAY_BUFFER, segs, gl.DYNAMIC_DRAW);
        stroke._dirty = false;
      }
      return { buf: this.liveStrokeVbo, count: stroke._liveSegCount || 0 };
    }

    if (!stroke._gpuBuf || stroke._dirty) {
      const segs = buildStrokeSegments(stroke);
      stroke._segCount = segs.length / 6;
      if (!stroke._gpuBuf) stroke._gpuBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, stroke._gpuBuf);
      gl.bufferData(gl.ARRAY_BUFFER, segs, gl.STATIC_DRAW);
      stroke._dirty = false;
    }
    return { buf: stroke._gpuBuf, count: stroke._segCount || 0 };
  }

  _drawSingleStrokeInstanced(stroke, page, camVec, aaWorld, isLive, alphaOverride) {
    const gl = this.gl;
    const { buf, count } = this._ensureStrokeGpuBuffer(stroke, isLive);
    if (count <= 0) return;

    gl.useProgram(this.strokeProg);
    gl.bindVertexArray(this.strokeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12);

    gl.uniform4fv(this.strokeLoc.uCamera, camVec);
    gl.uniform2f(this.strokeLoc.uPageOffset, page.x, page.y);
    gl.uniform1f(this.strokeLoc.uAaWorld, aaWorld);
    const rgb = stroke.rgb || (stroke.rgb = hexToRgbNorm(stroke.color));
    gl.uniform3f(this.strokeLoc.uColor, rgb[0], rgb[1], rgb[2]);
    gl.uniform1f(this.strokeLoc.uAlpha, alphaOverride ?? (stroke.tool === "highlighter" ? stroke.opacity : 1.0));

    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
  }

  _renderVectorStrokes(visible, camVec) {
    if (!this.strokesByPage && !this.activeStroke) return;
    const gl = this.gl;
    const aaWorld = 0.65 / Math.max(0.05, this.zoom * this.dpr);
    const hlAaWorld = 1.0 / Math.max(0.05, this.zoom * this.dpr);

    const highlighters = [];
    const pens = [];

    for (const p of visible) {
      const list = this.strokesByPage?.get(p.pageNum);
      if (list) {
        for (const s of list) {
          if (s.tool === "highlighter") highlighters.push({ s, p, live: false });
          else pens.push({ s, p, live: false });
        }
      }
      if (this.activeStroke && this.activeStroke.pageNum === p.pageNum) {
        if (this.activeStroke.tool === "highlighter") {
          highlighters.push({ s: this.activeStroke, p, live: true });
        } else {
          pens.push({ s: this.activeStroke, p, live: true });
        }
      }
    }

    if (highlighters.length === 0 && pens.length === 0) return;

    // 1. Translucent vector highlighters via MAX-coverage FBO + Multiply composite
    for (const item of highlighters) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.strokeFbo);
      gl.viewport(0, 0, this._fboW, this._fboH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendEquation(gl.MAX);
      gl.blendFunc(gl.ONE, gl.ONE);

      this._drawSingleStrokeInstanced(item.s, item.p, camVec, hlAaWorld, item.live, 1.0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.blendEquation(gl.FUNC_ADD);

      const useMultiply = this.shaderMode !== 1 ? 1 : 0;
      if (useMultiply) {
        gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.useProgram(this.compositeProg);
      gl.bindVertexArray(this.quadVao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.strokeTex);
      gl.uniform1i(this.compositeLoc.uTex, 0);
      gl.uniform1f(this.compositeLoc.uOpacity, item.s.opacity ?? 0.44);
      gl.uniform1i(this.compositeLoc.uMultiply, useMultiply);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Restore standard alpha blending for crisp 100% opaque vector pens
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    for (const item of pens) {
      this._drawSingleStrokeInstanced(item.s, item.p, camVec, aaWorld, item.live, 1.0);
    }
  }

  _syncTextLayers(visible) {
    const syncKey = `${this.camX.toFixed(3)}|${this.camY.toFixed(3)}|${this.zoom.toFixed(5)}|${this.layoutMode}|${this.vpW}|${this.vpH}|${visible[0]?.pageNum ?? 0}|${visible.length}`;
    if (syncKey === this._lastTextSyncKey) return;
    this._lastTextSyncKey = syncKey;
    this._renderScanDirty = true;

    if (this.layoutMode !== "stream" || this.zoom < 0.32) {
      for (const entry of this.textLayers.values()) {
        entry.wrapper.style.display = "none";
      }
      return;
    }

    const visibleSet = new Set(visible.map((p) => p.pageNum));

    for (const [pageNum, entry] of this.textLayers.entries()) {
      if (!visibleSet.has(pageNum)) {
        entry.wrapper.style.display = "none";
      }
    }

    for (const p of visible) {
      let entry = this.textLayers.get(p.pageNum);
      if (!entry) {
        const wrapper = document.createElement("div");
        wrapper.className = "text-page-wrapper";
        wrapper.style.width = `${p.w}px`;
        wrapper.style.height = `${p.h}px`;

        const textDiv = document.createElement("div");
        textDiv.className = "textLayer";
        wrapper.appendChild(textDiv);
        this.textOverlay.appendChild(wrapper);

        entry = { wrapper, textDiv, rendered: false, rendering: false };
        this.textLayers.set(p.pageNum, entry);
      }

      const sx = (p.x - this.camX) * this.zoom + this.vpW / 2;
      const sy = (p.y - this.camY) * this.zoom + this.vpH / 2;
      entry.wrapper.style.display = "block";
      entry.wrapper.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0) scale(${this.zoom})`;

      if (!entry.rendered && !entry.rendering) {
        this._populateTextLayer(p, entry);
      }
    }
  }

  async _populateTextLayer(pageSlot, entry) {
    const token = this.loadToken;
    entry.rendering = true;
    try {
      const pdfPage = pageSlot.pdfPage || (await this.doc.getPage(pageSlot.pageNum));
      if (this.loadToken !== token) return;
      pageSlot.pdfPage = pdfPage;
      const viewport = pdfPage.getViewport({ scale: 1.0 });
      pdfjsLib.setLayerDimensions(entry.textDiv, viewport);
      entry.textDiv.style.setProperty("--total-scale-factor", "1");

      let textContent = this.textCache.get(pageSlot.pageNum);
      if (!textContent) {
        textContent = await pdfPage.getTextContent();
        if (this.loadToken !== token) return;
        this.textCache.set(pageSlot.pageNum, textContent);
      }

      const tl = new pdfjsLib.TextLayer({
        textContentSource: textContent,
        container: entry.textDiv,
        viewport,
      });
      await tl.render();
      if (this.loadToken !== token) return;
      entry.rendered = true;
    } catch {} finally {
      entry.rendering = false;
    }
  }

  _applyTextLayerHighlights() {
    // Visual highlights are rendered directly by the GPU shader (solidProg)
    // so they work smoothly at any zoom level across all visible pages.
  }

  _maxBaseScaleForPage(p) {
    const maxDim = Math.min(MAX_PAGE_TEX_DIM, this.maxTexSize);
    return Math.min(maxDim / p.w, maxDim / p.h);
  }

  _desiredHiScale(p) {
    const maxBase = this._maxBaseScaleForPage(p);
    return Math.max(0.85, Math.min(maxBase, this.zoom * this.dpr));
  }

  _scheduleRenders(visible, vx0, vx1, vy0, vy1) {
    if (!this.doc) return;
    if (!this._renderScanDirty && this.activeRenders.size === 0) return;
    this._renderScanDirty = false;

    // Cancel offscreen active renders if queue is busy
    const visibleNums = new Set(visible.map((p) => p.pageNum));
    for (const [key, entry] of this.activeRenders.entries()) {
      const pNum = entry.pageNum;
      if (!visibleNums.has(pNum) && this.activeRenders.size >= MAX_CONCURRENT_RENDERS) {
        try { entry.renderTask?.cancel(); } catch {}
        this.activeRenders.delete(key);
      }
    }

    if (this.activeRenders.size >= MAX_CONCURRENT_RENDERS) return;

    const candidates = [];
    for (const p of visible) {
      const d = Math.hypot(p.x + p.w / 2 - this.camX, p.y + p.h / 2 - this.camY);
      if (!p.previewTex) {
        candidates.push({ p, kind: "preview", scale: PREVIEW_SCALE, priority: d });
      }
      if (this.layoutMode === "stream" || this.zoom >= 0.45) {
        const desired = this._desiredHiScale(p);
        const currentScale = p.hiTex ? p.hiTex.scale : 0;
        if (!p.hiTex || desired > currentScale * 1.28 || desired < currentScale * 0.55) {
          candidates.push({ p, kind: "hi", scale: desired, priority: d + 1000 });
        }
      }

      // Check if we need a super-crisp detail tile (>3072px equivalent zoom)
      const fullDesired = this.zoom * this.dpr;
      const maxBase = this._maxBaseScaleForPage(p);
      if (this.layoutMode === "stream" && fullDesired > maxBase * 1.18) {
        const ix0 = Math.max(p.x, vx0);
        const iy0 = Math.max(p.y, vy0);
        const ix1 = Math.min(p.x + p.w, vx1);
        const iy1 = Math.min(p.y + p.h, vy1);
        if (ix1 > ix0 + 8 && iy1 > iy0 + 8) {
          const dt = p.detailTex;
          const covers =
            dt &&
            Math.abs(dt.scale - fullDesired) < fullDesired * 0.12 &&
            dt.wx <= ix0 + 2 &&
            dt.wy <= iy0 + 2 &&
            dt.wx + dt.ww >= ix1 - 2 &&
            dt.wy + dt.wh >= iy1 - 2;
          if (!covers) {
            candidates.push({
              p,
              kind: "detail",
              scale: fullDesired,
              crop: { wx: ix0, wy: iy0, ww: ix1 - ix0, wh: iy1 - iy0 },
              priority: d + 2000,
            });
          }
        }
      } else if (p.detailTex) {
        this._freeDetailTex(p);
      }
    }

    // Prefetch 1 adjacent page in stream mode
    if (this.layoutMode === "stream" && visible.length > 0) {
      const lastVisible = visible[visible.length - 1].pageNum;
      const firstVisible = visible[0].pageNum;
      for (const adj of [lastVisible + 1, firstVisible - 1]) {
        if (adj >= 1 && adj <= this.numPages) {
          const ap = this.pages[adj - 1];
          if (!ap.previewTex) {
            candidates.push({ p: ap, kind: "preview", scale: PREVIEW_SCALE, priority: 5000 });
          }
        }
      }
    }

    candidates.sort((a, b) => a.priority - b.priority);

    for (const job of candidates) {
      if (this.activeRenders.size >= MAX_CONCURRENT_RENDERS) break;
      const key = `${job.p.pageNum}:${job.kind}`;
      if (this.activeRenders.has(key)) continue;
      this._runRenderJob(key, job);
    }
  }

  async _runRenderJob(key, job) {
    const token = this.loadToken;
    const { p, kind, scale, crop } = job;
    const entry = { pageNum: p.pageNum, renderTask: null };
    this.activeRenders.set(key, entry);

    try {
      const pdfPage = p.pdfPage || (await this.doc.getPage(p.pageNum));
      if (this.loadToken !== token || !this.activeRenders.has(key)) return;
      p.pdfPage = pdfPage;

      const viewport = pdfPage.getViewport({ scale });
      let canvasW, canvasH, transform;

      if (kind === "detail" && crop) {
        const localX = crop.wx - p.x;
        const localY = crop.wy - p.y;
        canvasW = Math.min(this.maxTexSize, Math.max(1, Math.round(crop.ww * scale)));
        canvasH = Math.min(this.maxTexSize, Math.max(1, Math.round(crop.wh * scale)));
        transform = [1, 0, 0, 1, -localX * scale, -localY * scale];
      } else {
        canvasW = Math.min(this.maxTexSize, Math.max(1, Math.round(viewport.width)));
        canvasH = Math.min(this.maxTexSize, Math.max(1, Math.round(viewport.height)));
        transform = null;
      }

      const offCanvas =
        typeof OffscreenCanvas !== "undefined"
          ? new OffscreenCanvas(canvasW, canvasH)
          : Object.assign(document.createElement("canvas"), { width: canvasW, height: canvasH });
      const ctx = offCanvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvasW, canvasH);

      const renderTask = pdfPage.render({
        canvasContext: ctx,
        viewport,
        transform,
      });
      entry.renderTask = renderTask;
      await renderTask.promise;

      if (this.loadToken !== token) return;

      const tex = this._uploadTexture(offCanvas, canvasW, canvasH);
      const bytes = Math.round(canvasW * canvasH * 4 * 1.33);

      if (kind === "preview") {
        if (p.previewTex) this._deleteTexObj(p.previewTex);
        p.previewTex = { tex, w: canvasW, h: canvasH, scale, bytes };
        this.vramBytes += bytes;
      } else if (kind === "hi") {
        if (p.hiTex) this._deleteTexObj(p.hiTex);
        p.hiTex = { tex, w: canvasW, h: canvasH, scale, bytes };
        this.vramBytes += bytes;
      } else if (kind === "detail" && crop) {
        if (p.detailTex) this._deleteTexObj(p.detailTex);
        p.detailTex = {
          tex,
          w: canvasW,
          h: canvasH,
          scale,
          bytes,
          wx: crop.wx,
          wy: crop.wy,
          ww: crop.ww,
          wh: crop.wh,
        };
        this.vramBytes += bytes;
      }
    } catch (err) {
      if (err?.name !== "RenderingCancelledException") {
        // Ignore transient cancellation errors
      }
    } finally {
      this.activeRenders.delete(key);
      this._renderScanDirty = true;
    }
  }

  _uploadTexture(sourceCanvas, w, h) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (this.anisoExt) {
      gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return tex;
  }

  _deleteTexObj(obj) {
    if (!obj) return;
    this.gl.deleteTexture(obj.tex);
    this.vramBytes = Math.max(0, this.vramBytes - obj.bytes);
  }

  _freeDetailTex(p) {
    if (!p.detailTex) return;
    this._deleteTexObj(p.detailTex);
    p.detailTex = null;
  }

  _evictLruTextures(visible) {
    if (this.vramBytes <= VRAM_BUDGET_BYTES) return;
    const visibleNums = new Set(visible.map((p) => p.pageNum));
    const candidates = this.pages
      .filter((p) => !visibleNums.has(p.pageNum) && (p.hiTex || p.detailTex || p.previewTex))
      .sort((a, b) => a.lastUsed - b.lastUsed);

    for (const p of candidates) {
      if (this.vramBytes <= VRAM_BUDGET_BYTES * 0.8) break;
      if (p.detailTex) {
        this._freeDetailTex(p);
      }
      if (p.hiTex) {
        this._deleteTexObj(p.hiTex);
        p.hiTex = null;
      }
      if (this.vramBytes > VRAM_BUDGET_BYTES && p.previewTex) {
        this._deleteTexObj(p.previewTex);
        p.previewTex = null;
      }
    }
  }

  _normalizeSearchQuery(str) {
    let base = String(str || "");
    if (typeof pdfjsLib.normalizeUnicode === "function") {
      base = pdfjsLib.normalizeUnicode(base);
    }
    return base
      .replace(/[\u00AD\u200B-\u200D\uFEFF]/g, "")
      .normalize("NFKC")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  _normalizeSingleChar(ch) {
    if (ch === "\u00AD" || ch === "\u200B" || ch === "\u200C" || ch === "\u200D" || ch === "\uFEFF") {
      return "";
    }
    const base = typeof pdfjsLib.normalizeUnicode === "function" ? pdfjsLib.normalizeUnicode(ch) : ch;
    return base
      .normalize("NFKC")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  _buildPageSearchIndex(pageNum, textContent) {
    let cached = this.searchIndexCache.get(pageNum);
    if (cached) return cached;

    const items = textContent?.items || [];
    const chars = [];
    const mapItem = [];
    const mapStart = [];
    const mapEnd = [];

    let lastEndsWithSpace = true;
    let prevItem = null;
    let prevEndX = 0;
    let prevY = 0;
    let prevH = 10;
    let hasText = false;

    const pushSpace = () => {
      if (!lastEndsWithSpace && chars.length > 0) {
        chars.push(" ");
        mapItem.push(-1);
        mapStart.push(0);
        mapEnd.push(0);
        lastEndsWithSpace = true;
      }
    };

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item || typeof item.str !== "string") continue;

      const str = item.str;
      if (str.length === 0) {
        if (item.hasEOL) {
          // Handle hyphenated word split across line break (e.g. "tecno-" + EOL + "logia")
          if (chars.length >= 2 && chars[chars.length - 1] === "-" && /\p{L}/u.test(chars[chars.length - 2])) {
            chars.pop();
            mapItem.pop();
            mapStart.pop();
            mapEnd.pop();
          } else {
            pushSpace();
          }
          prevItem = null;
        }
        continue;
      }

      // Insert synthetic space when two adjacent text items are visually separated on the same line
      if (prevItem && !lastEndsWithSpace && Array.isArray(item.transform) && !/^\s/.test(str)) {
        const curX = item.transform[4];
        const curY = item.transform[5];
        const curH = Math.abs(item.height || prevH || 10);
        const sameLine = Math.abs(curY - prevY) < Math.max(2, Math.min(curH, prevH) * 0.45);
        const gap = curX - prevEndX;
        if (!sameLine) {
          if (chars.length >= 2 && chars[chars.length - 1] === "-" && /\p{L}/u.test(chars[chars.length - 2])) {
            chars.pop();
            mapItem.pop();
            mapStart.pop();
            mapEnd.pop();
          } else {
            pushSpace();
          }
        } else if (gap > Math.max(1.8, Math.min(curH, prevH) * 0.22)) {
          pushSpace();
        }
      }

      for (let c = 0; c < str.length; c++) {
        const rawCh = str[c];
        if (/\s/.test(rawCh)) {
          pushSpace();
          continue;
        }
        const normPart = this._normalizeSingleChar(rawCh);
        if (!normPart) continue;
        hasText = true;
        for (let k = 0; k < normPart.length; k++) {
          const nc = normPart[k];
          if (/\s/.test(nc)) {
            pushSpace();
          } else {
            chars.push(nc);
            mapItem.push(i);
            mapStart.push(c);
            mapEnd.push(c + 1);
            lastEndsWithSpace = false;
          }
        }
      }

      if (item.hasEOL) {
        if (chars.length >= 2 && chars[chars.length - 1] === "-" && /\p{L}/u.test(chars[chars.length - 2])) {
          chars.pop();
          mapItem.pop();
          mapStart.pop();
          mapEnd.pop();
        } else {
          pushSpace();
        }
        prevItem = null;
      } else if (Array.isArray(item.transform)) {
        const itemW = item.width || 0;
        prevItem = item;
        prevEndX = item.transform[4] + itemW;
        prevY = item.transform[5];
        prevH = Math.abs(item.height || prevH || 10);
      }
    }

    cached = {
      norm: chars.join(""),
      mapItem,
      mapStart,
      mapEnd,
      hasText,
    };
    this.searchIndexCache.set(pageNum, cached);
    return cached;
  }

  _computeItemSliceRect(vp, item, rawStart, rawEnd) {
    const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
    const fontHeight = Math.hypot(tx[2], tx[3]) || Math.abs(item.height) || 10;
    const baseLen = Math.hypot(tx[0], tx[1]) || 1;
    const ux = tx[0] / baseLen;
    const uy = tx[1] / baseLen;
    const upLen = Math.hypot(tx[2], tx[3]) || 1;
    const vx = tx[2] / upLen;
    const vy = tx[3] / upLen;

    const totalLen = Math.max(1, item.str.length);
    const itemW = item.width > 0 ? item.width : Math.abs(totalLen * fontHeight * 0.5);
    const s0 = itemW * (rawStart / totalLen);
    const s1 = itemW * (rawEnd / totalLen);

    const p0x = tx[4] + ux * s0;
    const p0y = tx[5] + uy * s0;
    const p1x = tx[4] + ux * s1;
    const p1y = tx[5] + uy * s1;

    const d0 = -fontHeight * 0.22;
    const d1 = fontHeight * 0.92;
    const xs = [p0x + vx * d0, p0x + vx * d1, p1x + vx * d0, p1x + vx * d1];
    const ys = [p0y + vy * d0, p0y + vy * d1, p1y + vy * d0, p1y + vy * d1];
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return {
      x,
      y,
      w: Math.max(2, Math.max(...xs) - x),
      h: Math.max(2, Math.max(...ys) - y),
    };
  }

  /**
   * Search full document text on-demand and compute 1x world bounding boxes for GPU highlights.
   * Reconstructs page text across fragmented PDF.js items with accent/ligature normalization.
   * @param {string} query
   */
  async searchDocument(query, onProgress) {
    const clean = this._normalizeSearchQuery(query);
    if (!clean || !this.doc) {
      this.searchToken++;
      this.lastSearchHasText = true;
      this.setSearchHighlights("", new Map());
      return [];
    }

    const docToken = this.loadToken;
    const searchToken = ++this.searchToken;
    const hitsByPage = new Map();
    const flatMatches = [];
    let anyPageHasText = false;

    for (let i = 1; i <= this.numPages; i++) {
      if (this.loadToken !== docToken || this.searchToken !== searchToken) return [];
      const slot = this.pages[i - 1];
      let pdfPage;
      let textContent;
      try {
        pdfPage = slot.pdfPage || (await this.doc.getPage(i));
        if (this.loadToken !== docToken || this.searchToken !== searchToken) return [];
        slot.pdfPage = pdfPage;

        textContent = this.textCache.get(i);
        if (!textContent) {
          textContent = await pdfPage.getTextContent();
          if (this.loadToken !== docToken || this.searchToken !== searchToken) return [];
          this.textCache.set(i, textContent);
        }
      } catch (err) {
        console.warn(`[search] Falha ao extrair texto da página ${i}:`, err);
        continue;
      }

      const index = this._buildPageSearchIndex(i, textContent);
      if (index.hasText) anyPageHasText = true;
      if (!index.norm) {
        if (onProgress && i % 5 === 0) onProgress(i, this.numPages, flatMatches.length);
        continue;
      }

      let vp = null;
      const pageHits = [];
      let pos = index.norm.indexOf(clean);
      while (pos !== -1) {
        const end = pos + clean.length;
        if (!vp) vp = pdfPage.getViewport({ scale: 1.0 });

        const itemRanges = new Map();
        for (let k = pos; k < end; k++) {
          const itemIdx = index.mapItem[k];
          if (itemIdx < 0) continue;
          const rs = index.mapStart[k];
          const re = index.mapEnd[k];
          const prev = itemRanges.get(itemIdx);
          if (!prev) {
            itemRanges.set(itemIdx, { start: rs, end: re });
          } else {
            if (rs < prev.start) prev.start = rs;
            if (re > prev.end) prev.end = re;
          }
        }

        const rects = [];
        for (const [itemIdx, range] of itemRanges.entries()) {
          const item = textContent.items[itemIdx];
          if (!item || !Array.isArray(item.transform)) continue;
          rects.push(this._computeItemSliceRect(vp, item, range.start, range.end));
        }

        if (rects.length > 0) {
          const first = rects[0];
          const snippetStart = Math.max(0, pos - 24);
          const snippetEnd = Math.min(index.norm.length, end + 24);
          const hit = {
            pageNum: i,
            x: first.x,
            y: first.y,
            w: first.w,
            h: first.h,
            rects,
            snippet: index.norm.slice(snippetStart, snippetEnd).trim(),
            active: false,
          };
          pageHits.push(hit);
          flatMatches.push(hit);
        }

        pos = index.norm.indexOf(clean, pos + Math.max(1, clean.length));
      }

      if (pageHits.length > 0) {
        hitsByPage.set(i, pageHits);
      }
      if (onProgress && i % 5 === 0) {
        onProgress(i, this.numPages, flatMatches.length);
      }
    }

    if (this.loadToken !== docToken || this.searchToken !== searchToken) return [];
    this.lastSearchHasText = anyPageHasText;
    if (flatMatches.length > 0) {
      flatMatches[0].active = true;
    }
    this.setSearchHighlights(clean, hitsByPage);
    return flatMatches;
  }

  _getSearchMapBounds() {
    const minY = this.worldBounds?.minY ?? 0;
    const maxY = this.worldBounds?.maxY ?? 1;
    const totalH = Math.max(1, maxY - minY);
    const rect = this.searchMapEl.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width || this.searchMapEl.clientWidth || 24));
    const cssH = Math.max(1, Math.round(rect.height || this.searchMapEl.clientHeight || 1));
    return { minY, maxY, totalH, cssW, cssH };
  }

  _findSearchMapMatchAtY(clientY) {
    const rect = this.searchMapEl.getBoundingClientRect();
    const { minY, totalH, cssH } = this._getSearchMapBounds();
    const localY = Math.max(0, Math.min(cssH, clientY - rect.top));
    let bestHit = null;
    let bestIdx = -1;
    let bestDist = 7; // px tolerance for snapping to a match bar
    for (let i = 0; i < this._allSearchMatches.length; i++) {
      const m = this._allSearchMatches[i];
      const p = this.pages[m.pageNum - 1];
      if (!p) continue;
      const my = ((p.y + m.y + m.h * 0.5 - minY) / totalH) * cssH;
      const d = Math.abs(my - localY);
      if (d <= bestDist) {
        bestDist = d;
        bestHit = m;
        bestIdx = i;
      }
    }
    return { bestHit, bestIdx, localY, cssH, worldY: minY + (localY / cssH) * totalH };
  }

  _updateSearchMapTooltip(clientY) {
    if (!this.searchMapTooltip || this.pages.length === 0 || this.searchHighlights.size === 0) return;
    const { bestHit, localY, cssH, worldY } = this._findSearchMapMatchAtY(clientY);

    let pageNum = this.currentPage || 1;
    if (bestHit) {
      pageNum = bestHit.pageNum;
    } else {
      for (const p of this.pages) {
        if (worldY >= p.y && worldY <= p.y + p.h) {
          pageNum = p.pageNum;
          break;
        }
        if (p.y <= worldY) pageNum = p.pageNum;
      }
    }
    const pageHits = this.searchHighlights.get(pageNum);
    const count = pageHits ? pageHits.length : 0;
    const matchLabel = count === 1 ? "1 match" : `${count} matches`;
    const snippet = bestHit?.snippet ? ` — "${bestHit.snippet.slice(0, 38)}"` : "";
    this.searchMapTooltip.textContent = `Pág. ${pageNum}/${this.numPages} • ${matchLabel}${snippet}`;
    this.searchMapTooltip.classList.remove("hidden");
    const clampedTop = Math.max(12, Math.min(cssH - 12, localY));
    this.searchMapTooltip.style.top = `${clampedTop.toFixed(0)}px`;
  }

  _scrubSearchMapTo(clientY, snapToMatch) {
    if (this.pages.length === 0) return;
    const { bestHit, bestIdx, worldY } = this._findSearchMapMatchAtY(clientY);
    if (snapToMatch && bestHit) {
      if (this.callbacks.onSearchMatchSelect) {
        this.callbacks.onSearchMatchSelect(bestHit, bestIdx);
      } else {
        this.focusSearchMatch(bestHit, this._allSearchMatches);
      }
      return;
    }
    this.velX = 0;
    this.velY = 0;
    this.targetCamY = null;
    this.camY = worldY;
    this._clampCamera();
    this._syncScrollHostFromCamera(true);
    this._searchMapDirty = true;
    this._updateSearchMap(true);
  }

  _updateSearchMap(force = false) {
    if (!this.searchMapEl || !this.searchMapCanvas || this.searchHighlights.size === 0 || this.pages.length === 0) {
      return;
    }
    const { minY, totalH, cssW, cssH } = this._getSearchMapBounds();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const key = `${cssW}x${cssH}@${dpr}|${this.camY.toFixed(1)}|${this.zoom.toFixed(4)}|${this.vpH.toFixed(0)}|${totalH.toFixed(1)}|${this.numPages}|${this.layoutMode}`;
    if (!force && !this._searchMapDirty && key === this._searchMapLastKey) return;
    this._searchMapDirty = false;
    this._searchMapLastKey = key;

    const canvas = this.searchMapCanvas;
    const wantW = Math.max(1, Math.round(cssW * dpr));
    const wantH = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== wantW || canvas.height !== wantH) {
      canvas.width = wantW;
      canvas.height = wantH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // 1. Subtle alternating page bands + dividers (stream mode)
    if (this.layoutMode === "stream" && this.numPages <= 250) {
      for (let i = 0; i < this.pages.length; i++) {
        const p = this.pages[i];
        const y0 = ((p.y - minY) / totalH) * cssH;
        const h = Math.max(0.75, (p.h / totalH) * cssH);
        if (i % 2 === 1) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.08)";
          ctx.fillRect(0, y0, cssW, h);
        }
        if (i > 0 && h >= 4) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
          ctx.fillRect(2, y0 - 0.5, cssW - 4, 1);
        }
      }
    }

    // 2. Current viewport window indicator
    const halfViewH = (this.vpH / 2) / Math.max(0.05, this.zoom);
    const vy0 = ((this.camY - halfViewH - minY) / totalH) * cssH;
    const vy1 = ((this.camY + halfViewH - minY) / totalH) * cssH;
    const vh = Math.max(8, Math.min(cssH, vy1 - vy0));
    const clampedVy0 = Math.max(0, Math.min(cssH - vh, vy0));
    ctx.fillStyle = "rgba(226, 232, 240, 0.13)";
    ctx.fillRect(0, clampedVy0, cssW, vh);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, clampedVy0 + 0.5, cssW - 1, Math.max(1, vh - 1));

    // 3. Inactive search match markers (amber, layered for density)
    const activeRects = [];
    ctx.fillStyle = "rgba(251, 191, 36, 0.88)";
    for (const [pageNum, hits] of this.searchHighlights.entries()) {
      const p = this.pages[pageNum - 1];
      if (!p) continue;
      for (const h of hits) {
        const y0 = ((p.y + h.y - minY) / totalH) * cssH;
        const barH = Math.max(2.5, Math.min(8, (h.h / totalH) * cssH));
        const yDraw = Math.max(0, Math.min(cssH - barH, y0));
        if (h.active) {
          activeRects.push({ yDraw, barH: Math.max(3.5, barH) });
          continue;
        }
        ctx.fillRect(3, yDraw, Math.max(2, cssW - 6), barH);
      }
    }

    // 4. Active match marker (cyan, drawn on top)
    for (const ar of activeRects) {
      const yDraw = Math.max(0, Math.min(cssH - ar.barH, ar.yDraw));
      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      ctx.fillRect(0, Math.max(0, yDraw - 2), cssW, Math.min(cssH, ar.barH + 4));
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(1, yDraw, Math.max(2, cssW - 2), ar.barH);
    }
  }

  focusSearchMatch(match, allMatches) {
    for (const m of allMatches) m.active = false;
    if (!match) return;
    match.active = true;
    if (this.layoutMode === "grid") {
      this.setLayoutMode("stream");
    }
    const p = this.pages[match.pageNum - 1];
    if (!p) return;
    this.targetCamX = this.zoom > 1.2 ? p.x + match.x + match.w / 2 : 0;
    this.targetCamY = p.y + match.y + match.h / 2;
    this.currentPage = match.pageNum;
    this._searchMapDirty = true;
    this._updateSearchMap(true);
    this._emitState({ currentPage: match.pageNum });
  }

  _emitState(partial) {
    this.callbacks.onStateChange?.({
      currentPage: this.currentPage,
      numPages: this.numPages,
      zoom: this.zoom,
      layoutMode: this.layoutMode,
      shaderMode: this.shaderMode,
      tool: this.interactionTool,
      drawState: this.getDrawState(),
      ...partial,
    });
  }

  _emitTelemetry() {
    let texCount = 0;
    for (const p of this.pages) {
      if (p.previewTex) texCount++;
      if (p.hiTex) texCount++;
      if (p.detailTex) texCount++;
    }
    let strokeCount = 0;
    if (this.strokesByPage) {
      for (const list of this.strokesByPage.values()) strokeCount += list.length;
    }
    this.callbacks.onTelemetry?.({
      fps: this.currentFps,
      frameMs: this.lastFrameMs,
      vramMb: this.vramBytes / (1024 * 1024),
      texCount,
      strokeCount,
      activeRenders: this.activeRenders.size,
      gpuRenderer: this.gpuRenderer,
      zoom: this.zoom,
      dpr: this.dpr,
    });
  }

  destroy() {
    cancelAnimationFrame(this._rafId);
    this.resizeObserver.disconnect();
    this.scrollHost.removeEventListener("scroll", this._onScrollHostScroll);
    this.rootEl.removeEventListener("wheel", this._onWheel);
    this.rootEl.removeEventListener("touchstart", this._onTouchStart);
    this.rootEl.removeEventListener("touchmove", this._onTouchMove);
    this.rootEl.removeEventListener("touchend", this._onTouchEnd);
    this.rootEl.removeEventListener("touchcancel", this._onTouchEnd);
    this.rootEl.removeEventListener("mousedown", this._onMouseDown);
    this.rootEl.removeEventListener("pointerdown", this._onPointerDown);
    this.rootEl.removeEventListener("pointermove", this._onPointerMove);
    this.rootEl.removeEventListener("pointerup", this._finishPointerDraw);
    this.rootEl.removeEventListener("pointercancel", this._finishPointerDraw);
    this.rootEl.removeEventListener("pointerleave", this._hidePenHover);
    this.rootEl.removeEventListener("contextmenu", this._onContextMenu);
    window.removeEventListener("mousemove", this._onMouseMove);
    window.removeEventListener("mouseup", this._onMouseUp);
    this.rootEl.removeEventListener("dblclick", this._onDblClick);
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    if (this.searchMapEl) {
      this.searchMapEl.removeEventListener("pointerdown", this._onSearchMapPointerDown);
      this.searchMapEl.removeEventListener("pointermove", this._onSearchMapPointerMove);
      this.searchMapEl.removeEventListener("pointerup", this._onSearchMapPointerUp);
      this.searchMapEl.removeEventListener("pointercancel", this._onSearchMapPointerUp);
      this.searchMapEl.removeEventListener("pointerleave", this._onSearchMapPointerLeave);
      this.searchMapEl.removeEventListener("wheel", this._onSearchMapWheel);
    }
    this._cancelAllRenders();
    this._disposeTextures();
    this._disposeStrokeBuffers();
    if (this.liveStrokeVbo) this.gl.deleteBuffer(this.liveStrokeVbo);
    if (this.strokeTex) this.gl.deleteTexture(this.strokeTex);
    if (this.strokeFbo) this.gl.deleteFramebuffer(this.strokeFbo);
    if (this.loadingTask) {
      try { this.loadingTask.destroy(); } catch {}
    }
  }
}
