const MODE_OPTIONS = {
  abcde: ["A", "B", "C", "D", "E"],
  abcd: ["A", "B", "C", "D"],
  ce: ["C", "E"],
};

const OPEN_STORAGE_KEY = "pdf-viewer:answers-open";
const SHEET_STORAGE_PREFIX = "pdf-dispatcher:answers:";

function getSheetStorageKey(docUrl) {
  return `${SHEET_STORAGE_PREFIX}${docUrl}`;
}

function readLocalSheet(docUrl) {
  if (!docUrl) return null;
  try {
    const raw = localStorage.getItem(getSheetStorageKey(docUrl));
    if (!raw) return null;
    return normalizeSheet(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeLocalSheet(docUrl, s) {
  if (!docUrl) return;
  try {
    localStorage.setItem(getSheetStorageKey(docUrl), JSON.stringify(s));
  } catch {}
}

function removeLocalSheet(docUrl) {
  if (!docUrl) return;
  try {
    localStorage.removeItem(getSheetStorageKey(docUrl));
  } catch {}
}

function cloneSheet(s) {
  return normalizeSheet({
    ...s,
    responses: { ...(s?.responses || {}) },
    key: { ...(s?.key || {}) },
    responseTimestamps: { ...(s?.responseTimestamps || {}) },
    explanations: { ...(s?.explanations || {}) },
    tags: Array.isArray(s?.tags) ? s.tags.map((t) => ({ ...t })) : [],
  });
}

function hasSheetData(s) {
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

function createDefaultSheet() {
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

function normalizeExplanations(raw) {
  const out = {};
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

function normalizeSheet(raw) {
  if (!raw || typeof raw !== "object") return createDefaultSheet();
  const mode = raw.mode === "abcd" || raw.mode === "ce" || raw.mode === "abcde" ? raw.mode : "abcde";
  const startNum = Math.max(1, Math.min(1000, Math.round(Number(raw.startNum) || 1)));
  const total = Math.max(1, Math.min(300, Math.round(Number(raw.total) || 60)));
  const penaltyRaw = Number(raw.penalty);
  const penalty = Number.isFinite(penaltyRaw) ? Math.max(0, Math.min(5, penaltyRaw)) : 0;
  const responses = raw.responses && typeof raw.responses === "object" ? { ...raw.responses } : {};
  const key = raw.key && typeof raw.key === "object" ? { ...raw.key } : {};
  const responseTimestamps =
    raw.responseTimestamps && typeof raw.responseTimestamps === "object" ? { ...raw.responseTimestamps } : {};
  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .filter((t) => t && typeof t === "object" && typeof t.subject === "string" && t.subject.trim())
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
    explanations: normalizeExplanations(raw.explanations),
    tags,
    showResults: Boolean(raw.showResults),
    updatedAt: Number(raw.updatedAt) || 0,
  };
}

function getAllowedLetters(mode) {
  return MODE_OPTIONS[mode] || MODE_OPTIONS.abcde;
}

function parseAnswerKeyText(rawText, mode, startNum) {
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
    const key = {};
    let minNum = Infinity;
    let maxNum = -Infinity;
    for (const m of numberedMatches) {
      const num = parseInt(m[1], 10);
      if (num < 1 || num > 1000) continue;
      const ch = m[2].toUpperCase() === "*" ? "X" : m[2].toUpperCase();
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
  const chars = [];
  for (const tok of rawTokens) {
    if (!tokenRe.test(tok)) continue;
    for (const rawCh of tok) {
      const ch = rawCh.toUpperCase() === "*" ? "X" : rawCh.toUpperCase();
      if (allowedSet.has(ch)) chars.push(ch);
      if (chars.length >= 300) break;
    }
    if (chars.length >= 300) break;
  }

  const key = {};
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

function formatScoreNumber(n) {
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  return n.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
}

export function createAnswerSheetController({ clientId, getActiveDoc, onToggle }) {
  const panel = document.getElementById("answer-panel");
  const toggleBtn = document.getElementById("btn-answers-toggle");
  const docLabel = document.getElementById("answer-doc-label");
  const emptyEl = document.getElementById("answer-empty");
  const bodyEl = document.getElementById("answer-body");

  const selectMode = document.getElementById("answer-mode");
  const inputStart = document.getElementById("answer-start");
  const inputTotal = document.getElementById("answer-total");
  const selectPenalty = document.getElementById("answer-penalty");

  const progressFill = document.getElementById("answer-progress-fill");
  const scoreAnswered = document.getElementById("score-answered");
  const scoreStats = document.getElementById("score-stats");
  const scoreHits = document.getElementById("score-hits");
  const scoreMisses = document.getElementById("score-misses");
  const scoreBlank = document.getElementById("score-blank");
  const scoreNullified = document.getElementById("score-nullified");
  const scorePct = document.getElementById("score-pct");
  const scoreNetWrap = document.getElementById("score-net-wrap");
  const scoreNet = document.getElementById("score-net");

  const btnGradeToggle = document.getElementById("btn-answer-grade");
  const btnKeyToggle = document.getElementById("btn-answer-key-toggle");
  const btnTagsToggle = document.getElementById("btn-answer-tags-toggle");
  const btnClearResponses = document.getElementById("btn-answer-clear");

  const keyBox = document.getElementById("answer-key-box");
  const keyInput = document.getElementById("answer-key-input");
  const btnKeyApply = document.getElementById("btn-answer-key-apply");
  const btnKeyClear = document.getElementById("btn-answer-key-clear");
  const keyStatus = document.getElementById("answer-key-status");

  const tagsBox = document.getElementById("answer-tags-box");
  const tagStartInput = document.getElementById("ans-tag-start");
  const tagEndInput = document.getElementById("ans-tag-end");
  const tagSubjectInput = document.getElementById("ans-tag-subject");
  const btnTagAdd = document.getElementById("btn-ans-tag-add");
  const tagsList = document.getElementById("ans-tags-list");

  const filterBar = document.getElementById("answer-filter-bar");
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
  const expLinksList = document.getElementById("exp-links-list");
  const btnExpClose = document.getElementById("btn-exp-close");

  let expTarget = null; // q string
  let expCloseTimer = null;
  let aiExplanationsCache = new Map(); // docUrl -> Record<q, obj>

  let isOpen = false;
  try {
    isOpen = localStorage.getItem(OPEN_STORAGE_KEY) === "1";
  } catch {}

  let activeDocUrl = null;
  let activeDocTitle = "";
  let sheet = createDefaultSheet();
  let filterMode = "all"; // "all" | "wrong" | "blank"
  let pushTimer = null;
  let pendingSync = null; // { docUrl, payload }
  let fetchSeq = 0;
  let clearKeyPending = false;

  function setOpen(next, notify = true) {
    isOpen = Boolean(next);
    panel?.classList.toggle("hidden", !isOpen);
    toggleBtn?.classList.toggle("active", isOpen);
    toggleBtn?.setAttribute("aria-expanded", String(isOpen));
    try {
      localStorage.setItem(OPEN_STORAGE_KEY, isOpen ? "1" : "0");
    } catch {}
    if (isOpen && activeDocUrl) {
      loadForDoc(activeDocUrl, activeDocTitle);
    }
    if (notify && typeof onToggle === "function") {
      onToggle(isOpen);
    }
  }

  function sendSheetToServer(docUrl, payload, { keepalive = false } = {}) {
    if (!docUrl || docUrl.startsWith("local://")) return;
    const sentAt = payload.updatedAt;
    fetch(`/api/answers/${encodeURIComponent(docUrl)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sheet: payload, clientId, ...(clearKeyPending ? { clearKey: true } : {}) }),
      keepalive,
    })
      .then((res) => (res.ok ? res.json() : null))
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
      .catch((err) => console.warn("[answers] PUT falhou:", err));
  }

  function flushPendingPush(keepalive = false) {
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    if (!pendingSync) return;
    const { docUrl, payload } = pendingSync;
    pendingSync = null;
    sendSheetToServer(docUrl, payload, { keepalive });
  }

  function schedulePush(immediate = false) {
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

  function countKeysInRange() {
    const end = sheet.startNum + sheet.total - 1;
    let count = 0;
    for (let q = sheet.startNum; q <= end; q++) {
      if (sheet.key[String(q)]) count++;
    }
    return count;
  }

  function computeStats() {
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

  function formatKeyForInput() {
    const end = sheet.startNum + sheet.total - 1;
    const seq = [];
    let allPresent = true;
    for (let q = sheet.startNum; q <= end; q++) {
      const v = sheet.key[String(q)];
      if (!v) allPresent = false;
      else seq.push(v);
    }
    if (seq.length > 0 && allPresent) return seq.join("");
    if (seq.length > 0) {
      const pairs = [];
      for (let q = sheet.startNum; q <= end; q++) {
        const v = sheet.key[String(q)];
        if (v) pairs.push(`${q}-${v}`);
      }
      return pairs.join(" ");
    }
    return "";
  }

  function renderControls() {
    if (document.activeElement !== selectMode) selectMode.value = sheet.mode;
    if (document.activeElement !== inputStart) inputStart.value = String(sheet.startNum);
    if (document.activeElement !== inputTotal) inputTotal.value = String(sheet.total);
    if (keyInput && document.activeElement !== keyInput) {
      keyInput.value = formatKeyForInput();
    }

    const penaltyStr = String(sheet.penalty);
    if ([...selectPenalty.options].some((o) => o.value === penaltyStr)) {
      selectPenalty.value = penaltyStr;
    } else {
      const opt = document.createElement("option");
      opt.value = penaltyStr;
      opt.textContent = `-${penaltyStr}`;
      selectPenalty.appendChild(opt);
      selectPenalty.value = penaltyStr;
    }

    const hasKey = countKeysInRange() > 0;
    btnGradeToggle.disabled = !hasKey;
    btnGradeToggle.classList.toggle("active", hasKey && sheet.showResults);
    btnGradeToggle.textContent = sheet.showResults && hasKey ? "Ocultar" : "Corrigir";

    const isGrading = hasKey && sheet.showResults;
    filterBar.classList.toggle("hidden", !isGrading);
    for (const btn of filterBar.querySelectorAll("button[data-filter]")) {
      btn.classList.toggle("active", btn.dataset.filter === filterMode);
    }
  }

  function renderStats() {
    const st = computeStats();
    const fillPct = sheet.total > 0 ? Math.min(100, (st.answered / sheet.total) * 100) : 0;
    progressFill.style.width = `${fillPct.toFixed(1)}%`;
    scoreAnswered.textContent = `${st.answered}/${sheet.total}`;

    const isGrading = st.keyedCount > 0 && sheet.showResults;
    scoreStats.classList.toggle("hidden", !isGrading);
    if (!isGrading) return;

    scoreHits.textContent = String(st.hits);
    scoreMisses.textContent = String(st.misses);
    scoreBlank.textContent = String(st.blank);
    scorePct.textContent = `${st.pct.toFixed(1).replace(".", ",")}%`;

    const hasNullified = st.nullified > 0;
    scoreNullified.parentElement.classList.toggle("hidden", !hasNullified);
    if (hasNullified) scoreNullified.textContent = String(st.nullified);

    const showNet = sheet.penalty > 0;
    scoreNetWrap.classList.toggle("hidden", !showNet);
    if (showNet) {
      scoreNet.textContent = formatScoreNumber(st.net);
      scoreNet.title = hasNullified
        ? `Sem anuladas: ${formatScoreNumber(st.net)} | Com anuladas: ${formatScoreNumber(st.net + st.nullified)}`
        : `${st.hits} - (${st.misses} × ${formatScoreNumber(sheet.penalty)})`;
    }
  }

  function renderRows() {
    const options = getAllowedLetters(sheet.mode);
    const allowedSet = new Set(options);
    const end = sheet.startNum + sheet.total - 1;
    const isGrading = countKeysInRange() > 0 && sheet.showResults;

    const frag = document.createDocumentFragment();
    let visibleCount = 0;

    for (let q = sheet.startNum; q <= end; q++) {
      const k = String(q);
      const rawResp = sheet.responses[k];
      const resp = rawResp && allowedSet.has(rawResp) ? rawResp : null;
      const rawKey = sheet.key[k];
      const ans = rawKey && (allowedSet.has(rawKey) || rawKey === "X") ? rawKey : null;

      let status = "";
      if (isGrading && ans) {
        if (ans === "X") status = "nullified";
        else if (!resp) status = "blank";
        else if (resp === ans) status = "hit";
        else status = "miss";
      }

      if (isGrading && filterMode === "wrong" && status !== "miss") continue;
      if (isGrading && filterMode === "blank" && status !== "blank") continue;

      visibleCount++;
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
      infoBtn.title = `Explicação por IA — Questão ${q}`;
      infoBtn.setAttribute("aria-label", `Explicação por IA da questão ${q}`);
      infoBtn.textContent = "i";
      row.appendChild(infoBtn);

      if (isGrading && ans) {
        const badge = document.createElement("span");
        badge.className = `ans-badge is-${status}`;
        badge.textContent = ans === "X" ? "ANUL" : status === "hit" ? "✓" : ans;
        badge.title =
          ans === "X"
            ? "Questão anulada no gabarito"
            : status === "hit"
            ? "Acerto"
            : status === "miss"
            ? `Erro — gabarito: ${ans}`
            : `Em branco — gabarito: ${ans}`;
        row.appendChild(badge);
      }

      frag.appendChild(row);
    }

    listEl.innerHTML = "";
    if (visibleCount === 0) {
      const empty = document.createElement("div");
      empty.className = "ans-filter-empty muted";
      empty.textContent = filterMode === "wrong" ? "Nenhum erro neste filtro." : "Nenhuma questão em branco.";
      listEl.appendChild(empty);
      return;
    }
    listEl.appendChild(frag);
  }

  function renderTagsList() {
    if (!tagsList) return;
    tagsList.innerHTML = "";
    if (sheet.tags.length === 0) {
      const hint = document.createElement("div");
      hint.className = "ans-tags-empty muted";
      hint.textContent = "Nenhuma faixa de matéria definida.";
      tagsList.appendChild(hint);
      return;
    }
    for (let i = 0; i < sheet.tags.length; i++) {
      const t = sheet.tags[i];
      const chip = document.createElement("div");
      chip.className = "ans-tag-chip";
      const label = document.createElement("span");
      label.textContent = `${t.start}–${t.end}: ${t.subject}`;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "ans-tag-del";
      del.dataset.idx = String(i);
      del.title = "Remover faixa";
      del.textContent = "×";
      chip.appendChild(label);
      chip.appendChild(del);
      tagsList.appendChild(chip);
    }
  }

  function render() {
    const hasDoc = Boolean(activeDocUrl);
    emptyEl.classList.toggle("hidden", hasDoc);
    bodyEl.classList.toggle("hidden", !hasDoc);
    docLabel.textContent = hasDoc ? activeDocTitle || "Documento ativo" : "Nenhum PDF ativo";
    if (!hasDoc) return;
    renderControls();
    renderStats();
    renderTagsList();
    renderRows();
  }

  async function loadForDoc(docUrl, title = "") {
    activeDocUrl = docUrl || null;
    activeDocTitle = title || "";
    if (!activeDocUrl) {
      sheet = createDefaultSheet();
      filterMode = "all";
      render();
      return;
    }

    const localSheet =
      pendingSync?.docUrl === activeDocUrl
        ? cloneSheet(pendingSync.payload)
        : readLocalSheet(activeDocUrl);
    sheet = localSheet ? cloneSheet(localSheet) : createDefaultSheet();
    if (!sheet.showResults || countKeysInRange() === 0) {
      filterMode = "all";
    }
    if (activeDocUrl.startsWith("local://")) {
      render();
      return;
    }

    const seq = ++fetchSeq;
    render();
    try {
      const res = await fetch(`/api/answers/${encodeURIComponent(activeDocUrl)}`);
      if (!res.ok || seq !== fetchSeq) return;
      const data = await res.json();
      if (seq !== fetchSeq || activeDocUrl !== docUrl) return;
      if (pendingSync?.docUrl === docUrl) return;

      const serverSheet = data.sheet ? normalizeSheet(data.sheet) : null;
      const mappedKey = data.mappedKey || null;
      const currentLocal = readLocalSheet(docUrl);
      const localHasData = hasSheetData(currentLocal);

      if (serverSheet && (!localHasData || serverSheet.updatedAt >= (currentLocal?.updatedAt || 0))) {
        sheet = serverSheet;
        writeLocalSheet(docUrl, serverSheet);
      } else if (currentLocal && localHasData) {
        sheet = cloneSheet(currentLocal);
        if (Object.keys(sheet.key).length === 0 && serverSheet && Object.keys(serverSheet.key).length > 0) {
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

      if (!sheet.showResults || countKeysInRange() === 0) {
        filterMode = "all";
      }
      if (mappedKey && countKeysInRange() > 0) {
        const methodLabel = mappedKey.method === "tesseract-ocr" ? "OCR" : "PDF";
        keyStatus.textContent = `Gabarito oficial carregado (${methodLabel}: ${mappedKey.section}).`;
        keyStatus.className = "ans-key-status is-ok";
        btnKeyToggle.title = `Gabarito oficial carregado (${methodLabel}: ${mappedKey.section})`;
      } else {
        keyStatus.textContent = "";
        keyStatus.className = "ans-key-status";
        btnKeyToggle.title = "Cadastrar ou colar gabarito oficial";
      }
      render();
      ensureAiExplanationsLoaded(docUrl);
    } catch {
      if (seq === fetchSeq) render();
    }
  }

  function syncActiveDoc() {
    const doc = getActiveDoc();
    const nextUrl = doc?.url || null;
    const nextTitle = doc?.title || "";
    if (nextUrl === activeDocUrl) {
      if (nextTitle !== activeDocTitle) {
        activeDocTitle = nextTitle;
        docLabel.textContent = activeDocTitle || "Documento ativo";
      }
      return;
    }
    flushPendingPush(false);
    if (expTarget) closeExplanationModal();
    filterMode = "all";
    keyBox.classList.add("hidden");
    btnKeyToggle.classList.remove("active");
    tagsBox?.classList.add("hidden");
    btnTagsToggle?.classList.remove("active");
    keyInput.value = "";
    keyStatus.textContent = "";
    loadForDoc(nextUrl, nextTitle);
  }

  function handleRemoteUpdate(docKey, remoteSheet) {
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
    if (!sheet.showResults || countKeysInRange() === 0) filterMode = "all";
    render();
  }

  function onReconnect() {
    flushPendingPush(false);
    if (activeDocUrl) loadForDoc(activeDocUrl, activeDocTitle);
  }

  // Event bindings
  toggleBtn?.addEventListener("click", () => setOpen(!isOpen));

  selectMode?.addEventListener("change", () => {
    sheet.mode = selectMode.value;
    selectMode.blur();
    render();
    schedulePush(true);
  });

  inputStart?.addEventListener("change", () => {
    const val = Math.max(1, Math.min(1000, Math.round(Number(inputStart.value) || 1)));
    sheet.startNum = val;
    inputStart.value = String(val);
    render();
    schedulePush(true);
  });

  inputTotal?.addEventListener("change", () => {
    const val = Math.max(1, Math.min(300, Math.round(Number(inputTotal.value) || 60)));
    sheet.total = val;
    inputTotal.value = String(val);
    render();
    schedulePush(true);
  });

  selectPenalty?.addEventListener("change", () => {
    sheet.penalty = Math.max(0, Math.min(5, Number(selectPenalty.value) || 0));
    selectPenalty.blur();
    render();
    schedulePush(true);
  });

  btnGradeToggle?.addEventListener("click", () => {
    if (countKeysInRange() === 0) return;
    sheet.showResults = !sheet.showResults;
    if (!sheet.showResults) filterMode = "all";
    render();
    schedulePush(true);
  });

  btnKeyToggle?.addEventListener("click", () => {
    const open = keyBox.classList.toggle("hidden") === false;
    btnKeyToggle.classList.toggle("active", open);
    if (open) {
      tagsBox?.classList.add("hidden");
      btnTagsToggle?.classList.remove("active");
      if (!keyInput.value.trim()) {
        keyInput.value = formatKeyForInput();
      }
      keyInput.focus();
    }
  });

  btnTagsToggle?.addEventListener("click", () => {
    const open = tagsBox.classList.toggle("hidden") === false;
    btnTagsToggle.classList.toggle("active", open);
    if (open) {
      keyBox.classList.add("hidden");
      btnKeyToggle.classList.remove("active");
      if (!tagStartInput.value) {
        const lastEnd = sheet.tags.length > 0 ? sheet.tags[sheet.tags.length - 1].end : sheet.startNum - 1;
        const nextStart = Math.min(sheet.startNum + sheet.total - 1, Math.max(sheet.startNum, lastEnd + 1));
        tagStartInput.value = String(nextStart);
        tagEndInput.value = String(sheet.startNum + sheet.total - 1);
      }
      tagSubjectInput.focus();
    }
  });

  function addTagFromInputs() {
    const sRaw = Math.round(Number(tagStartInput.value));
    const eRaw = Math.round(Number(tagEndInput.value));
    const subject = tagSubjectInput.value.trim().slice(0, 60);
    if (!subject || !Number.isFinite(sRaw) || !Number.isFinite(eRaw)) return;
    const start = Math.max(1, Math.min(1000, Math.min(sRaw, eRaw)));
    const end = Math.max(1, Math.min(1000, Math.max(sRaw, eRaw)));
    sheet.tags = [...sheet.tags, { start, end, subject }].sort((a, b) => a.start - b.start || a.end - b.end);
    tagSubjectInput.value = "";
    const nextStart = Math.min(sheet.startNum + sheet.total - 1, end + 1);
    tagStartInput.value = String(nextStart);
    tagEndInput.value = String(sheet.startNum + sheet.total - 1);
    renderTagsList();
    schedulePush(true);
  }

  btnTagAdd?.addEventListener("click", addTagFromInputs);
  tagSubjectInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTagFromInputs();
    }
  });
  tagsList?.addEventListener("click", (e) => {
    const btn = e.target.closest(".ans-tag-del");
    if (!btn) return;
    const idx = parseInt(btn.dataset.idx, 10);
    if (Number.isNaN(idx) || idx < 0 || idx >= sheet.tags.length) return;
    sheet.tags = sheet.tags.filter((_, i) => i !== idx);
    renderTagsList();
    schedulePush(true);
  });

  btnKeyApply?.addEventListener("click", () => {
    const parsed = parseAnswerKeyText(keyInput.value, sheet.mode, sheet.startNum);
    if (parsed.count === 0) {
      keyStatus.textContent = "Nenhum item válido encontrado.";
      keyStatus.className = "ans-key-status is-error";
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
    filterMode = "all";
    keyStatus.textContent = `${parsed.count} item(ns) aplicados (${parsed.minNum}–${parsed.maxNum}).`;
    keyStatus.className = "ans-key-status is-ok";
    render();
    schedulePush(true);
  });

  btnKeyClear?.addEventListener("click", () => {
    if (Object.keys(sheet.key).length === 0) return;
    if (!confirm("Limpar o gabarito oficial deste PDF?")) return;
    sheet.key = {};
    sheet.showResults = false;
    filterMode = "all";
    keyInput.value = "";
    keyStatus.textContent = "Gabarito removido.";
    keyStatus.className = "ans-key-status";
    clearKeyPending = true;
    render();
    schedulePush(true);
    clearKeyPending = false;
  });

  btnClearResponses?.addEventListener("click", () => {
    if (Object.keys(sheet.responses).length === 0) return;
    if (!confirm("Limpar todas as suas respostas marcadas neste PDF?")) return;
    sheet.responses = {};
    sheet.responseTimestamps = {};
    filterMode = "all";
    render();
    schedulePush(true);
  });

  filterBar?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    filterMode = btn.dataset.filter;
    renderControls();
    renderRows();
  });

  async function ensureAiExplanationsLoaded(docUrl) {
    if (!docUrl || docUrl.startsWith("local://")) return {};
    if (aiExplanationsCache.has(docUrl)) return aiExplanationsCache.get(docUrl);
    try {
      const res = await fetch(`/api/explanations/${encodeURIComponent(docUrl)}`);
      if (!res.ok) return {};
      const data = await res.json();
      const items = data && typeof data.items === "object" && data.items ? data.items : {};
      aiExplanationsCache.set(docUrl, items);
      if (activeDocUrl === docUrl) renderRows();
      return items;
    } catch {
      return {};
    }
  }

  function isExplanationOpen() {
    return Boolean(expTarget && expModal && !expModal.classList.contains("hidden"));
  }

  function populateExplanationModal(q, item) {
    const resp = sheet.responses[q] || null;
    const ans = sheet.key[q] || null;
    const hasKey = countKeysInRange() > 0;
    const isGrading = hasKey && sheet.showResults;
    const keyHidden = hasKey && !sheet.showResults;

    expTitle.textContent = `Questão ${String(q).padStart(2, "0")}`;
    expSub.textContent = activeDocTitle || "Documento ativo";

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

    const ctxParts = [];
    ctxParts.push(`<span>Sua marcação: <strong>${resp || "Em branco"}</strong></span>`);
    if (isGrading && ans) {
      ctxParts.push(`<span>Gabarito oficial: <strong>${ans === "X" ? "Anulada" : ans}</strong></span>`);
    } else if (keyHidden) {
      ctxParts.push(`<span>Gabarito oficial: <strong>Oculto</strong></span>`);
    }
    if (item?.subject) {
      ctxParts.push(`<span>Tema: <strong>${item.subject}</strong></span>`);
    }
    expContext.innerHTML = ctxParts.join("");

    if (item?.snippet) {
      expSnippet.textContent = item.snippet;
      expSnippetWrap?.classList.remove("hidden");
    } else {
      expSnippetWrap?.classList.add("hidden");
    }

    if (isGrading && item?.correctOptionText && ans && ans !== "X") {
      expCorrectText.textContent = `${ans}) ${item.correctOptionText}`;
      expCorrectWrap?.classList.remove("hidden");
    } else {
      expCorrectWrap?.classList.add("hidden");
    }

    if (keyHidden) {
      expExplanationText.textContent =
        "O gabarito oficial fica oculto por padrão. Clique em \"Corrigir\" no painel Respostas para revelar a resposta certa e a explicação por IA.";
    } else {
      expExplanationText.textContent = item?.explanation
        ? item.explanation
        : "Explicação por IA ainda não sincronizada para esta questão. Execute a skill \"sincronizar respostas dos pdfs\" (bun run sync:explanations).";
    }

    const links = Array.isArray(item?.links) ? item.links : [];
    expLinksList.innerHTML = "";
    if (!keyHidden && links.length > 0) {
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

  async function openExplanationModal(q) {
    if (!expModal) return;
    if (expCloseTimer) {
      clearTimeout(expCloseTimer);
      expCloseTimer = null;
    }
    expTarget = q;
    const cachedDoc = activeDocUrl ? aiExplanationsCache.get(activeDocUrl) : null;
    populateExplanationModal(q, cachedDoc?.[q] || null);

    expModal.classList.remove("hidden");
    requestAnimationFrame(() => {
      expModal.classList.add("is-open");
    });

    if (activeDocUrl && !cachedDoc) {
      expExplanationText.textContent = "Carregando explicação por IA...";
      const items = await ensureAiExplanationsLoaded(activeDocUrl);
      if (expTarget === q) {
        populateExplanationModal(q, items?.[q] || null);
      }
    }
  }

  function closeExplanationModal() {
    if (!expModal || !expTarget) return;
    expModal.classList.remove("is-open");
    expTarget = null;
    if (expCloseTimer) clearTimeout(expCloseTimer);
    expCloseTimer = setTimeout(() => {
      expCloseTimer = null;
      if (!expTarget) expModal.classList.add("hidden");
    }, 220);
  }

  btnExpClose?.addEventListener("click", closeExplanationModal);
  expModal?.addEventListener("click", (e) => {
    if (e.target === expModal) closeExplanationModal();
  });

  listEl?.addEventListener("click", (e) => {
    const infoBtn = e.target.closest(".ans-info-btn");
    if (infoBtn) {
      e.stopPropagation();
      const q = infoBtn.dataset.q;
      if (q) openExplanationModal(q);
      return;
    }

    const bubble = e.target.closest(".ans-bubble");
    if (!bubble) return;
    const row = bubble.closest(".ans-row");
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
    syncActiveDoc,
    handleRemoteUpdate,
    onReconnect,
    isExplanationOpen,
    closeExplanationModal,
    flushPendingPush: () => flushPendingPush(true),
    clearIfMatches(docUrl) {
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
