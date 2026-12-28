import { fuzzyMatch } from "/fuzzy-search.js?v=1";

const STATUS_META = {
  hit: { label: "Acertos", short: "Acerto", color: "#34d399" },
  miss: { label: "Erros", short: "Erro", color: "#fb7185" },
  blank: { label: "Em branco", short: "Branco", color: "#94a3b8" },
  nullified: { label: "Anuladas", short: "Anulada", color: "#fbbf24" },
  ungraded: { label: "Sem gabarito", short: "S/ gab.", color: "#60a5fa" },
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtNum(n) {
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  return n.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
}

function fmtPct(n) {
  return `${n.toFixed(1).replace(".", ",")}%`;
}

function fmtDateShort(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

function fmtDateFull(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function weekKey(ts) {
  const d = new Date(ts);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day; // Monday start
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff);
  return dayKey(mon.getTime());
}

function labelFromKey(key, gran) {
  const [y, m, d] = key.split("-");
  return gran === "week" ? `Sem. ${d}/${m}` : `${d}/${m}`;
}

function pctColor(pct, gradable) {
  if (!gradable) return "#64748b";
  if (pct >= 75) return "#34d399";
  if (pct >= 50) return "#fbbf24";
  return "#fb7185";
}

function aggregateGroup(rows, keyFn) {
  const map = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    let g = map.get(k);
    if (!g) {
      g = { key: k, total: 0, answered: 0, hits: 0, misses: 0, blank: 0, nullified: 0, ungraded: 0, net: 0 };
      map.set(k, g);
    }
    g.total++;
    if (r.response) g.answered++;
    if (r.status === "hit") g.hits++;
    else if (r.status === "miss") g.misses++;
    else if (r.status === "blank") g.blank++;
    else if (r.status === "nullified") g.nullified++;
    else g.ungraded++;
    g.net += r.netValue || 0;
  }
  const out = [];
  for (const g of map.values()) {
    g.gradable = g.hits + g.misses + g.blank;
    g.pct = g.gradable > 0 ? (g.hits / g.gradable) * 100 : 0;
    out.push(g);
  }
  return out;
}

function csvCell(v) {
  const s = String(v ?? "");
  if (/[",\n\r;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createBiDashboardController({ onOpenDoc }) {
  const modal = document.getElementById("bi-modal");
  const btnOpen = document.getElementById("btn-bi-toggle");
  const btnClose = document.getElementById("btn-bi-close");
  const btnRefresh = document.getElementById("btn-bi-refresh");
  const btnClearFilters = document.getElementById("btn-bi-clear-filters");
  const btnExportCsv = document.getElementById("btn-bi-export-csv");
  const btnExportJson = document.getElementById("btn-bi-export-json");

  const filterCountBadge = document.getElementById("bi-filter-count");
  const activeChipsEl = document.getElementById("bi-active-chips");
  const subtitleEl = document.getElementById("bi-subtitle");
  const emptyEl = document.getElementById("bi-empty");
  const contentEl = document.getElementById("bi-content");
  const tooltipEl = document.getElementById("bi-tooltip");

  // Slicers
  const selBanca = document.getElementById("bi-filter-banca");
  const selYear = document.getElementById("bi-filter-year");
  const selExam = document.getElementById("bi-filter-exam");
  const selSubject = document.getElementById("bi-filter-subject");
  const selStatus = document.getElementById("bi-filter-status");
  const selPeriod = document.getElementById("bi-filter-period");
  const selDoc = document.getElementById("bi-filter-doc");
  const inpSearch = document.getElementById("bi-filter-search");

  // KPIs
  const kpiAnswered = document.getElementById("bi-kpi-answered");
  const kpiAnsweredSub = document.getElementById("bi-kpi-answered-sub");
  const kpiHits = document.getElementById("bi-kpi-hits");
  const kpiHitsSub = document.getElementById("bi-kpi-hits-sub");
  const kpiMisses = document.getElementById("bi-kpi-misses");
  const kpiMissesSub = document.getElementById("bi-kpi-misses-sub");
  const kpiBlank = document.getElementById("bi-kpi-blank");
  const kpiBlankSub = document.getElementById("bi-kpi-blank-sub");
  const kpiPct = document.getElementById("bi-kpi-pct");
  const kpiPctSub = document.getElementById("bi-kpi-pct-sub");
  const kpiNet = document.getElementById("bi-kpi-net");
  const kpiNetSub = document.getElementById("bi-kpi-net-sub");

  // Charts
  const timelineChartEl = document.getElementById("bi-chart-timeline");
  const donutChartEl = document.getElementById("bi-chart-donut");
  const donutLegendEl = document.getElementById("bi-donut-legend");
  const bancaChartEl = document.getElementById("bi-chart-banca");
  const subjectChartEl = document.getElementById("bi-chart-subject");
  const examChartEl = document.getElementById("bi-chart-exam");

  const timelineGranWrap = document.getElementById("bi-timeline-gran");
  const subjectSortWrap = document.getElementById("bi-subject-sort");
  const examDimWrap = document.getElementById("bi-exam-dim");

  // Table
  const tableTabsWrap = document.getElementById("bi-table-tabs");
  const tableContainer = document.getElementById("bi-table-container");
  const tableFooter = document.getElementById("bi-table-footer");

  let isOpen = false;
  let data = { generatedAt: 0, items: [], sheets: [], facets: { bancas: [], years: [], exams: [], subjects: [], docs: [] } };
  let filters = defaultFilters();
  let timelineGran = "day"; // "day" | "week"
  let subjectSort = "pct";  // "pct" | "volume"
  let examDim = "exam";     // "exam" | "year" | "doc"
  let tableTab = "sheets";  // "sheets" | "questions"
  let sheetSort = { col: "updatedAt", dir: -1 };
  let qSort = { col: "ts", dir: -1 };
  let qLimit = 100;
  let refreshTimer = null;

  function defaultFilters() {
    return {
      banca: "",
      year: "",
      exam: "",
      subject: "",
      status: "",
      period: "all",
      docKey: "",
      search: "",
    };
  }

  function showTooltip(ev, html) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.classList.remove("hidden");
    const pad = 14;
    const rect = modal.getBoundingClientRect();
    const x = ev.clientX - rect.left + pad;
    const y = ev.clientY - rect.top + pad;
    tooltipEl.style.left = `${Math.min(x, rect.width - tooltipEl.offsetWidth - 12)}px`;
    tooltipEl.style.top = `${Math.max(8, Math.min(y, rect.height - tooltipEl.offsetHeight - 12))}px`;
  }

  function hideTooltip() {
    tooltipEl?.classList.add("hidden");
  }

  function bindTooltip(el, html) {
    el.addEventListener("pointerenter", (ev) => showTooltip(ev, html));
    el.addEventListener("pointermove", (ev) => showTooltip(ev, html));
    el.addEventListener("pointerleave", hideTooltip);
  }

  function toggleFilter(key, val) {
    filters[key] = filters[key] === val ? "" : val;
    qLimit = 100;
    syncSlicersUi();
    render();
  }

  function activeFilterEntries() {
    const out = [];
    if (filters.banca) out.push(["banca", `Banca: ${filters.banca}`]);
    if (filters.year) out.push(["year", `Ano: ${filters.year}`]);
    if (filters.exam) out.push(["exam", `Concurso: ${filters.exam}`]);
    if (filters.subject) out.push(["subject", `Matéria: ${filters.subject}`]);
    if (filters.status) out.push(["status", `Status: ${STATUS_META[filters.status]?.label || filters.status}`]);
    if (filters.period !== "all") out.push(["period", `Período: ${filters.period}d`]);
    if (filters.docKey) {
      const doc = data.facets.docs.find((d) => d.docKey === filters.docKey);
      out.push(["docKey", `Prova: ${doc?.title || "PDF"}`]);
    }
    if (filters.search.trim()) out.push(["search", `Busca: "${filters.search.trim()}"`]);
    return out;
  }

  function populateSelect(sel, values, allLabel, currentVal, labelFn = (v) => v) {
    if (!sel) return;
    const prev = currentVal;
    sel.innerHTML = "";
    const optAll = document.createElement("option");
    optAll.value = "";
    optAll.textContent = allLabel;
    sel.appendChild(optAll);
    for (const v of values) {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = labelFn(v);
      sel.appendChild(opt);
    }
    sel.value = values.includes(prev) ? prev : "";
  }

  function syncSlicersUi() {
    populateSelect(selBanca, data.facets.bancas, "Todas bancas", filters.banca);
    populateSelect(selYear, data.facets.years, "Todos anos", filters.year);
    populateSelect(selExam, data.facets.exams, "Todos concursos", filters.exam);
    populateSelect(selSubject, data.facets.subjects, "Todas matérias", filters.subject);
    populateSelect(
      selDoc,
      data.facets.docs.map((d) => d.docKey),
      "Todas provas",
      filters.docKey,
      (docKey) => data.facets.docs.find((d) => d.docKey === docKey)?.title || docKey
    );
    if (selStatus) selStatus.value = filters.status;
    if (selPeriod) selPeriod.value = filters.period;
    if (inpSearch && document.activeElement !== inpSearch) inpSearch.value = filters.search;

    const entries = activeFilterEntries();
    if (filterCountBadge) {
      filterCountBadge.textContent = String(entries.length);
      filterCountBadge.classList.toggle("hidden", entries.length === 0);
    }
    if (btnClearFilters) btnClearFilters.disabled = entries.length === 0;

    if (activeChipsEl) {
      activeChipsEl.innerHTML = "";
      activeChipsEl.classList.toggle("hidden", entries.length === 0);
      for (const [k, label] of entries) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "bi-active-chip";
        chip.innerHTML = `${escapeHtml(label)} <span>×</span>`;
        chip.addEventListener("click", () => {
          filters[k] = k === "period" ? "all" : "";
          qLimit = 100;
          syncSlicersUi();
          render();
        });
        activeChipsEl.appendChild(chip);
      }
    }
  }

  function getFilteredItems() {
    const q = filters.search.trim().toLowerCase();
    const minTs = filters.period === "all" ? 0 : Date.now() - Number(filters.period) * 86400_000;
    return data.items.filter((it) => {
      if (filters.banca && it.banca !== filters.banca) return false;
      if (filters.year && it.year !== filters.year) return false;
      if (filters.exam && it.exam !== filters.exam) return false;
      if (filters.subject && it.subject !== filters.subject) return false;
      if (filters.status && it.status !== filters.status) return false;
      if (filters.docKey && it.docKey !== filters.docKey) return false;
      if (minTs > 0 && (!it.ts || it.ts < minTs)) return false;
      if (q) {
        const hay = `${it.title} ${it.exam} ${it.banca} ${it.year} ${it.subject} ${it.folder}`;
        if (!fuzzyMatch(hay, q)) return false;
      }
      return true;
    });
  }

  function renderKpis(rows) {
    let answered = 0;
    let hits = 0;
    let misses = 0;
    let blank = 0;
    let nullified = 0;
    let ungraded = 0;
    let net = 0;
    const docs = new Set();

    for (const r of rows) {
      docs.add(r.docKey);
      if (r.response) answered++;
      if (r.status === "hit") hits++;
      else if (r.status === "miss") misses++;
      else if (r.status === "blank") blank++;
      else if (r.status === "nullified") nullified++;
      else ungraded++;
      net += r.netValue || 0;
    }

    const gradable = hits + misses + blank;
    const pct = gradable > 0 ? (hits / gradable) * 100 : 0;
    const hitOverAns = hits + misses > 0 ? (hits / (hits + misses)) * 100 : 0;

    kpiAnswered.textContent = String(answered);
    kpiAnsweredSub.textContent = `${docs.size} prova${docs.size === 1 ? "" : "s"} • ${rows.length} reg.`;

    kpiHits.textContent = String(hits);
    kpiHitsSub.textContent = hits + misses > 0 ? `${fmtPct(hitOverAns)} das resp. corr.` : "sem correção";

    kpiMisses.textContent = String(misses);
    kpiMissesSub.textContent = gradable > 0 ? `${fmtPct((misses / gradable) * 100)} do gabarito` : "—";

    kpiBlank.textContent = String(blank);
    kpiBlankSub.textContent = nullified > 0 ? `+ ${nullified} anulada${nullified === 1 ? "" : "s"}` : "não marcadas";

    kpiPct.textContent = gradable > 0 ? fmtPct(pct) : "—";
    kpiPct.style.color = gradable > 0 ? pctColor(pct, true) : "";
    kpiPctSub.textContent = ungraded > 0 ? `${gradable} corrig. (${ungraded} s/ gab.)` : `sobre ${gradable} corrig.`;

    kpiNet.textContent = gradable > 0 ? fmtNum(net) : "—";
    kpiNetSub.textContent = "acertos − (erros × penal.)";
  }

  function renderTimeline(rows) {
    timelineChartEl.innerHTML = "";
    const withTs = rows.filter((r) => r.ts > 0);
    if (withTs.length === 0) {
      timelineChartEl.innerHTML = `<div class="bi-chart-empty muted">Sem registros com data para o filtro atual.</div>`;
      return;
    }

    const bucketMap = new Map();
    for (const r of withTs) {
      const k = timelineGran === "week" ? weekKey(r.ts) : dayKey(r.ts);
      let b = bucketMap.get(k);
      if (!b) {
        b = { key: k, label: labelFromKey(k, timelineGran), total: 0, answered: 0, hits: 0, misses: 0, blank: 0 };
        bucketMap.set(k, b);
      }
      b.total++;
      if (r.response) b.answered++;
      if (r.status === "hit") b.hits++;
      else if (r.status === "miss") b.misses++;
      else if (r.status === "blank") b.blank++;
    }
    const buckets = [...bucketMap.values()].sort((a, b) => a.key.localeCompare(b.key));
    for (const b of buckets) {
      b.gradable = b.hits + b.misses + b.blank;
      b.pct = b.gradable > 0 ? (b.hits / b.gradable) * 100 : null;
    }

    const W = 900;
    const H = 220;
    const padL = 38;
    const padR = 40;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVol = Math.max(1, ...buckets.map((b) => Math.max(b.answered, b.total)));

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("class", "bi-svg-timeline");

    // Horizontal grid lines (0%, 25%, 50%, 75%, 100%)
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", String(padL));
      line.setAttribute("x2", String(W - padR));
      line.setAttribute("y1", String(y));
      line.setAttribute("y2", String(y));
      line.setAttribute("stroke", "rgba(148,163,184,0.14)");
      line.setAttribute("stroke-dasharray", i === 4 ? "none" : "3 4");
      svg.appendChild(line);

      const lblRight = document.createElementNS(svgNS, "text");
      lblRight.setAttribute("x", String(W - padR + 6));
      lblRight.setAttribute("y", String(y + 3));
      lblRight.setAttribute("fill", "#64748b");
      lblRight.setAttribute("font-size", "10");
      lblRight.textContent = `${100 - i * 25}%`;
      svg.appendChild(lblRight);

      const volTick = Math.round((maxVol * (4 - i)) / 4);
      const lblLeft = document.createElementNS(svgNS, "text");
      lblLeft.setAttribute("x", String(padL - 6));
      lblLeft.setAttribute("y", String(y + 3));
      lblLeft.setAttribute("text-anchor", "end");
      lblLeft.setAttribute("fill", "#64748b");
      lblLeft.setAttribute("font-size", "10");
      lblLeft.textContent = String(volTick);
      svg.appendChild(lblLeft);
    }

    const step = plotW / Math.max(1, buckets.length);
    const barW = Math.max(6, Math.min(34, step * 0.56));
    const linePts = [];

    buckets.forEach((b, idx) => {
      const cx = padL + step * idx + step / 2;
      const val = b.answered || b.total;
      const bh = (val / maxVol) * plotH;
      const by = padT + plotH - bh;

      const rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", String(cx - barW / 2));
      rect.setAttribute("y", String(by));
      rect.setAttribute("width", String(barW));
      rect.setAttribute("height", String(Math.max(2, bh)));
      rect.setAttribute("rx", "4");
      rect.setAttribute("fill", "rgba(56,189,248,0.45)");
      rect.setAttribute("class", "bi-bar-rect");
      svg.appendChild(rect);

      // Hits sub-bar overlay
      if (b.hits > 0) {
        const hh = (b.hits / maxVol) * plotH;
        const hRect = document.createElementNS(svgNS, "rect");
        hRect.setAttribute("x", String(cx - barW / 2));
        hRect.setAttribute("y", String(padT + plotH - hh));
        hRect.setAttribute("width", String(barW));
        hRect.setAttribute("height", String(Math.max(2, hh)));
        hRect.setAttribute("rx", "4");
        hRect.setAttribute("fill", "rgba(52,211,153,0.72)");
        hRect.style.pointerEvents = "none";
        svg.appendChild(hRect);
      }

      if (b.pct !== null) {
        const py = padT + plotH - (b.pct / 100) * plotH;
        linePts.push({ x: cx, y: py, b });
      }

      // X axis label (skip if too crowded)
      const labelStep = Math.ceil(buckets.length / 12);
      if (idx % labelStep === 0 || idx === buckets.length - 1) {
        const lbl = document.createElementNS(svgNS, "text");
        lbl.setAttribute("x", String(cx));
        lbl.setAttribute("y", String(H - 12));
        lbl.setAttribute("text-anchor", "middle");
        lbl.setAttribute("fill", "#8b98ae");
        lbl.setAttribute("font-size", "10");
        lbl.textContent = b.label;
        svg.appendChild(lbl);
      }

      const hitZone = document.createElementNS(svgNS, "rect");
      hitZone.setAttribute("x", String(padL + step * idx));
      hitZone.setAttribute("y", String(padT));
      hitZone.setAttribute("width", String(step));
      hitZone.setAttribute("height", String(plotH));
      hitZone.setAttribute("fill", "transparent");
      bindTooltip(
        hitZone,
        `<strong>${escapeHtml(b.label)}</strong><br>` +
          `Respondidas: <b>${b.answered}</b> (reg: ${b.total})<br>` +
          `Acertos: <b style="color:#34d399">${b.hits}</b> • Erros: <b style="color:#fb7185">${b.misses}</b>` +
          (b.pct !== null ? `<br>Taxa: <b style="color:#7dd3fc">${fmtPct(b.pct)}</b>` : "")
      );
      svg.appendChild(hitZone);
    });

    if (linePts.length > 1) {
      const d = linePts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "#a78bfa");
      path.setAttribute("stroke-width", "2.4");
      path.setAttribute("stroke-linejoin", "round");
      path.setAttribute("stroke-linecap", "round");
      path.style.pointerEvents = "none";
      svg.appendChild(path);
    }

    for (const p of linePts) {
      const dot = document.createElementNS(svgNS, "circle");
      dot.setAttribute("cx", p.x.toFixed(1));
      dot.setAttribute("cy", p.y.toFixed(1));
      dot.setAttribute("r", "4");
      dot.setAttribute("fill", "#0f141d");
      dot.setAttribute("stroke", "#a78bfa");
      dot.setAttribute("stroke-width", "2");
      dot.style.pointerEvents = "none";
      svg.appendChild(dot);
    }

    timelineChartEl.appendChild(svg);
  }

  function renderDonut(rows) {
    donutChartEl.innerHTML = "";
    donutLegendEl.innerHTML = "";
    const counts = { hit: 0, miss: 0, blank: 0, nullified: 0, ungraded: 0 };
    for (const r of rows) counts[r.status] = (counts[r.status] || 0) + 1;
    const total = rows.length;
    if (total === 0) {
      donutChartEl.innerHTML = `<div class="bi-chart-empty muted">Sem dados</div>`;
      return;
    }

    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const r = 64;
    const strokeW = 24;
    const circ = 2 * Math.PI * r;
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("class", "bi-svg-donut");

    let offset = 0;
    const order = ["hit", "miss", "blank", "nullified", "ungraded"];
    for (const st of order) {
      const val = counts[st];
      if (!val) continue;
      const frac = val / total;
      const dash = frac * circ;
      const meta = STATUS_META[st];

      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", String(cx));
      circle.setAttribute("cy", String(cy));
      circle.setAttribute("r", String(r));
      circle.setAttribute("fill", "none");
      circle.setAttribute("stroke", meta.color);
      circle.setAttribute("stroke-width", String(strokeW));
      circle.setAttribute("stroke-dasharray", `${dash.toFixed(2)} ${circ.toFixed(2)}`);
      circle.setAttribute("stroke-dashoffset", String((-offset).toFixed(2)));
      circle.setAttribute("transform", `rotate(-90 ${cx} ${cy})`);
      circle.setAttribute("class", `bi-donut-slice${filters.status === st ? " is-active" : ""}`);
      circle.style.opacity = filters.status && filters.status !== st ? "0.3" : "1";
      bindTooltip(circle, `<strong>${meta.label}</strong>: ${val} (${fmtPct(frac * 100)})<br><span class="muted">Clique para filtrar</span>`);
      circle.addEventListener("click", () => toggleFilter("status", st));
      svg.appendChild(circle);
      offset += dash;

      const leg = document.createElement("button");
      leg.type = "button";
      leg.className = `bi-legend-item${filters.status === st ? " active" : ""}`;
      leg.innerHTML = `<span class="bi-legend-dot" style="background:${meta.color}"></span><span class="bi-legend-label">${meta.label}</span><strong>${val}</strong><span class="muted">${fmtPct(frac * 100)}</span>`;
      leg.addEventListener("click", () => toggleFilter("status", st));
      donutLegendEl.appendChild(leg);
    }

    const gradable = counts.hit + counts.miss + counts.blank;
    const centerVal = gradable > 0 ? fmtPct((counts.hit / gradable) * 100) : String(total);
    const centerSub = gradable > 0 ? "acerto" : "itens";

    const t1 = document.createElementNS(svgNS, "text");
    t1.setAttribute("x", String(cx));
    t1.setAttribute("y", String(cy + 2));
    t1.setAttribute("text-anchor", "middle");
    t1.setAttribute("fill", "#e7ecf5");
    t1.setAttribute("font-size", "22");
    t1.setAttribute("font-weight", "700");
    t1.textContent = centerVal;
    svg.appendChild(t1);

    const t2 = document.createElementNS(svgNS, "text");
    t2.setAttribute("x", String(cx));
    t2.setAttribute("y", String(cy + 19));
    t2.setAttribute("text-anchor", "middle");
    t2.setAttribute("fill", "#8b98ae");
    t2.setAttribute("font-size", "10.5");
    t2.textContent = centerSub;
    svg.appendChild(t2);

    donutChartEl.appendChild(svg);
  }

  function renderHorizontalBars(container, groups, { filterKey, activeVal, maxRows = 12, labelFn = (g) => g.key, emptyText = "Sem dados" }) {
    container.innerHTML = "";
    if (groups.length === 0) {
      container.innerHTML = `<div class="bi-chart-empty muted">${escapeHtml(emptyText)}</div>`;
      return;
    }

    const shown = groups.slice(0, maxRows);
    const frag = document.createDocumentFragment();
    for (const g of shown) {
      const row = document.createElement("button");
      row.type = "button";
      const isSelected = Boolean(activeVal && activeVal === g.key);
      const dimmed = Boolean(activeVal && activeVal !== g.key);
      row.className = `bi-hbar-row${isSelected ? " active" : ""}${dimmed ? " dimmed" : ""}`;

      const lbl = labelFn(g);
      const col = pctColor(g.pct, g.gradable);
      const barPct = g.gradable > 0 ? Math.max(2, g.pct) : 0;
      const rightTxt = g.gradable > 0 ? `${fmtPct(g.pct)} (${g.hits}/${g.gradable})` : `${g.answered} resp.`;

      row.innerHTML = `
        <div class="bi-hbar-top">
          <span class="bi-hbar-label" title="${escapeHtml(lbl)}">${escapeHtml(lbl)}</span>
          <span class="bi-hbar-val" style="color:${g.gradable > 0 ? col : "#94a3b8"}">${escapeHtml(rightTxt)}</span>
        </div>
        <div class="bi-hbar-track">
          <div class="bi-hbar-fill" style="width:${barPct.toFixed(1)}%;background:${col}"></div>
        </div>
      `;
      bindTooltip(
        row,
        `<strong>${escapeHtml(lbl)}</strong><br>` +
          `Acertos: <b style="color:#34d399">${g.hits}</b> • Erros: <b style="color:#fb7185">${g.misses}</b> • Branco: <b>${g.blank}</b><br>` +
          `Respondidas: <b>${g.answered}</b> • Líquida: <b>${fmtNum(g.net)}</b><br>` +
          `<span class="muted">Clique para filtrar</span>`
      );
      row.addEventListener("click", () => toggleFilter(filterKey, g.key));
      frag.appendChild(row);
    }
    container.appendChild(frag);
  }

  function renderBancaChart(rows) {
    const groups = aggregateGroup(rows, (r) => r.banca).sort((a, b) => b.total - a.total || b.pct - a.pct);
    renderHorizontalBars(bancaChartEl, groups, {
      filterKey: "banca",
      activeVal: filters.banca,
      emptyText: "Nenhuma banca no filtro atual.",
    });
  }

  function renderSubjectChart(rows) {
    const groups = aggregateGroup(rows, (r) => r.subject);
    if (subjectSort === "pct") {
      groups.sort((a, b) => {
        if (a.gradable === 0 && b.gradable > 0) return 1;
        if (b.gradable === 0 && a.gradable > 0) return -1;
        return a.pct - b.pct || b.misses - a.misses;
      });
    } else {
      groups.sort((a, b) => b.total - a.total || a.pct - b.pct);
    }
    renderHorizontalBars(subjectChartEl, groups, {
      filterKey: "subject",
      activeVal: filters.subject,
      maxRows: 14,
      emptyText: "Defina faixas em 'Matérias' na folha de respostas.",
    });
  }

  function renderExamChart(rows) {
    if (examDim === "doc") {
      const titleMap = new Map(rows.map((r) => [r.docKey, r.title]));
      const groups = aggregateGroup(rows, (r) => r.docKey).sort((a, b) => b.total - a.total || b.pct - a.pct);
      renderHorizontalBars(examChartEl, groups, {
        filterKey: "docKey",
        activeVal: filters.docKey,
        labelFn: (g) => titleMap.get(g.key) || g.key,
        maxRows: 14,
      });
    } else if (examDim === "year") {
      const groups = aggregateGroup(rows, (r) => r.year).sort((a, b) => b.key.localeCompare(a.key));
      renderHorizontalBars(examChartEl, groups, {
        filterKey: "year",
        activeVal: filters.year,
        maxRows: 14,
      });
    } else {
      const groups = aggregateGroup(rows, (r) => r.exam).sort((a, b) => b.total - a.total || b.pct - a.pct);
      renderHorizontalBars(examChartEl, groups, {
        filterKey: "exam",
        activeVal: filters.exam,
        maxRows: 14,
      });
    }
  }

  function sortIcon(state, col) {
    if (state.col !== col) return "";
    return state.dir > 0 ? " ▲" : " ▼";
  }

  function renderSheetsTable(rows) {
    const map = new Map();
    const sheetMeta = new Map(data.sheets.map((s) => [s.docKey, s]));
    for (const r of rows) {
      let g = map.get(r.docKey);
      if (!g) {
        const sm = sheetMeta.get(r.docKey);
        g = {
          docKey: r.docKey,
          title: r.title,
          exam: r.exam,
          banca: r.banca,
          year: r.year,
          answered: 0,
          hits: 0,
          misses: 0,
          blank: 0,
          nullified: 0,
          net: 0,
          updatedAt: sm?.updatedAt || r.ts || 0,
        };
        map.set(r.docKey, g);
      }
      if (r.response) g.answered++;
      if (r.status === "hit") g.hits++;
      else if (r.status === "miss") g.misses++;
      else if (r.status === "blank") g.blank++;
      else if (r.status === "nullified") g.nullified++;
      g.net += r.netValue || 0;
    }

    const list = [...map.values()].map((g) => {
      g.gradable = g.hits + g.misses + g.blank;
      g.pct = g.gradable > 0 ? (g.hits / g.gradable) * 100 : -1;
      return g;
    });

    list.sort((a, b) => {
      const av = a[sheetSort.col];
      const bv = b[sheetSort.col];
      if (typeof av === "string" || typeof bv === "string") {
        return String(av).localeCompare(String(bv), "pt-BR") * sheetSort.dir;
      }
      return ((Number(av) || 0) - (Number(bv) || 0)) * sheetSort.dir;
    });

    const cols = [
      ["title", "Prova"],
      ["exam", "Concurso"],
      ["banca", "Banca"],
      ["year", "Ano"],
      ["answered", "Resp."],
      ["hits", "Acertos"],
      ["misses", "Erros"],
      ["blank", "Branco"],
      ["pct", "%"],
      ["net", "Líq."],
      ["updatedAt", "Atualiz."],
    ];

    const table = document.createElement("table");
    table.className = "bi-table";
    const thead = document.createElement("thead");
    const trH = document.createElement("tr");
    for (const [col, lbl] of cols) {
      const th = document.createElement("th");
      th.className = "bi-th-sort";
      th.textContent = lbl + sortIcon(sheetSort, col);
      th.addEventListener("click", () => {
        if (sheetSort.col === col) sheetSort.dir *= -1;
        else sheetSort = { col, dir: col === "title" || col === "exam" || col === "banca" ? 1 : -1 };
        renderSheetsTable(rows);
      });
      trH.appendChild(th);
    }
    const thAct = document.createElement("th");
    thAct.textContent = "";
    trH.appendChild(thAct);
    thead.appendChild(trH);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const g of list) {
      const tr = document.createElement("tr");
      const pctTxt = g.gradable > 0 ? fmtPct(g.pct) : "—";
      const pctCol = g.gradable > 0 ? pctColor(g.pct, true) : "#8b98ae";
      tr.innerHTML = `
        <td class="bi-td-title" title="${escapeHtml(g.title)}">${escapeHtml(g.title)}</td>
        <td>${escapeHtml(g.exam)}</td>
        <td><span class="bi-pill">${escapeHtml(g.banca)}</span></td>
        <td class="mono">${escapeHtml(g.year)}</td>
        <td class="mono">${g.answered}</td>
        <td class="mono" style="color:#34d399">${g.hits}</td>
        <td class="mono" style="color:#fb7185">${g.misses}</td>
        <td class="mono muted">${g.blank}</td>
        <td class="mono" style="color:${pctCol};font-weight:700">${pctTxt}</td>
        <td class="mono">${g.gradable > 0 ? fmtNum(g.net) : "—"}</td>
        <td class="mono muted">${fmtDateShort(g.updatedAt)}</td>
        <td><button type="button" class="btn-bi-open" data-doc="${escapeHtml(g.docKey)}">Abrir</button></td>
      `;
      tr.querySelector(".btn-bi-open").addEventListener("click", () => {
        if (onOpenDoc) onOpenDoc(g.docKey);
        setOpen(false);
      });
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    tableContainer.innerHTML = "";
    tableContainer.appendChild(table);
    tableFooter.innerHTML = `<span class="muted">${list.length} prova${list.length === 1 ? "" : "s"}</span>`;
  }

  function renderQuestionsTable(rows) {
    const list = [...rows];
    list.sort((a, b) => {
      const av = a[qSort.col] ?? "";
      const bv = b[qSort.col] ?? "";
      if (typeof av === "string" || typeof bv === "string") {
        return String(av).localeCompare(String(bv), "pt-BR") * qSort.dir;
      }
      return ((Number(av) || 0) - (Number(bv) || 0)) * qSort.dir;
    });

    const cols = [
      ["q", "Nº"],
      ["title", "Prova"],
      ["banca", "Banca"],
      ["subject", "Matéria"],
      ["response", "Resp."],
      ["answer", "Gab."],
      ["status", "Status"],
      ["ts", "Data"],
    ];

    const table = document.createElement("table");
    table.className = "bi-table";
    const thead = document.createElement("thead");
    const trH = document.createElement("tr");
    for (const [col, lbl] of cols) {
      const th = document.createElement("th");
      th.className = "bi-th-sort";
      th.textContent = lbl + sortIcon(qSort, col);
      th.addEventListener("click", () => {
        if (qSort.col === col) qSort.dir *= -1;
        else qSort = { col, dir: col === "ts" ? -1 : 1 };
        renderQuestionsTable(rows);
      });
      trH.appendChild(th);
    }
    thead.appendChild(trH);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    const slice = list.slice(0, qLimit);
    for (const r of slice) {
      const meta = STATUS_META[r.status] || STATUS_META.ungraded;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="mono">${r.q}</td>
        <td class="bi-td-title" title="${escapeHtml(r.title)}">${escapeHtml(r.title)}</td>
        <td><span class="bi-pill">${escapeHtml(r.banca)}</span></td>
        <td>${escapeHtml(r.subject)}</td>
        <td class="mono">${escapeHtml(r.response || "—")}</td>
        <td class="mono">${escapeHtml(r.answer || "—")}</td>
        <td><span class="bi-status-tag" style="color:${meta.color};border-color:${meta.color}55;background:${meta.color}18">${meta.short}</span></td>
        <td class="mono muted">${fmtDateShort(r.ts)}</td>
      `;
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    tableContainer.innerHTML = "";
    tableContainer.appendChild(table);

    tableFooter.innerHTML = `<span class="muted">Exibindo ${slice.length} de ${list.length} questão(ões)</span>`;
    if (slice.length < list.length) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "btn-ans-action";
      more.textContent = `Carregar mais (+${Math.min(100, list.length - slice.length)})`;
      more.addEventListener("click", () => {
        qLimit += 100;
        renderQuestionsTable(rows);
      });
      tableFooter.appendChild(more);
    }
  }

  function render() {
    const hasAny = data.items.length > 0;
    emptyEl.classList.toggle("hidden", hasAny);
    contentEl.classList.toggle("hidden", !hasAny);
    if (!hasAny) {
      subtitleEl.textContent = "Sem respostas registradas ainda";
      return;
    }

    const filtered = getFilteredItems();
    subtitleEl.textContent = `${filtered.length} de ${data.items.length} registros • ${data.sheets.length} prova${data.sheets.length === 1 ? "" : "s"}`;

    renderKpis(filtered);
    renderTimeline(filtered);
    renderDonut(filtered);
    renderBancaChart(filtered);
    renderSubjectChart(filtered);
    renderExamChart(filtered);

    if (tableTab === "sheets") renderSheetsTable(filtered);
    else renderQuestionsTable(filtered);
  }

  async function load() {
    try {
      const res = await fetch("/api/analytics");
      if (!res.ok) return;
      data = await res.json();
      syncSlicersUi();
      render();
    } catch (err) {
      console.warn("[bi] Falha ao carregar /api/analytics:", err);
    }
  }

  function scheduleRefresh() {
    if (!isOpen) return;
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      load();
    }, 250);
  }

  const headerEl = modal?.querySelector(".bi-header");

  function syncCloseBtnPosition() {
    if (!isOpen || !btnOpen || !btnClose) return;
    const r = btnOpen.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      btnClose.style.position = "";
      btnClose.style.left = "";
      btnClose.style.top = "";
      btnClose.style.width = "";
      btnClose.style.height = "";
      btnClose.style.zIndex = "";
      if (headerEl) headerEl.style.paddingRight = "";
      return;
    }
    btnClose.style.position = "fixed";
    btnClose.style.left = `${r.left}px`;
    btnClose.style.top = `${r.top}px`;
    btnClose.style.width = `${r.width}px`;
    btnClose.style.height = `${r.height}px`;
    btnClose.style.zIndex = "70";
    btnClose.style.margin = "0";
    if (headerEl) {
      const hRect = headerEl.getBoundingClientRect();
      const overlapsY = r.top < hRect.bottom && r.bottom > hRect.top;
      if (overlapsY && r.right > hRect.right - 260) {
        headerEl.style.paddingRight = `${Math.max(16, Math.ceil(hRect.right - r.left + 12))}px`;
      } else {
        headerEl.style.paddingRight = "";
      }
    }
  }

  window.addEventListener("resize", () => {
    if (isOpen) syncCloseBtnPosition();
  });

  function setOpen(next) {
    isOpen = Boolean(next);
    modal?.classList.toggle("hidden", !isOpen);
    btnOpen?.classList.toggle("active", isOpen);
    btnOpen?.setAttribute("aria-expanded", String(isOpen));
    hideTooltip();
    if (isOpen) {
      syncCloseBtnPosition();
      requestAnimationFrame(syncCloseBtnPosition);
      load();
    } else if (btnClose) {
      btnClose.style.position = "";
      btnClose.style.left = "";
      btnClose.style.top = "";
      btnClose.style.width = "";
      btnClose.style.height = "";
      btnClose.style.zIndex = "";
      btnClose.style.margin = "";
      if (headerEl) headerEl.style.paddingRight = "";
    }
  }

  function exportCsv() {
    const rows = getFilteredItems();
    const header = ["prova", "concurso", "banca", "ano", "modo", "questao", "materia", "resposta", "gabarito", "status", "penalidade", "valor_liquido", "data"];
    const lines = [header.join(",")];
    for (const r of rows) {
      lines.push([
        r.title,
        r.exam,
        r.banca,
        r.year,
        r.mode,
        r.q,
        r.subject,
        r.response || "",
        r.answer || "",
        r.status,
        r.penalty,
        r.netValue,
        fmtDateFull(r.ts),
      ].map(csvCell).join(","));
    }
    triggerDownload(`desempenho-questoes-${dayKey(Date.now())}.csv`, "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
  }

  function exportJson() {
    const rows = getFilteredItems();
    const payload = {
      exportedAt: new Date().toISOString(),
      filters,
      total: rows.length,
      items: rows,
    };
    triggerDownload(`desempenho-questoes-${dayKey(Date.now())}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  }

  // Event bindings
  btnOpen?.addEventListener("click", () => setOpen(!isOpen));
  btnClose?.addEventListener("click", () => setOpen(false));
  btnRefresh?.addEventListener("click", load);
  btnExportCsv?.addEventListener("click", exportCsv);
  btnExportJson?.addEventListener("click", exportJson);

  btnClearFilters?.addEventListener("click", () => {
    filters = defaultFilters();
    qLimit = 100;
    syncSlicersUi();
    render();
  });

  const bindSelect = (el, key) => {
    el?.addEventListener("change", () => {
      filters[key] = el.value;
      qLimit = 100;
      syncSlicersUi();
      render();
    });
  };
  bindSelect(selBanca, "banca");
  bindSelect(selYear, "year");
  bindSelect(selExam, "exam");
  bindSelect(selSubject, "subject");
  bindSelect(selStatus, "status");
  bindSelect(selPeriod, "period");
  bindSelect(selDoc, "docKey");

  inpSearch?.addEventListener("input", () => {
    filters.search = inpSearch.value;
    qLimit = 100;
    syncSlicersUi();
    render();
  });

  const bindSegGroup = (wrap, onPick) => {
    wrap?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-val]");
      if (!btn) return;
      for (const b of wrap.querySelectorAll("button[data-val]")) {
        b.classList.toggle("active", b === btn);
      }
      onPick(btn.dataset.val);
      render();
    });
  };
  bindSegGroup(timelineGranWrap, (v) => { timelineGran = v; });
  bindSegGroup(subjectSortWrap, (v) => { subjectSort = v; });
  bindSegGroup(examDimWrap, (v) => { examDim = v; });
  bindSegGroup(tableTabsWrap, (v) => { tableTab = v; });

  return {
    isOpen: () => isOpen,
    toggle: () => setOpen(!isOpen),
    setOpen,
    scheduleRefresh,
  };
}
