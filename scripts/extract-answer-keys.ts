import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const LIBRARY_DIR = path.join(ROOT, "library");
const OUT_FILE = path.join(ROOT, "state", "answer-keys.json");
const ANSWERS_FILE = path.join(ROOT, "state", "answers.json");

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

function encodePdfUrl(relPath: string): string {
  const parts = relPath.split(path.sep).map((p) => encodeURIComponent(p));
  return `/pdfs/${parts.join("/")}`;
}

function pdfToText(relPath: string): string {
  const full = path.join(LIBRARY_DIR, relPath);
  const res = Bun.spawnSync(["pdftotext", "-layout", full, "-"], {
    stdout: "pipe",
    stderr: "pipe",
  });
  if (res.exitCode !== 0) {
    throw new Error(`pdftotext failed on ${relPath}: ${res.stderr.toString()}`);
  }
  return res.stdout.toString();
}

function pdfToOcrText(relPath: string, dpi = 300): string {
  const full = path.join(LIBRARY_DIR, relPath);
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "pdf-ocr-"));
  try {
    const prefix = path.join(tmpDir, "page");
    const render = Bun.spawnSync(["pdftoppm", "-png", "-r", String(dpi), full, prefix], {
      stdout: "pipe",
      stderr: "pipe",
    });
    if (render.exitCode !== 0) {
      throw new Error(`pdftoppm failed on ${relPath}: ${render.stderr.toString()}`);
    }
    const imgs = readdirSync(tmpDir)
      .filter((f) => f.endsWith(".png"))
      .sort();
    const chunks: string[] = [];
    for (const img of imgs) {
      const ocr = Bun.spawnSync(["tesseract", path.join(tmpDir, img), "stdout", "--psm", "6", "-l", "eng"], {
        stdout: "pipe",
        stderr: "pipe",
      });
      if (ocr.exitCode !== 0) {
        throw new Error(`tesseract failed on ${relPath}/${img}: ${ocr.stderr.toString()}`);
      }
      chunks.push(ocr.stdout.toString());
    }
    return chunks.join("\n\f\n");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

function detectMode(key: Record<string, string>, forceMode?: "abcde" | "abcd" | "ce"): "abcde" | "abcd" | "ce" {
  if (forceMode) return forceMode;
  const vals = Object.values(key).filter((v) => v !== "X");
  if (vals.length > 0 && vals.every((v) => v === "C" || v === "E")) return "ce";
  if (vals.length > 0 && vals.every((v) => v === "A" || v === "B" || v === "C" || v === "D")) return "abcd";
  return "abcde";
}

function validateContiguous(label: string, key: Record<string, string>): { startNum: number; total: number; missing: number[] } {
  const nums = Object.keys(key)
    .map((k) => parseInt(k, 10))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  if (nums.length === 0) {
    throw new Error(`[${label}] Nenhuma questão extraída`);
  }
  const startNum = nums[0]!;
  const endNum = nums[nums.length - 1]!;
  const missing: number[] = [];
  for (let i = startNum; i <= endNum; i++) {
    if (!key[String(i)]) missing.push(i);
  }
  return { startNum, total: endNum - startNum + 1, missing };
}

function parseCebraspe(text: string): Record<string, string> {
  const lines = text.split(/\r?\n/);
  const key: Record<string, string> = {};
  for (let i = 0; i < lines.length - 1; i++) {
    const header = lines[i]!;
    if (!/^\s*(?:Item|Quest[aã]o)\b/i.test(header)) continue;
    const cleanedHeader = header.replace(/\b(\d{1,3})[A-Za-z]+\b/g, "$1");
    const nums = [...cleanedHeader.matchAll(/\b(\d{1,3})\b/g)].map((m) => parseInt(m[1]!, 10));
    if (nums.length === 0) continue;

    // Next non-empty line starting with "Gabarito"
    let valLine = "";
    for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
      if (/^\s*Gabarito\b/i.test(lines[j]!)) {
        valLine = lines[j]!.replace(/^\s*Gabarito\b/i, "").trim();
        break;
      }
    }
    if (!valLine) continue;
    const vals = valLine.split(/\s+/).filter(Boolean);
    for (let k = 0; k < Math.min(nums.length, vals.length); k++) {
      const n = nums[k]!;
      const v = vals[k]!.toUpperCase();
      if (n <= 0 || v === "0") continue;
      if (/^[A-EX]$/.test(v)) {
        key[String(n)] = v;
      } else if (v === "*") {
        key[String(n)] = "X";
      }
    }
  }
  return key;
}

function parseFgvPairedRows(text: string): Record<string, string> {
  const lines = text.split(/\r?\n/);
  const key: Record<string, string> = {};
  for (let i = 0; i < lines.length - 1; i++) {
    const numTokens = lines[i]!.trim().split(/\s+/).filter(Boolean);
    if (numTokens.length < 3) continue;
    if (!numTokens.every((t) => /^\d{1,3}$/.test(t))) continue;
    const nums = numTokens.map((t) => parseInt(t, 10));
    // Ensure strictly ascending numbers
    let asc = true;
    for (let k = 1; k < nums.length; k++) {
      if (nums[k]! !== nums[k - 1]! + 1) {
        asc = false;
        break;
      }
    }
    if (!asc) continue;

    // Next non-empty line
    let valLine = "";
    for (let j = i + 1; j < Math.min(lines.length, i + 3); j++) {
      const t = lines[j]!.trim();
      if (t) {
        valLine = t;
        break;
      }
    }
    const vals = valLine.split(/\s+/).filter(Boolean);
    if (vals.length !== nums.length) continue;
    if (!vals.every((v) => /^[A-EX*]$/i.test(v))) continue;

    for (let k = 0; k < nums.length; k++) {
      const v = vals[k]!.toUpperCase();
      key[String(nums[k]!)] = v === "*" ? "X" : v;
    }
  }
  return key;
}

function extractFgvSection(text: string, sectionRe: RegExp, scopeRe?: RegExp): { section: string; key: Record<string, string> } {
  const scoped = scopeRe ? text.slice(Math.max(0, text.search(scopeRe))) : text;
  const lines = scoped.split(/\r?\n/);
  let startIdx = -1;
  let matchedHeader = "";
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i]!.trim();
    if (sectionRe.test(t) && !/^\d/.test(t)) {
      startIdx = i;
      matchedHeader = t;
      break;
    }
  }
  if (startIdx < 0) {
    throw new Error(`Seção FGV não encontrada: ${sectionRe}`);
  }
  // Collect lines until the next section header (a non-empty line ending with TIPO/number or "(*)" footnote or next cargo header)
  const chunk: string[] = [];
  for (let i = startIdx + 1; i < lines.length; i++) {
    const raw = lines[i]!;
    const t = raw.trim();
    if (!t) {
      chunk.push(raw);
      continue;
    }
    if (/\(\*\)|anulada/i.test(t)) break;
    if (/TIPO\s*[1-4]\b|-\s*[1-4]$/i.test(t) && chunk.some((l) => l.trim().length > 0)) break;
    if (/^(Analista|T[eé]cnico|Auditor|Bloco|CONCURSO|GABARITOS)/i.test(t) && chunk.some((l) => l.trim().length > 0)) break;
    chunk.push(raw);
  }
  return { section: matchedHeader, key: parseFgvPairedRows(chunk.join("\n")) };
}

function parseDashPairs(text: string, startRe?: RegExp, stopRe?: RegExp): Record<string, string> {
  let scoped = text;
  if (startRe) {
    const idx = scoped.search(startRe);
    if (idx < 0) throw new Error(`Seção não encontrada: ${startRe}`);
    scoped = scoped.slice(idx);
    // Drop header line itself so numbers in header don't interfere
    const nl = scoped.indexOf("\n");
    if (nl >= 0) scoped = scoped.slice(nl + 1);
  }
  if (stopRe) {
    const idx = scoped.search(stopRe);
    if (idx > 0) scoped = scoped.slice(0, idx);
  }
  const key: Record<string, string> = {};
  for (const m of scoped.matchAll(/(?:^|[\s|])(\d{1,3})\s*[-–—:]\s*([A-EX*]|ANULAD[AO])(?=$|[\s,|.;])/gi)) {
    const n = parseInt(m[1]!, 10);
    if (n < 1 || n > 300) continue;
    const rawV = m[2]!.toUpperCase();
    const v = rawV === "*" || rawV.startsWith("ANULAD") ? "X" : rawV;
    key[String(n)] = v;
  }
  return key;
}

function parseFurbSection(text: string, headerRe: RegExp): { section: string; key: Record<string, string> } {
  const lines = text.split(/\r?\n/);
  let startIdx = -1;
  let matchedHeader = "";
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i]!.trim();
    if (headerRe.test(t)) {
      startIdx = i;
      matchedHeader = t;
      break;
    }
  }
  if (startIdx < 0) throw new Error(`Seção FURB não encontrada: ${headerRe}`);
  const chunk: string[] = [];
  for (let i = startIdx + 1; i < lines.length; i++) {
    const t = lines[i]!.trim();
    if (t && /^AUDITOR FISCAL DE TRIBUTOS/i.test(t)) break;
    chunk.push(lines[i]!);
  }
  const key = parseDashPairs(chunk.join("\n"));
  return { section: matchedHeader, key };
}

function parseFccOcrSection(ocrText: string, provaNum: 1 | 2): Record<string, string> {
  // Split at "Prova II" (Tesseract may read Roman II as II, Il, lI, ll, or 2)
  const parts = ocrText.split(/Prova\s+(?:[Il1]{2}|2)\b/i);
  const sectionText = provaNum === 1 ? (parts[0] || "") : (parts[1] || "");
  if (!sectionText.trim()) throw new Error(`Seção OCR FCC Prova ${provaNum} vazia`);
  // Fix common Tesseract OCR artifact where "018-C" is read as "0186-C"
  const fixed = sectionText.replace(/\b0186\s*-/g, "018-");
  return parseDashPairs(fixed);
}

interface ExamSpec {
  examRel: string;
  gabRel: string;
  kind: "cebraspe" | "fgv" | "cnu24" | "cesgranrio" | "furb" | "fcc-ocr";
  sectionRe?: RegExp;
  scopeRe?: RegExp;
  stopRe?: RegExp;
  provaNum?: 1 | 2;
  forceMode?: "abcde" | "abcd" | "ce";
  penalty?: number;
  label?: string;
}

const SPECS: ExamSpec[] = [
  // 01 INSS CNU 2025 FGV (Bloco 3 - Tipo 1)
  {
    examRel: "01_INSS_CNU2025_FGV/04_caderno_bloco3_b3301.pdf",
    gabRel: "01_INSS_CNU2025_FGV/05_gabarito_definitivo_objetiva.pdf",
    kind: "fgv",
    sectionRe: /Bloco\s+Tem[aá]tico\s+3.*TIPO\s*1/i,
  },
  // 02 MGI ATI CNU 2024 Cesgranrio (Bloco 2 - Gabarito 1)
  {
    examRel: "02_MGI_ATI_CNU2024/01_prova_objetiva_discursiva_bloco2_manha.pdf",
    gabRel: "02_MGI_ATI_CNU2024/03_gabarito_definitivo_manha.pdf",
    kind: "cnu24",
    sectionRe: /BLOCO\s*2.*GABARITO\s*1/i,
    stopRe: /BLOCO\s*3/i,
    label: "BLOCO 2 – MANHÃ – GABARITO 1",
  },
  {
    examRel: "02_MGI_ATI_CNU2024/02_prova_objetiva_bloco2_tarde.pdf",
    gabRel: "02_MGI_ATI_CNU2024/04_gabarito_definitivo_tarde.pdf",
    kind: "cnu24",
    sectionRe: /BLOCO\s*2.*GABARITO\s*1/i,
    stopRe: /BLOCO\s*3/i,
    label: "BLOCO 2 – TARDE – GABARITO 1",
  },
  // 03 CGU 2022 FGV (Manhã = Auditoria/TI conhecimentos básicos; Tarde = TI específicos)
  {
    examRel: "03_CGU_2022_FGV/03_prova_affc_manha_tipo1.pdf",
    gabRel: "03_CGU_2022_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    scopeRe: /Manh[aã]/i,
    sectionRe: /Tecnologia da Informa[cç][aã]o.*Tipo\s*1/i,
  },
  {
    examRel: "03_CGU_2022_FGV/04_prova_affc_ti_tarde_tipo1.pdf",
    gabRel: "03_CGU_2022_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    scopeRe: /Tarde/i,
    sectionRe: /Tecnologia da Informa[cç][aã]o.*Tipo\s*1/i,
  },
  // 04 TCU 2025 Cebraspe
  {
    examRel: "04_TCU_2025_Cebraspe/02_prova_objetiva_basicos.pdf",
    gabRel: "04_TCU_2025_Cebraspe/05_gabarito_definitivo_basicos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "04_TCU_2025_Cebraspe/03_prova_objetiva_especificos_ti.pdf",
    gabRel: "04_TCU_2025_Cebraspe/06_gabarito_definitivo_especificos.pdf",
    kind: "cebraspe",
  },
  // 05 Bacen 2024 Cebraspe
  {
    examRel: "05_Bacen_2024_Cebraspe/02_prova_objetiva_basicos.pdf",
    gabRel: "05_Bacen_2024_Cebraspe/05_gabarito_definitivo_basicos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "05_Bacen_2024_Cebraspe/03_prova_objetiva_especificos_ti_cargo2.pdf",
    gabRel: "05_Bacen_2024_Cebraspe/06_gabarito_definitivo_especificos_ti_cargo2.pdf",
    kind: "cebraspe",
  },
  // 06 Senado 2022 FGV
  {
    examRel: "06_Senado_2022_FGV/02_prova_analise_sistemas_tipo1.pdf",
    gabRel: "06_Senado_2022_FGV/04_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /An[aá]lise de Sistemas\s*-\s*TIPO\s*1/i,
  },
  {
    examRel: "06_Senado_2022_FGV/03_prova_suporte_sistemas_tipo1.pdf",
    gabRel: "06_Senado_2022_FGV/04_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /An[aá]lise de Suporte de Sistemas\s*-\s*TIPO\s*1/i,
  },
  // 07 Camara dos Deputados 2023 FGV
  {
    examRel: "07_Camara_Deputados_2023_FGV/02_prova_informatica_legislativa_manha_tipo1.pdf",
    gabRel: "07_Camara_Deputados_2023_FGV/04_gabarito_definitivo_manha.pdf",
    kind: "fgv",
    sectionRe: /Inform[aá]tica Legislativa.*TIPO\s*1/i,
  },
  {
    examRel: "07_Camara_Deputados_2023_FGV/03_prova_informatica_legislativa_tarde_tipo1.pdf",
    gabRel: "07_Camara_Deputados_2023_FGV/05_gabarito_definitivo_tarde.pdf",
    kind: "fgv",
    sectionRe: /Inform[aá]tica Legislativa.*TIPO\s*1/i,
  },
  // 08 MPU 2025 FGV
  {
    examRel: "08_MPU_2025_FGV/02_prova_perito_tic_tipo1.pdf",
    gabRel: "08_MPU_2025_FGV/03_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Perito em Tecnologia da Informa[cç][aã]o e Comunica[cç][aã]o\s*-\s*1$/i,
  },
  // 09 TRF1 2024 FGV
  {
    examRel: "09_TRF1_2024_FGV/02_prova_analista_governanca_ti.pdf",
    gabRel: "09_TRF1_2024_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Governan[cç]a e Gest[aã]o de Tecnologia da Informa[cç][aã]o.*TIPO\s*1/i,
  },
  {
    examRel: "09_TRF1_2024_FGV/03_prova_analista_suporte_ti.pdf",
    gabRel: "09_TRF1_2024_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Suporte em Tecnologia da Informa[cç][aã]o.*TIPO\s*1/i,
  },
  {
    examRel: "09_TRF1_2024_FGV/04_prova_tecnico_ti.pdf",
    gabRel: "09_TRF1_2024_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /T[eé]cnico Judici[aá]rio.*Tecnologia da Informa[cç][aã]o.*TIPO\s*1/i,
  },
  // 10 TSE Unificado 2024 Cebraspe
  {
    examRel: "10_TSE_Unificado_2024_Cebraspe/02_prova_objetiva_basicos_cargos_2a17.pdf",
    gabRel: "10_TSE_Unificado_2024_Cebraspe/05_gabarito_definitivo_basicos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "10_TSE_Unificado_2024_Cebraspe/03_prova_objetiva_especificos_analista_ti_cargo17.pdf",
    gabRel: "10_TSE_Unificado_2024_Cebraspe/06_gabarito_definitivo_especificos_ti_cargo17.pdf",
    kind: "cebraspe",
  },
  // 11 STJ 2024 Cebraspe
  {
    examRel: "11_STJ_2024_Cebraspe/02_prova_objetiva_basicos_cargos_3e18.pdf",
    gabRel: "11_STJ_2024_Cebraspe/07_gabarito_definitivo_basicos_3e18.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "11_STJ_2024_Cebraspe/03_prova_objetiva_analise_sistemas_cargo3.pdf",
    gabRel: "11_STJ_2024_Cebraspe/08_gabarito_definitivo_cargo3.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "11_STJ_2024_Cebraspe/05_prova_objetiva_suporte_ti_cargo18.pdf",
    gabRel: "11_STJ_2024_Cebraspe/09_gabarito_definitivo_cargo18.pdf",
    kind: "cebraspe",
  },
  // 12 ANATEL 2024 Cebraspe
  {
    examRel: "12_ANATEL_2024_Cebraspe/02_prova_objetiva_basicos.pdf",
    gabRel: "12_ANATEL_2024_Cebraspe/05_gabarito_definitivo_basicos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "12_ANATEL_2024_Cebraspe/03_prova_objetiva_ciencias_dados_cargo2.pdf",
    gabRel: "12_ANATEL_2024_Cebraspe/06_gabarito_definitivo_cargo2.pdf",
    kind: "cebraspe",
  },
  // 15 SEFAZ BA 2022 FGV
  {
    examRel: "15_SEFAZ_BA_2022_FGV/02_prova_agente_tributos_ti.pdf",
    gabRel: "15_SEFAZ_BA_2022_FGV/03_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Tecnologia da Informa[cç][aã]o.*Tipo\s*1/i,
  },
  // 16 TCE BA 2023 FGV
  {
    examRel: "16_TCE_BA_2023_FGV/02_prova_auditor_controle_externo_tipo1.pdf",
    gabRel: "16_TCE_BA_2023_FGV/03_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Auditor Estadual de Controle Externo.*TIPO\s*1/i,
  },
  // 21 Dataprev 2023 Cebraspe
  {
    examRel: "21_Dataprev_2023_Cebraspe/02_prova_conhecimentos_gerais_superior.pdf",
    gabRel: "21_Dataprev_2023_Cebraspe/07_gabarito_definitivo_gerais.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "21_Dataprev_2023_Cebraspe/03_prova_desenvolvimento_software_cargo7.pdf",
    gabRel: "21_Dataprev_2023_Cebraspe/08_gabarito_definitivo_cargo7.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "21_Dataprev_2023_Cebraspe/04_prova_engenheiro_dados_cargo11.pdf",
    gabRel: "21_Dataprev_2023_Cebraspe/09_gabarito_definitivo_cargo11.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "21_Dataprev_2023_Cebraspe/05_prova_seguranca_cibernetica_cargo19.pdf",
    gabRel: "21_Dataprev_2023_Cebraspe/10_gabarito_definitivo_cargo19.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "21_Dataprev_2023_Cebraspe/06_prova_seguranca_info_cargo20.pdf",
    gabRel: "21_Dataprev_2023_Cebraspe/11_gabarito_definitivo_cargo20.pdf",
    kind: "cebraspe",
  },
  // 22 Serpro 2023 Cebraspe
  {
    examRel: "22_Serpro_2023_Cebraspe/02_prova_objetiva_basicos.pdf",
    gabRel: "22_Serpro_2023_Cebraspe/05_gabarito_definitivo_basicos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "22_Serpro_2023_Cebraspe/03_prova_objetiva_especificos_tecnologia.pdf",
    gabRel: "22_Serpro_2023_Cebraspe/06_gabarito_definitivo_especificos.pdf",
    kind: "cebraspe",
  },
  // 23 Petrobras 2021 Cebraspe
  {
    examRel: "23_Petrobras_2021_Cebraspe/02_prova_objetiva_basicos.pdf",
    gabRel: "23_Petrobras_2021_Cebraspe/03_gabarito_definitivo_basicos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "23_Petrobras_2021_Cebraspe/07_prova_eng_software_enf4.pdf",
    gabRel: "23_Petrobras_2021_Cebraspe/04_gabarito_definitivo_eng_software_enf4.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "23_Petrobras_2021_Cebraspe/08_prova_infraestrutura_enf5.pdf",
    gabRel: "23_Petrobras_2021_Cebraspe/05_gabarito_definitivo_infraestrutura_enf5.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "23_Petrobras_2021_Cebraspe/09_prova_ciencia_dados_enf7.pdf",
    gabRel: "23_Petrobras_2021_Cebraspe/06_gabarito_definitivo_ciencia_dados_enf7.pdf",
    kind: "cebraspe",
  },
  // 24 Banco do Brasil 2023 Cesgranrio
  {
    examRel: "24_Banco_do_Brasil_2023_Cesgranrio/02_prova_agente_tecnologia_ti.pdf",
    gabRel: "24_Banco_do_Brasil_2023_Cesgranrio/03_gabarito_agente_tecnologia_ti.pdf",
    kind: "cesgranrio",
    sectionRe: /GABARITO\s*1/i,
    stopRe: /GABARITO\s*2/i,
    label: "GABARITO 1",
  },
  // 26 SEFAZ BA 2019 FCC (SCANNED IMAGE -> TESSERACT OCR)
  {
    examRel: "26_SEFAZ_BA_2019_FCC/AUDITOR FISCAL - TI - SEFAZ - BA - 2019 - OBJETIVA I GERAIS (B02 TIPO 001).pdf",
    gabRel: "26_SEFAZ_BA_2019_FCC/AUDITOR FISCAL - TI - SEFAZ - BA - 2019 - GABARITO OFICIAL (B02 TIPO 001).pdf",
    kind: "fcc-ocr",
    provaNum: 1,
    label: "Prova I - B02 Tipo 1 (OCR)",
  },
  {
    examRel: "26_SEFAZ_BA_2019_FCC/AUDITOR FISCAL - TI - SEFAZ - BA - 2019 - OBJETIVA GERAIS.pdf",
    gabRel: "26_SEFAZ_BA_2019_FCC/AUDITOR FISCAL - TI - SEFAZ - BA - 2019 - GABARITO OFICIAL (B02 TIPO 001).pdf",
    kind: "fcc-ocr",
    provaNum: 1,
    label: "Prova I - B02 Tipo 1 (OCR)",
  },
  {
    examRel: "26_SEFAZ_BA_2019_FCC/AUDITOR FISCAL - TI - SEFAZ - BA - 2019 - OBJETIVA II TI E DISCURSIVA III (B02 TIPO 001).pdf",
    gabRel: "26_SEFAZ_BA_2019_FCC/AUDITOR FISCAL - TI - SEFAZ - BA - 2019 - GABARITO OFICIAL (B02 TIPO 001).pdf",
    kind: "fcc-ocr",
    provaNum: 2,
    label: "Prova II - B02 Tipo 1 (OCR)",
  },
  // 27 SEFAZ SE 2025 Cebraspe
  {
    examRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - OBJETIVA GERAIS (MANHA).pdf",
    gabRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - GABARITO DEFINITIVO (GERAIS MANHA).pdf",
    kind: "cebraspe",
  },
  {
    examRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - OBJETIVA ESPECIFICOS I (MANHA).pdf",
    gabRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - GABARITO DEFINITIVO (ESPECIFICOS I MANHA).pdf",
    kind: "cebraspe",
  },
  {
    examRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - OBJETIVA ESPECIFICOS I (TARDE).pdf",
    gabRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - GABARITO DEFINITIVO (ESPECIFICOS I TARDE).pdf",
    kind: "cebraspe",
  },
  {
    examRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - OBJETIVA ESPECIFICOS II TI (TARDE).pdf",
    gabRel: "27_SEFAZ_SE_2025_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - SE - 2025 - GABARITO DEFINITIVO (ESPECIFICOS II TI TARDE).pdf",
    kind: "cebraspe",
  },
  // 28 SEFAZ MG 2023 FGV
  {
    examRel: "28_SEFAZ_MG_2023_FGV/AUDITOR FISCAL - TI - SEFAZ - MG - 2023 - OBJETIVA (MANHA TIPO 1).pdf",
    gabRel: "28_SEFAZ_MG_2023_FGV/AUDITOR FISCAL - TI - SEFAZ - MG - 2023 - GABARITO DEFINITIVO.pdf",
    kind: "fgv",
    sectionRe: /Tecnologia da Informa[cç][aã]o\s*-\s*MANH[AÃ]\s*-\s*TIPO\s*1/i,
  },
  {
    examRel: "28_SEFAZ_MG_2023_FGV/AUDITOR FISCAL - TI - SEFAZ - MG - 2023 - OBJETIVA (TARDE TIPO 1).pdf",
    gabRel: "28_SEFAZ_MG_2023_FGV/AUDITOR FISCAL - TI - SEFAZ - MG - 2023 - GABARITO DEFINITIVO.pdf",
    kind: "fgv",
    sectionRe: /Tecnologia da Informa[cç][aã]o\s*-\s*TARDE\s*-\s*TIPO\s*1/i,
  },
  // 31 ISS Cuiaba 2024 FGV
  {
    examRel: "31_ISS_Cuiaba_2024_FGV/AUDITOR FISCAL - TI - ISS CUIABA - MT - 2024 - OBJETIVA (MANHA TIPO 1).pdf",
    gabRel: "31_ISS_Cuiaba_2024_FGV/AUDITOR FISCAL - TI - ISS CUIABA - MT - 2024 - GABARITO DEFINITIVO.pdf",
    kind: "fgv",
    sectionRe: /Tecnologia da Informa[cç][aã]o.*Manh[aã].*TIPO\s*1/i,
  },
  {
    examRel: "31_ISS_Cuiaba_2024_FGV/AUDITOR FISCAL - TI - ISS CUIABA - MT - 2024 - OBJETIVA (TARDE TIPO 1).pdf",
    gabRel: "31_ISS_Cuiaba_2024_FGV/AUDITOR FISCAL - TI - ISS CUIABA - MT - 2024 - GABARITO DEFINITIVO.pdf",
    kind: "fgv",
    sectionRe: /Tecnologia da Informa[cç][aã]o.*Tarde.*TIPO\s*1/i,
  },
  // 32 ISS Mossoro 2024 Cebraspe
  {
    examRel: "32_ISS_Mossoro_2024_Cebraspe/AUDITOR FISCAL - TI - ISS MOSSORO - RN - 2024 - OBJETIVA BASICOS.pdf",
    gabRel: "32_ISS_Mossoro_2024_Cebraspe/AUDITOR FISCAL - TI - ISS MOSSORO - RN - 2024 - GABARITO DEFINITIVO (BASICOS).pdf",
    kind: "cebraspe",
  },
  {
    examRel: "32_ISS_Mossoro_2024_Cebraspe/AUDITOR FISCAL - TI - ISS MOSSORO - RN - 2024 - OBJETIVA ESPECIFICOS TI.pdf",
    gabRel: "32_ISS_Mossoro_2024_Cebraspe/AUDITOR FISCAL - TI - ISS MOSSORO - RN - 2024 - GABARITO DEFINITIVO (ESPECIFICOS TI).pdf",
    kind: "cebraspe",
  },
  // 33 ISS Florianopolis 2025 FURB
  {
    examRel: "33_ISS_Florianopolis_2025_FURB/AUDITOR FISCAL - TI - ISS FLORIANOPOLIS - SC - 2025 - OBJETIVA BLOCO 01 (COM GABARITO).pdf",
    gabRel: "33_ISS_Florianopolis_2025_FURB/AUDITOR FISCAL - TI - ISS FLORIANOPOLIS - SC - 2025 - GABARITO OFICIAL (BLOCO 01).pdf",
    kind: "furb",
    sectionRe: /TECNOLOGIA DA INFORMA[CÇ][AÃ]O/i,
  },
  {
    examRel: "33_ISS_Florianopolis_2025_FURB/AUDITOR FISCAL - TI - ISS FLORIANOPOLIS - SC - 2025 - OBJETIVA BLOCO 02 (COM GABARITO).pdf",
    gabRel: "33_ISS_Florianopolis_2025_FURB/AUDITOR FISCAL - TI - ISS FLORIANOPOLIS - SC - 2025 - GABARITO OFICIAL (BLOCO 02).pdf",
    kind: "furb",
    sectionRe: /TECNOLOGIA DA INFORMA[CÇ][AÃ]O/i,
  },
  // 37 TRT24 2025 FGV
  {
    examRel: "37_TRT24_2025_FGV/02_prova_tecnico_judiciario_ti_tipo1.pdf",
    gabRel: "37_TRT24_2025_FGV/04_gabarito_definitivo_tecnico.pdf",
    kind: "fgv",
    sectionRe: /T[eé]cnico Judici[aá]rio\s*[-–—]\s*[AÁ]rea Apoio Especializado\s*[-–—]\s*Tecnologia da Informa[cç][aã]o\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "37_TRT24_2025_FGV/03_prova_analista_judiciario_ti_tipo1.pdf",
    gabRel: "37_TRT24_2025_FGV/05_gabarito_definitivo_analista.pdf",
    kind: "fgv",
    sectionRe: /Analista Judici[aá]rio\s*[-–—]\s*[AÁ]rea Apoio Especializado\s*[-–—]\s*Tecnologia da Informa[cç][aã]o\s*[-–—]\s*1$/i,
  },
  // 38 BBTS 2023 FGV
  {
    examRel: "38_BBTS_2023_FGV/02_prova_tecnico_atendimento_tipo1.pdf",
    gabRel: "38_BBTS_2023_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /T[eé]cnico\s*[-–—]\s*Perfil Atendimento\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "38_BBTS_2023_FGV/03_prova_tecnico_interno_tipo1.pdf",
    gabRel: "38_BBTS_2023_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /T[eé]cnico\s*[-–—]\s*Perfil Interno\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "38_BBTS_2023_FGV/04_prova_analista_tecnologico_tipo1.pdf",
    gabRel: "38_BBTS_2023_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista\s*[-–—]\s*Perfil Tecnol[oó]gico\s*[-–—]\s*TIPO\s*1/i,
  },
  // 39 Dataprev 2024 FGV
  {
    examRel: "39_Dataprev_2024_FGV/02_prova_analista_processamento_tipo1.pdf",
    gabRel: "39_Dataprev_2024_FGV/09_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista de Processamento\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "39_Dataprev_2024_FGV/03_prova_ati_arquitetura_sustentacao_tipo1.pdf",
    gabRel: "39_Dataprev_2024_FGV/09_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Arquitetura,\s*Engenharia e Sustenta[cç][aã]o Tecnol[oó]gica\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "39_Dataprev_2024_FGV/04_prova_ati_desenvolvimento_software_tipo1.pdf",
    gabRel: "39_Dataprev_2024_FGV/09_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Desenvolvimento de Software\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "39_Dataprev_2024_FGV/05_prova_ati_inteligencia_informacao_tipo1.pdf",
    gabRel: "39_Dataprev_2024_FGV/09_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Intelig[eê]ncia da Informa[cç][aã]o\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "39_Dataprev_2024_FGV/06_prova_ati_seguranca_cibernetica_tipo1.pdf",
    gabRel: "39_Dataprev_2024_FGV/09_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Seguran[cç]a Cibern[eé]tica e Prote[cç][aã]o de Dados\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "39_Dataprev_2024_FGV/07_prova_ati_gestao_servicos_tic_tipo1.pdf",
    gabRel: "39_Dataprev_2024_FGV/09_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Gest[aã]o de Servi[cç]os de TIC\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "39_Dataprev_2024_FGV/08_prova_ati_analise_negocio_ti_tipo1.pdf",
    gabRel: "39_Dataprev_2024_FGV/09_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /An[aá]lise de Neg[oó]cio de TI\s*[-–—]\s*TIPO\s*1/i,
  },
  // 40 TRT13 2022 FGV
  {
    examRel: "40_TRT13_2022_FGV/02_prova_tecnico_judiciario_ti_tipo1.pdf",
    gabRel: "40_TRT13_2022_FGV/04_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /T[eé]cnico Judici[aá]rio\s*[-–—]\s*Tecnologia da Informa[cç][aã]o\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "40_TRT13_2022_FGV/03_prova_analista_judiciario_ti_tipo1.pdf",
    gabRel: "40_TRT13_2022_FGV/04_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista Judici[aá]rio\s*[-–—]\s*Tecnologia da Informa[cç][aã]o\s*[-–—]\s*TIPO\s*1/i,
  },
  // 41 TCE-PE 2025 FGV
  {
    examRel: "41_TCE_PE_2025_FGV/02_prova_analista_controle_externo_ti_tipo1.pdf",
    gabRel: "41_TCE_PE_2025_FGV/04_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista de Controle Externo\s*[-–—]\s*Tecnologia da Informa[cç][aã]o\s*[-–—]\s*1\s*[-–—]\s*Turno Manh[aã]/i,
  },
  {
    examRel: "41_TCE_PE_2025_FGV/03_prova_auditor_controle_externo_ti_tipo1.pdf",
    gabRel: "41_TCE_PE_2025_FGV/04_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Auditor de Controle Externo\s*[-–—]\s*Tecnologia da Informa[cç][aã]o\s*[-–—]\s*1\s*[-–—]\s*Turno Manh[aã]/i,
  },
  // 42 TCE-GO 2024 FGV (03_prova_analista_ti_tarde_tipo1.pdf é discursiva)
  {
    examRel: "42_TCE_GO_2024_FGV/02_prova_analista_ti_manha_tipo1.pdf",
    gabRel: "42_TCE_GO_2024_FGV/04_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista de Controle Externo\s*[-–—]\s*Tecnologia da Informa[cç][aã]o\s*[-–—]\s*TIPO\s*1/i,
  },
  // 43 ALERO 2025 FGV
  {
    examRel: "43_ALERO_2025_FGV/02_prova_tecnico_informatica_tipo1.pdf",
    gabRel: "43_ALERO_2025_FGV/07_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Assistente Legislativo\s*[-–—]\s*T[eé]cnico em Inform[aá]tica\s*[-–—]\s*1\s*[-–—]\s*Turno Manh[aã]/i,
  },
  {
    examRel: "43_ALERO_2025_FGV/03_prova_analista_eng_computacao_tipo1.pdf",
    gabRel: "43_ALERO_2025_FGV/07_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista Legislativo\s*[-–—]\s*Engenharia de Computa[cç][aã]o\s*[-–—]\s*1\s*[-–—]\s*Turno Tarde/i,
  },
  {
    examRel: "43_ALERO_2025_FGV/04_prova_analista_ti_ads_tipo1.pdf",
    gabRel: "43_ALERO_2025_FGV/07_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /An[aá]lise e Desenvolvimento de Sistemas\s*[-–—]\s*1\s*[-–—]\s*Turno Tarde/i,
  },
  {
    examRel: "43_ALERO_2025_FGV/05_prova_analista_ti_banco_dados_tipo1.pdf",
    gabRel: "43_ALERO_2025_FGV/07_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Banco de Dados\s*[-–—]\s*1\s*[-–—]\s*Turno Tarde/i,
  },
  {
    examRel: "43_ALERO_2025_FGV/06_prova_analista_ti_infra_redes_tipo1.pdf",
    gabRel: "43_ALERO_2025_FGV/07_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Infraestrutura de Redes e Comunica[cç][aã]o\s*[-–—]\s*1\s*[-–—]\s*Turno Tarde/i,
  },
  // 44 STN 2024 FGV
  {
    examRel: "44_STN_2024_FGV/02_prova_ti_operacao_infra_manha_tipo1.pdf",
    gabRel: "44_STN_2024_FGV/06_gabarito_definitivo.pdf",
    kind: "fgv",
    scopeRe: /APLICADAS NO DIA 07\/07\/2024\s*[-–—]\s*MANH[AÃ]/i,
    sectionRe: /OPERA[CÇ][AÃ]O E INFRAESTRUTURA\)\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "44_STN_2024_FGV/03_prova_ti_operacao_infra_tarde_tipo1.pdf",
    gabRel: "44_STN_2024_FGV/06_gabarito_definitivo.pdf",
    kind: "fgv",
    scopeRe: /APLICADAS NO DIA 07\/07\/2024\s*[-–—]\s*TARDE/i,
    sectionRe: /OPERA[CÇ][AÃ]O E INFRAESTRUTURA\)\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "44_STN_2024_FGV/04_prova_ti_transformacao_digital_manha_tipo1.pdf",
    gabRel: "44_STN_2024_FGV/06_gabarito_definitivo.pdf",
    kind: "fgv",
    scopeRe: /APLICADAS NO DIA 07\/07\/2024\s*[-–—]\s*MANH[AÃ]/i,
    sectionRe: /TRANSFORMA[CÇ][AÃ]O DIGITAL\)\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "44_STN_2024_FGV/05_prova_ti_transformacao_digital_tarde_tipo1.pdf",
    gabRel: "44_STN_2024_FGV/06_gabarito_definitivo.pdf",
    kind: "fgv",
    scopeRe: /APLICADAS NO DIA 07\/07\/2024\s*[-–—]\s*TARDE/i,
    sectionRe: /TRANSFORMA[CÇ][AÃ]O DIGITAL\)\s*[-–—]\s*TIPO\s*1/i,
  },
  // 45 CVM 2024 FGV
  {
    examRel: "45_CVM_2024_FGV/02_prova_ciencia_dados_manha_tipo1.pdf",
    gabRel: "45_CVM_2024_FGV/08_gabarito_definitivo_manha.pdf",
    kind: "fgv",
    sectionRe: /Perfil 7\s*[-–—]\s*Ci[eê]ncia de Dados\s*[-–—]\s*Tipo\s*1/i,
  },
  {
    examRel: "45_CVM_2024_FGV/03_prova_ciencia_dados_tarde_tipo1.pdf",
    gabRel: "45_CVM_2024_FGV/09_gabarito_definitivo_tarde.pdf",
    kind: "fgv",
    sectionRe: /Perfil 7\s*[-–—]\s*Ci[eê]ncia de Dados\s*[-–—]\s*Tipo\s*1/i,
  },
  {
    examRel: "45_CVM_2024_FGV/04_prova_ti_sistemas_dev_manha_tipo1.pdf",
    gabRel: "45_CVM_2024_FGV/08_gabarito_definitivo_manha.pdf",
    kind: "fgv",
    sectionRe: /Perfil 8\s*[-–—]\s*TI\s*\/\s*Sistemas e Desenvolvimento\s*[-–—]\s*Tipo\s*1/i,
  },
  {
    examRel: "45_CVM_2024_FGV/05_prova_ti_sistemas_dev_tarde_tipo1.pdf",
    gabRel: "45_CVM_2024_FGV/09_gabarito_definitivo_tarde.pdf",
    kind: "fgv",
    sectionRe: /Perfil 8\s*[-–—]\s*TI\s*\/\s*Sistemas e Desenvolvimento\s*[-–—]\s*Tipo\s*1/i,
  },
  {
    examRel: "45_CVM_2024_FGV/06_prova_ti_infra_seg_manha_tipo1.pdf",
    gabRel: "45_CVM_2024_FGV/08_gabarito_definitivo_manha.pdf",
    kind: "fgv",
    sectionRe: /Perfil 9\s*[-–—]\s*TI\s*\/\s*Infraestrutura e Seguran[cç]a\s*[-–—]\s*Tipo\s*1/i,
  },
  {
    examRel: "45_CVM_2024_FGV/07_prova_ti_infra_seg_tarde_tipo1.pdf",
    gabRel: "45_CVM_2024_FGV/09_gabarito_definitivo_tarde.pdf",
    kind: "fgv",
    sectionRe: /Perfil 9\s*[-–—]\s*TI\s*\/\s*Infraestrutura e Seguran[cç]a\s*[-–—]\s*Tipo\s*1/i,
  },
  // 46 ALEMA 2023 FGV
  {
    examRel: "46_ALEMA_2023_FGV/02_prova_analista_sistemas_tipo1.pdf",
    gabRel: "46_ALEMA_2023_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista de Sistemas\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "46_ALEMA_2023_FGV/03_prova_analista_suporte_redes_tipo1.pdf",
    gabRel: "46_ALEMA_2023_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Analista de Suporte de Rede\s*[-–—]\s*TIPO\s*1/i,
  },
  {
    examRel: "46_ALEMA_2023_FGV/04_prova_programador_sistemas_tipo1.pdf",
    gabRel: "46_ALEMA_2023_FGV/05_gabarito_definitivo.pdf",
    kind: "fgv",
    sectionRe: /Programador de Sistemas\s*[-–—]\s*TIPO\s*1/i,
  },
  // 47 TRT10 2025 Cebraspe
  {
    examRel: "47_TRT10_2025_Cebraspe/02_prova_analista_ti_basicos.pdf",
    gabRel: "47_TRT10_2025_Cebraspe/05_gabarito_definitivo_basicos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "47_TRT10_2025_Cebraspe/03_prova_analista_ti_especificos.pdf",
    gabRel: "47_TRT10_2025_Cebraspe/06_gabarito_definitivo_especificos.pdf",
    kind: "cebraspe",
  },
  // 48 TRT8 2022 Cebraspe
  {
    examRel: "48_TRT8_2022_Cebraspe/02_prova_basicos_nivel_superior.pdf",
    gabRel: "48_TRT8_2022_Cebraspe/08_gabarito_definitivo_basicos_superior.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "48_TRT8_2022_Cebraspe/03_prova_basicos_nivel_medio.pdf",
    gabRel: "48_TRT8_2022_Cebraspe/09_gabarito_definitivo_basicos_medio.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "48_TRT8_2022_Cebraspe/04_prova_analista_ti_especificos.pdf",
    gabRel: "48_TRT8_2022_Cebraspe/10_gabarito_definitivo_analista_ti.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "48_TRT8_2022_Cebraspe/05_prova_tecnico_ti_especificos.pdf",
    gabRel: "48_TRT8_2022_Cebraspe/11_gabarito_definitivo_tecnico_ti.pdf",
    kind: "cebraspe",
  },
  // 49 TRT7 2017 Cebraspe
  {
    examRel: "49_TRT7_2017_Cebraspe/02_prova_conhecimentos_especificos_cargo_6_analista_judiciario_area_apoio_.pdf",
    gabRel: "49_TRT7_2017_Cebraspe/06_gabarito_conhecimentos_especificos_cargo_6_analista_judiciario_area_apoio_.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "49_TRT7_2017_Cebraspe/03_prova_conhecimentos_especificos_cargo_10_e_judiciario_area_apoio_especi.pdf",
    gabRel: "49_TRT7_2017_Cebraspe/07_gabarito_conhecimentos_especificos_cargo_10_e_judiciario_area_apoio_especi.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "49_TRT7_2017_Cebraspe/04_prova_conhecimentos_basicos_cargo_6_analista_judiciario_area_apoio_espe.pdf",
    gabRel: "49_TRT7_2017_Cebraspe/08_gabarito_conhecimentos_basicos_cargo_6_analista_judiciario_area_apoio_espe.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "49_TRT7_2017_Cebraspe/05_prova_conhecimentos_basicos_cargo_10_e_judiciario_area_apoio_especializ.pdf",
    gabRel: "49_TRT7_2017_Cebraspe/09_gabarito_conhecimentos_basicos_cargo_10_e_judiciario_area_apoio_especializ.pdf",
    kind: "cebraspe",
  },
  // 50 TRF6 2024 Cebraspe
  {
    examRel: "50_TRF6_2024_Cebraspe/02_prova_conhecimentos_gerais_somente_para_os_cargos_2_3_13_e_22.pdf",
    gabRel: "50_TRF6_2024_Cebraspe/09_gabarito_conhecimentos_gerais_somente_para_os_cargos_2_3_13_e_22.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "50_TRF6_2024_Cebraspe/03_prova_conhecimentos_gerais_somente_para_os_cargos_27_e_28.pdf",
    gabRel: "50_TRF6_2024_Cebraspe/10_gabarito_conhecimentos_gerais_somente_para_os_cargos_27_e_28.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "50_TRF6_2024_Cebraspe/04_prova_conhecimentos_especificos_cargo_2.pdf",
    gabRel: "50_TRF6_2024_Cebraspe/11_gabarito_conhecimentos_especificos_cargo_2.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "50_TRF6_2024_Cebraspe/05_prova_conhecimentos_especificos_cargo_3.pdf",
    gabRel: "50_TRF6_2024_Cebraspe/12_gabarito_conhecimentos_especificos_cargo_3.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "50_TRF6_2024_Cebraspe/06_prova_conhecimentos_especificos_cargo_13.pdf",
    gabRel: "50_TRF6_2024_Cebraspe/13_gabarito_conhecimentos_especificos_cargo_13.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "50_TRF6_2024_Cebraspe/07_prova_conhecimentos_especificos_cargo_22.pdf",
    gabRel: "50_TRF6_2024_Cebraspe/14_gabarito_conhecimentos_especificos_cargo_22.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "50_TRF6_2024_Cebraspe/08_prova_conhecimentos_especificos_cargo_27.pdf",
    gabRel: "50_TRF6_2024_Cebraspe/15_gabarito_conhecimentos_especificos_cargo_27.pdf",
    kind: "cebraspe",
  },
  // 51 CNJ 2024 Cebraspe
  {
    examRel: "51_CNJ_2024_Cebraspe/02_prova_conhecimentos_basicos_para_os_cargos_1_ao_5.pdf",
    gabRel: "51_CNJ_2024_Cebraspe/06_gabarito_conhecimentos_basicos_para_os_cargos_1_ao_5.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "51_CNJ_2024_Cebraspe/03_prova_conhecimentos_basicos_para_o_cargo_8.pdf",
    gabRel: "51_CNJ_2024_Cebraspe/07_gabarito_conhecimentos_basicos_para_o_cargo_8.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "51_CNJ_2024_Cebraspe/04_prova_conhecimentos_especificos_cargo_2.pdf",
    gabRel: "51_CNJ_2024_Cebraspe/08_gabarito_conhecimentos_especificos_cargo_2.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "51_CNJ_2024_Cebraspe/05_prova_conhecimentos_especificos_cargo_8.pdf",
    gabRel: "51_CNJ_2024_Cebraspe/09_gabarito_conhecimentos_especificos_cargo_8.pdf",
    kind: "cebraspe",
  },
  // 52 CNMP 2023 Cebraspe
  {
    examRel: "52_CNMP_2023_Cebraspe/02_prova_conhecimentos_basicos_para_os_cargos_8_e_9.pdf",
    gabRel: "52_CNMP_2023_Cebraspe/05_gabarito_conhecimentos_basicos_para_os_cargos_8_e_9.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "52_CNMP_2023_Cebraspe/03_prova_conhecimentos_especificos_cargo_8.pdf",
    gabRel: "52_CNMP_2023_Cebraspe/06_gabarito_conhecimentos_especificos_cargo_8.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "52_CNMP_2023_Cebraspe/04_prova_conhecimentos_especificos_cargo_9.pdf",
    gabRel: "52_CNMP_2023_Cebraspe/07_gabarito_conhecimentos_especificos_cargo_9.pdf",
    kind: "cebraspe",
  },
  // 53 PF 2025 Cebraspe
  {
    examRel: "53_PF_2025_Cebraspe/02_prova_conhecimentos_basicos_para_todos_os_cargos_de_perito_criminal_fed.pdf",
    gabRel: "53_PF_2025_Cebraspe/04_gabarito_conhecimentos_basicos_para_todos_os_cargos_de_perito_criminal_fed.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "53_PF_2025_Cebraspe/03_prova_conhecimentos_especificos_cargo_4.pdf",
    gabRel: "53_PF_2025_Cebraspe/05_gabarito_conhecimentos_especificos_cargo_4.pdf",
    kind: "cebraspe",
  },
  // 54 TCE-RS 2025 Cebraspe
  {
    examRel: "54_TCE_RS_2025_Cebraspe/02_prova_conhecimentos_gerais_para_os_cargos_1_a_4.pdf",
    gabRel: "54_TCE_RS_2025_Cebraspe/04_gabarito_conhecimentos_gerais_para_os_cargos_1_a_4.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "54_TCE_RS_2025_Cebraspe/03_prova_conhecimentos_especificos_cargo_4.pdf",
    gabRel: "54_TCE_RS_2025_Cebraspe/05_gabarito_conhecimentos_especificos_cargo_4.pdf",
    kind: "cebraspe",
  },
  // 55 TCE-MG 2025 Cebraspe
  {
    examRel: "55_TCE_MG_2025_Cebraspe/02_prova_conhecimentos_gerais_para_todos_os_cargos.pdf",
    gabRel: "55_TCE_MG_2025_Cebraspe/04_gabarito_conhecimentos_gerais_para_todos_os_cargos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "55_TCE_MG_2025_Cebraspe/03_prova_conhecimentos_especificos_cargo_1.pdf",
    gabRel: "55_TCE_MG_2025_Cebraspe/05_gabarito_conhecimentos_especificos_cargo_1.pdf",
    kind: "cebraspe",
  },
  // 56 TCE-PR 2024 Cebraspe
  {
    examRel: "56_TCE_PR_2024_Cebraspe/02_prova_conhecimentos_gerais_para_todos_os_cargos.pdf",
    gabRel: "56_TCE_PR_2024_Cebraspe/04_gabarito_conhecimentos_gerais_para_todos_os_cargos.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "56_TCE_PR_2024_Cebraspe/03_prova_conhecimentos_especificos_cargo_5.pdf",
    gabRel: "56_TCE_PR_2024_Cebraspe/05_gabarito_conhecimentos_especificos_cargo_5.pdf",
    kind: "cebraspe",
  },
  // 57 TJ-PA 2025 Cebraspe
  {
    examRel: "57_TJ_PA_2025_Cebraspe/02_prova_conhecimentos_gerais_para_os_cargos_3_e_4.pdf",
    gabRel: "57_TJ_PA_2025_Cebraspe/04_gabarito_conhecimentos_gerais_para_os_cargos_3_e_4.pdf",
    kind: "cebraspe",
  },
  {
    examRel: "57_TJ_PA_2025_Cebraspe/03_prova_conhecimentos_especificos_cargo_3.pdf",
    gabRel: "57_TJ_PA_2025_Cebraspe/05_gabarito_conhecimentos_especificos_cargo_3.pdf",
    kind: "cebraspe",
  },
];

// Special merged exam: 29 SEFAZ CE 2021 Cebraspe (1 PDF contains BASICOS 1-60 + ESPECIFICOS TI 61-140)
const MERGED_SPECS: { examRel: string; gabRels: string[] }[] = [
  {
    examRel: "29_SEFAZ_CE_2021_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - CE - 2021 - OBJETIVA.pdf",
    gabRels: [
      "29_SEFAZ_CE_2021_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - CE - 2021 - GABARITO DEFINITIVO (BASICOS).pdf",
      "29_SEFAZ_CE_2021_Cebraspe/AUDITOR FISCAL - TI - SEFAZ - CE - 2021 - GABARITO DEFINITIVO (ESPECIFICOS TI).pdf",
    ],
  },
];

// Load additional auto-mapped Cebraspe TI specs (folders 58+)
const EXTRA_SPECS_FILE = path.join(import.meta.dir, "cebraspe-extra-specs.json");
if (existsSync(EXTRA_SPECS_FILE)) {
  const extra = JSON.parse(readFileSync(EXTRA_SPECS_FILE, "utf8")) as {
    specs?: ExamSpec[];
    mergedSpecs?: { examRel: string; gabRels: string[] }[];
  };
  if (Array.isArray(extra.specs)) SPECS.push(...extra.specs);
  if (Array.isArray(extra.mergedSpecs)) MERGED_SPECS.push(...extra.mergedSpecs);
}

const textCache = new Map<string, string>();
const ocrCache = new Map<string, string>();

function getTextCached(rel: string): string {
  if (!textCache.has(rel)) textCache.set(rel, pdfToText(rel));
  return textCache.get(rel)!;
}

function getOcrCached(rel: string): string {
  if (!ocrCache.has(rel)) ocrCache.set(rel, pdfToOcrText(rel));
  return ocrCache.get(rel)!;
}

const out: Record<string, MappedAnswerKey> = {};
const errors: string[] = [];
const now = Date.now();

for (const spec of SPECS) {
  if (!existsSync(path.join(LIBRARY_DIR, spec.examRel))) {
    errors.push(`MISSING EXAM: ${spec.examRel}`);
    continue;
  }
  if (!existsSync(path.join(LIBRARY_DIR, spec.gabRel))) {
    errors.push(`MISSING GAB: ${spec.gabRel}`);
    continue;
  }
  try {
    let key: Record<string, string>;
    let section = spec.label || path.basename(spec.gabRel);
    let method: "pdftotext" | "tesseract-ocr" = "pdftotext";

    if (spec.kind === "cebraspe") {
      key = parseCebraspe(getTextCached(spec.gabRel));
    } else if (spec.kind === "fgv") {
      const r = extractFgvSection(getTextCached(spec.gabRel), spec.sectionRe!, spec.scopeRe);
      key = r.key;
      section = r.section;
    } else if (spec.kind === "cnu24" || spec.kind === "cesgranrio") {
      key = parseDashPairs(getTextCached(spec.gabRel), spec.sectionRe, spec.stopRe);
    } else if (spec.kind === "furb") {
      const r = parseFurbSection(getTextCached(spec.gabRel), spec.sectionRe!);
      key = r.key;
      section = r.section;
    } else {
      method = "tesseract-ocr";
      key = parseFccOcrSection(getOcrCached(spec.gabRel), spec.provaNum!);
    }

    const { startNum, total, missing } = validateContiguous(spec.examRel, key);
    const mode = detectMode(key, spec.forceMode);
    const penalty = spec.penalty ?? (spec.kind === "cebraspe" && mode === "ce" ? 1 : 0);
    const docUrl = encodePdfUrl(spec.examRel);
    const nullified = Object.values(key).filter((v) => v === "X").length;

    if (missing.length > 0) {
      errors.push(`GAPS in ${spec.examRel}: missing [${missing.join(", ")}]`);
      continue;
    }

    out[docUrl] = {
      mode,
      startNum,
      total,
      penalty,
      key,
      source: spec.gabRel,
      section,
      method,
      updatedAt: now,
    };
    console.log(
      `OK [${method}] ${mode.toUpperCase()} ${startNum}-${startNum + total - 1} (${total}q, ${nullified} anul.) <= ${spec.examRel}`
    );
  } catch (err) {
    errors.push(`FAIL ${spec.examRel}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

for (const m of MERGED_SPECS) {
  try {
    const mergedKey: Record<string, string> = {};
    for (const g of m.gabRels) {
      Object.assign(mergedKey, parseCebraspe(getTextCached(g)));
    }
    const { startNum, total, missing } = validateContiguous(m.examRel, mergedKey);
    if (missing.length > 0) {
      errors.push(`GAPS in ${m.examRel}: missing [${missing.join(", ")}]`);
      continue;
    }
    const mode = detectMode(mergedKey);
    const nullified = Object.values(mergedKey).filter((v) => v === "X").length;
    out[encodePdfUrl(m.examRel)] = {
      mode,
      startNum,
      total,
      penalty: mode === "ce" ? 1 : 0,
      key: mergedKey,
      source: m.gabRels.join(" + "),
      section: "Básicos + Específicos TI",
      method: "pdftotext",
      updatedAt: now,
    };
    console.log(
      `OK [pdftotext] ${mode.toUpperCase()} ${startNum}-${startNum + total - 1} (${total}q, ${nullified} anul.) <= ${m.examRel}`
    );
  } catch (err) {
    errors.push(`FAIL ${m.examRel}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// Also load pre-extracted multi-banca verified keys (folders 161+)
const WEB_EXTRA_KEYS_FILE = path.join(import.meta.dir, "web-extra-keys.json");
if (existsSync(WEB_EXTRA_KEYS_FILE)) {
  try {
    const webExtra = JSON.parse(readFileSync(WEB_EXTRA_KEYS_FILE, "utf8")) as Record<string, MappedAnswerKey>;
    let webLoaded = 0;
    for (const [docUrl, entry] of Object.entries(webExtra)) {
      if (!out[docUrl]) {
        out[docUrl] = entry;
        webLoaded++;
      }
    }
    console.log(`Loaded ${webLoaded} additional verified multi-banca keys from ${path.basename(WEB_EXTRA_KEYS_FILE)}`);
  } catch (err) {
    errors.push(`FAIL loading ${WEB_EXTRA_KEYS_FILE}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

mkdirSync(path.dirname(OUT_FILE), { recursive: true });
writeFileSync(OUT_FILE, JSON.stringify(out, null, 2));
console.log(`\nWrote ${Object.keys(out).length} verified answer keys to ${OUT_FILE}`);

// Also seed/merge into state/answers.json without erasing user responses, explanations, or tags
let existingAnswers: Record<string, Record<string, unknown>> = {};
if (existsSync(ANSWERS_FILE)) {
  try {
    const parsed = JSON.parse(readFileSync(ANSWERS_FILE, "utf8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      existingAnswers = parsed as Record<string, Record<string, unknown>>;
    }
  } catch {}
}
let mergedCount = 0;
for (const [docUrl, mapped] of Object.entries(out)) {
  const cur = existingAnswers[docUrl];
  if (!cur) {
    existingAnswers[docUrl] = {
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
      updatedAt: now,
    };
    mergedCount++;
    continue;
  }
  const curKey = cur.key && typeof cur.key === "object" && !Array.isArray(cur.key)
    ? (cur.key as Record<string, string>)
    : {};
  if (Object.keys(curKey).length === 0) {
    existingAnswers[docUrl] = {
      ...cur,
      mode: mapped.mode,
      startNum: mapped.startNum,
      total: mapped.total,
      penalty: mapped.penalty,
      key: { ...mapped.key },
      explanations: cur.explanations && typeof cur.explanations === "object" && !Array.isArray(cur.explanations) ? cur.explanations : {},
      tags: Array.isArray(cur.tags) ? cur.tags : [],
      showResults: false,
      updatedAt: now,
    };
    mergedCount++;
  }
}
writeFileSync(ANSWERS_FILE, JSON.stringify(existingAnswers));
console.log(`Synced ${mergedCount} answer sheet(s) into ${ANSWERS_FILE} (total entries: ${Object.keys(existingAnswers).length})`);

if (errors.length > 0) {
  console.log(`\nWarnings/Errors (${errors.length}):`);
  for (const e of errors) console.log("  -", e);
}
