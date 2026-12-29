import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const LIBRARY_DIR = path.join(ROOT, "library");
const KEYS_FILE = path.join(ROOT, "state", "answer-keys.json");
const OUT_FILE = path.join(ROOT, "state", "explanations.json");

const FORCE = process.argv.includes("--force");
const FORCE_OCR = process.argv.includes("--force-ocr");

interface MappedKeyEntry {
  mode: "abcde" | "abcd" | "ce";
  startNum: number;
  total: number;
  penalty: number;
  key: Record<string, string>;
  source: string;
  section: string;
  method: string;
}

interface ExplanationLink {
  label: string;
  url: string;
}

interface QuestionExplanation {
  label: string;
  generatedBy: "ocr-heuristic" | "llm";
  subject: string;
  snippet: string;
  correctOptionText: string;
  explanation: string;
  links: ExplanationLink[];
  method: "pdftotext" | "tesseract-ocr";
  updatedAt: number;
}

interface TopicRule {
  subject: string;
  re: RegExp;
  tip: string;
  links: ExplanationLink[];
}

const TOPIC_RULES: TopicRule[] = [
  {
    subject: "Banco de Dados & SQL",
    re: /\b(sql|select|join|group by|having|normaliza[cç]|3fn|bcnf|sgbd|postgres|oracle|mysql|mongodb|nosql|chave prim[aá]ria|chave estrangeira|transa[cç][aã]o|acid|olap|oltp|data warehouse|modelagem dimensional|estrela|snowflake|etl|elt|indice|[ií]ndice b-tree)\b/i,
    tip: "Verifique a sintaxe exata, as propriedades ACID/níveis de isolamento, formas normais ou diferença entre modelagem relacional/dimensional/NoSQL.",
    links: [
      { label: "Documentação PostgreSQL (SQL)", url: "https://www.postgresql.org/docs/current/sql.html" },
      { label: "SQL Tutorial — MDN / W3Schools", url: "https://www.w3schools.com/sql/" },
    ],
  },
  {
    subject: "Segurança da Informação",
    re: /\b(criptografia|aes|rsa|sha-?256|hash|assinatura digital|certificado digital|icp-brasil|tls|ssl|firewall|ids|ips|siem|owasp|sql injection|xss|csrf|ransomware|phishing|ddos|zero trust|iso\/?iec\s*2700[12]|rbac|abac|oauth|openid|saml|jwt|autentica[cç][aã]o|confidencialidade|integridade|disponibilidade|soc)\b/i,
    tip: "Confirme os pilares da segurança (CID), tipo de criptografia (simétrica vs. assimétrica vs. hash), vulnerabilidades OWASP ou controles da ISO 27001/27002.",
    links: [
      { label: "OWASP Top 10", url: "https://owasp.org/www-project-top-ten/" },
      { label: "NIST Cybersecurity Framework", url: "https://www.nist.gov/cyberframework" },
      { label: "CIS Controls", url: "https://www.cisecurity.org/controls" },
    ],
  },
  {
    subject: "Redes de Computadores",
    re: /\b(tcp|udp|ip|ipv4|ipv6|cidr|sub-?rede|dns|dhcp|http|https|ftp|ssh|snmp|bgp|ospf|vlan|mpls|osi|camada de transporte|camada de rede|roteador|switch|nat|proxy|vpn|load balancer|rest|grpc|websocket)\b/i,
    tip: "Revise a camada do modelo OSI/TCP-IP, portas padrão, diferenças entre TCP (orientado à conexão) e UDP, e cálculo de sub-redes/CIDR.",
    links: [
      { label: "HTTP Overview — MDN Web Docs", url: "https://developer.mozilla.org/pt-BR/docs/Web/HTTP" },
      { label: "RFC Index — IETF", url: "https://www.rfc-editor.org/rfc-index.html" },
    ],
  },
  {
    subject: "Governança de TI (COBIT/ITIL/PMBOK)",
    re: /\b(cobit|itil|pmbok|scrum|kanban|xp|agile|[aá]gil|sprint|backlog|bpm|bpmn|togaf|cmmi|mps\.br|sla|cmdb|gerenciamento de servi[cç]os|linha de base|or[cç]amento|caminho cr[ií]tico|evm|valor agregado|stakeholder|escrit[oó]rio de projetos|pmo|governan[cç]a de ti|gest[aã]o de riscos)\b/i,
    tip: "Distinga governança (EDM/direcionamento) de gestão (planejar/construir/executar), papéis do Scrum, práticas do ITIL 4 e processos/áreas de conhecimento do PMBOK.",
    links: [
      { label: "Scrum Guide Oficial (PT-BR)", url: "https://scrumguides.org/docs/scrumguide/v2020/2020-Scrum-Guide-PortugueseBR-2.0.pdf" },
      { label: "ISACA COBIT", url: "https://www.isaca.org/resources/cobit" },
      { label: "BPMN 2.0 Poster", url: "https://www.omg.org/spec/BPMN/2.0/" },
    ],
  },
  {
    subject: "Engenharia de Software",
    re: /\b(engenharia de software|requisitos|uml|diagrama de classes|caso de uso|design pattern|padr[oõ]es de projeto|singleton|factory|observer|adapter|facade|solid|coes[aã]o|acoplamento|tdd|bdd|teste unit[aá]rio|teste de integra[cç][aã]o|refatora[cç][aã]o|arquitetura de software|microsservi[cç]os|mvc|clean architecture|ddd|api rest)\b/i,
    tip: "Compare princípios SOLID, níveis de acoplamento/coesão, intenção dos padrões GoF e escopo dos testes (unitário, integração, sistema, aceitação).",
    links: [
      { label: "Refactoring Guru — Design Patterns", url: "https://refactoring.guru/pt-br/design-patterns" },
      { label: "SWEBOK Guide (IEEE)", url: "https://www.computer.org/education/bodies-of-knowledge/software-engineering" },
    ],
  },
  {
    subject: "Ciência de Dados & IA",
    re: /\b(machine learning|aprendizado de m[aá]quina|supervisionado|n[aã]o supervisionado|regress[aã]o|classifica[cç][aã]o|clustering|k-means|[aá]rvore de decis[aã]o|random forest|rede neural|deep learning|overfitting|underfitting|cross-validation|valida[cç][aã]o cruzada|acur[aá]cia|precis[aã]o|recall|f1|roc|auc|matriz de confus[aã]o|nlp|llm|pandas|numpy|scikit|big data|hadoop|spark|kafka)\b/i,
    tip: "Verifique a definição exata das métricas (precisão vs. recall vs. F1), trade-off viés-variância e diferença entre algoritmos supervisionados e não supervisionados.",
    links: [
      { label: "Scikit-learn User Guide", url: "https://scikit-learn.org/stable/user_guide.html" },
      { label: "Pandas Documentation", url: "https://pandas.pydata.org/docs/" },
    ],
  },
  {
    subject: "Cloud, DevOps & Contêineres",
    re: /\b(docker|kubernetes|k8s|pod|container|cont[eê]iner|terraform|ansible|iac|ci\/cd|jenkins|gitlab|github actions|iaas|paas|saas|serverless|lambda|aws|azure|gcp|nuvem|cloud|microsservi[cç]o|observabilidade|prometheus|grafana|opentelemetry)\b/i,
    tip: "Confirme o modelo de responsabilidade compartilhada (IaaS/PaaS/SaaS), objetos do Kubernetes e práticas de integração/entrega contínua.",
    links: [
      { label: "Documentação Kubernetes", url: "https://kubernetes.io/pt-br/docs/home/" },
      { label: "Documentação Docker", url: "https://docs.docker.com/" },
    ],
  },
  {
    subject: "Sistemas Operacionais & Linux",
    re: /\b(linux|unix|kernel|processo|thread|deadlock|escalonamento|mem[oó]ria virtual|pagina[cç][aã]o|sem[aá]foro|mutex|sistema de arquivos|ext4|ntfs|chmod|chown|grep|awk|sed|bash|shell|windows server|active directory|ldap)\b/i,
    tip: "Foque nas condições de deadlock, diferença entre processo e thread, comandos/permissões POSIX e gerenciamento de memória/paginação.",
    links: [
      { label: "Linux man-pages", url: "https://man7.org/linux/man-pages/" },
      { label: "GNU Bash Manual", url: "https://www.gnu.org/software/bash/manual/" },
    ],
  },
  {
    subject: "Programação & Estruturas de Dados",
    re: /\b(python|java|javascript|typescript|c\+\+|php|algoritmo|complexidade|big-?o|pilha|fila|[aá]rvore bin[aá]ria|grafo|dijkstra|bfs|dfs|ordena[cç][aã]o|quicksort|mergesort|tabela hash|recurs[aã]o|orienta[cç][aã]o a objetos|polimorfismo|heran[cç]a|encapsulamento|xml|json|html|css|regex)\b/i,
    tip: "Analise a complexidade assintótica (pior/médio caso), comportamento das estruturas (LIFO/FIFO) e saída passo a passo do algoritmo.",
    links: [
      { label: "MDN Web Docs (JS/Web)", url: "https://developer.mozilla.org/pt-BR/" },
      { label: "Documentação Python (PT-BR)", url: "https://docs.python.org/pt-br/3/" },
    ],
  },
  {
    subject: "Direito Digital & LGPD",
    re: /\b(lgpd|13\.?709|marco civil|12\.?965|lai|acesso [aà] informa[cç][aã]o|12\.?527|transpar[eê]ncia|anpd|controlador|operador|encarregado|dpo|dado pessoal sens[ií]vel|anonimiza[cç][aã]o|governo digital|14\.?129|assinatura eletr[oô]nica)\b/i,
    tip: "Atenção à literalidade da lei: bases legais, papéis (controlador/operador/encarregado), prazos e exceções de tratamento/sigilo.",
    links: [
      { label: "LGPD — Lei 13.709/2018 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm" },
      { label: "LAI — Lei 12.527/2011 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12527.htm" },
      { label: "Governo Digital — Lei 14.129/2021", url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14129.htm" },
    ],
  },
  {
    subject: "Direito Tributário & CTN",
    re: /\b(tribut|ctn|icms|iss|ipi|irpf|irpj|cofins|pis|fato gerador|lan[cç]amento|decad[eê]ncia|prescri[cç][aã]o|imunidade|isen[cç][aã]o|cr[eé]dito tribut[aá]rio|suspens[aã]o|extin[cç][aã]o|exclus[aã]o|substitui[cç][aã]o tribut[aá]ria|sped|nf-e|efd|simples nacional|reforma tribut|ibs|cbs|ec\s*132)\b/i,
    tip: "Confronte os dispositivos do CTN/CF: hipóteses de suspensão, extinção e exclusão do crédito tributário, competências e prazos decadenciais/prescricionais.",
    links: [
      { label: "CTN — Lei 5.172/1966 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm" },
      { label: "Constituição Federal — Planalto", url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" },
    ],
  },
  {
    subject: "Direito Constitucional",
    re: /\b(constitui[cç][aã]o|cf\/?88|direitos fundamentais|rem[eé]dio constitucional|habeas corpus|mandado de seguran[cç]a|adi|adc|adpf|controle de constitucionalidade|poder legislativo|poder executivo|poder judici[aá]rio|uni[aã]o|estados|munic[ií]pios|compet[eê]ncia privativa|compet[eê]ncia concorrente|emenda constitucional|art\.\s*5[oº°]|art\.\s*37)\b/i,
    tip: "Confira a repartição de competências, quórum/iniciativa legislativa, direitos e garantias fundamentais e jurisprudência sumulada do STF.",
    links: [
      { label: "Constituição Federal (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" },
      { label: "Súmulas do STF", url: "https://portal.stf.jus.br/jurisprudencia/aplicacaosumu.asp" },
    ],
  },
  {
    subject: "Direito Administrativo",
    re: /\b(licita[cç][aã]o|14\.?133|8\.?666|contrato administrativo|ato administrativo|poder de pol[ií]cia|poder disciplinar|improbidade|8\.?429|processo administrativo|9\.?784|servidor p[uú]blico|8\.?112|autarquia|empresa p[uú]blica|sociedade de economia mista|desapropria[cç][aã]o|concess[aã]o|responsabilidade civil do estado|limpe)\b/i,
    tip: "Atenção aos requisitos/atributos do ato administrativo, modalidades e dispensas da Lei 14.133/2021 e hipóteses de improbidade (Lei 8.429 alterada).",
    links: [
      { label: "Nova Lei de Licitações — 14.133/2021", url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm" },
      { label: "Lei de Improbidade — 8.429/1992", url: "https://www.planalto.gov.br/ccivil_03/leis/l8429.htm" },
    ],
  },
  {
    subject: "Contabilidade & Auditoria",
    re: /\b(balan[cç]o patrimonial|dre|ativo circulante|passivo|patrim[oô]nio l[ií]quido|deprecia[cç][aã]o|amortiza[cç][aã]o|provis[aã]o|cpc|dfc|dva|nbct|auditoria|amostragem|evid[eê]ncia de auditoria|achado|risco de auditoria|materialidade|controle interno|coso|concilia[cç][aã]o|lan[cç]amento cont[aá]bil)\b/i,
    tip: "Revise classificação de contas (BP/DRE/DFC), Pronunciamentos CPC e distinção entre risco inerente, de controle e de detecção na auditoria.",
    links: [
      { label: "CPC — Pronunciamentos Contábeis", url: "http://www.cpc.org.br/CPC/Documentos-Emitidos/Pronunciamentos" },
      { label: "COSO Internal Control", url: "https://www.coso.org/" },
    ],
  },
  {
    subject: "AFO & Finanças Públicas",
    re: /\b(ppa|ldo|loa|or[cç]amento p[uú]blico|lrf|lei complementar\s*101|cr[eé]dito adicional|suplementar|especial|extraordin[aá]rio|empenho|liquida[cç][aã]o|pagamento|restos a pagar|despesa p[uú]blica|receita p[uú]blica|4\.?320|ren[uú]ncia de receita|super[aá]vit|d[eé]ficit)\b/i,
    tip: "Confirme estágios da receita/despesa (empenho, liquidação, pagamento), fontes de créditos adicionais (Lei 4.320/64) e limites da LRF.",
    links: [
      { label: "LRF — LC 101/2000 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp101.htm" },
      { label: "Lei 4.320/1964 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l4320.htm" },
    ],
  },
  {
    subject: "Estatística, Matemática & RLM",
    re: /\b(probabilidade|vari[aâ]ncia|desvio padr[aã]o|m[eé]dia|mediana|moda|distribui[cç][aã]o normal|binomial|poisson|correla[cç][aã]o|teste de hip[oó]tese|p-valor|proposi[cç][aã]o|tautologia|nega[cç][aã]o|silogismo|tabela-verdade|combina[cç][aã]o|permuta[cç][aã]o|arranjo|juros compostos|porcentagem|logaritmo)\b/i,
    tip: "Cheque equivalências lógicas (De Morgan, contrapositiva), hipóteses do teste estatístico e se a contagem é com ou sem ordem/repetição.",
    links: [
      { label: "Khan Academy — Estatística e Probabilidade", url: "https://pt.khanacademy.org/math/statistics-probability" },
    ],
  },
  {
    subject: "Língua Portuguesa",
    re: /\b(crase|concord[aâ]ncia|reg[eê]ncia|pontua[cç][aã]o|ora[cç][aã]o subordinada|pronome|coloca[cç][aã]o pronominal|pr[oó]clise|[eê]nclise|mes[oó]clise|coer[eê]ncia|coes[aã]o|sintaxe|morfologia|sem[aâ]ntica|texto|autor|infere-se|depreende-se|reescrita|v[ií]rgula|sujeito|predicado|voz passiva)\b/i,
    tip: "Na interpretação e reescrita, confira preservação de sentido original + correção gramatical (crase, regência verbal/nominal e pontuação).",
    links: [
      { label: "Portal da Língua Portuguesa (ABL)", url: "https://www.academia.org.br/nossa-lingua/busca-no-vocabulario" },
    ],
  },
  {
    subject: "Língua Inglesa",
    re: /\b(according to|the text|the author|paragraph|however|therefore|although|despite|whereas|which of the following|in the passage|means|refers to|word|sentence)\b/i,
    tip: "Identifique conectivos lógicos (contrast, cause, conclusion) e referentes pronominais diretamente no parágrafo indicado.",
    links: [
      { label: "Cambridge Dictionary", url: "https://dictionary.cambridge.org/" },
    ],
  },
];

function pdfToTextRaw(relPath: string): string {
  const full = path.join(LIBRARY_DIR, relPath);
  const res = Bun.spawnSync(["pdftotext", full, "-"], { stdout: "pipe", stderr: "pipe" });
  return res.exitCode === 0 ? res.stdout.toString() : "";
}

function pdfToOcrText(relPath: string, maxPages = 14): string {
  const full = path.join(LIBRARY_DIR, relPath);
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "pdf-exp-ocr-"));
  try {
    const prefix = path.join(tmpDir, "p");
    const render = Bun.spawnSync(["pdftoppm", "-png", "-r", "180", "-l", String(maxPages), full, prefix], {
      stdout: "pipe",
      stderr: "pipe",
    });
    if (render.exitCode !== 0) return "";
    const imgs = readdirSync(tmpDir).filter((f) => f.endsWith(".png")).sort();
    const out: string[] = [];
    for (const img of imgs) {
      const r = Bun.spawnSync(["tesseract", path.join(tmpDir, img), "stdout", "--psm", "3", "-l", "por"], {
        stdout: "pipe",
        stderr: "pipe",
      });
      if (r.exitCode === 0) out.push(r.stdout.toString());
    }
    return out.join("\n\f\n");
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

function cleanText(s: string): string {
  return s
    .replace(/\f/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractQuestionBlocks(rawText: string, startNum: number, endNum: number): Map<number, string> {
  const lines = rawText.replace(/\f/g, "\n").split(/\r?\n/);
  const markers: Array<{ num: number; lineIdx: number; firstLineRest: string }> = [];
  const seen = new Set<number>();

  // First pass: strong explicit markers ("QUESTÃO 12", "12.", "12)", standalone "12")
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (!line) continue;

    let m = line.match(/^QUEST[ÃA]O\s+(\d{1,3})\b[\s.:–—-]*(.*)$/i);
    if (!m) m = line.match(/^(\d{1,3})\s*[.)]\s*(.*)$/);
    if (!m) {
      const sm = line.match(/^(\d{1,3})$/);
      if (sm) {
        const nextLine = (lines[i + 1] || lines[i + 2] || "").trim();
        // Standalone question number (common in Cebraspe) followed by prose
        if (nextLine.length >= 12 && !/^\d+$/.test(nextLine)) {
          m = [line, sm[1]!, ""];
        }
      }
    }
    if (!m) continue;
    const num = parseInt(m[1]!, 10);
    if (num < startNum || num > endNum || seen.has(num)) continue;
    // Reject obvious page numbers inside cover instructions (< startNum handled above; also avoid jumping backwards wildly)
    seen.add(num);
    markers.push({ num, lineIdx: i, firstLineRest: (m[2] || "").trim() });
  }

  markers.sort((a, b) => a.lineIdx - b.lineIdx);
  const blocks = new Map<number, string>();
  for (let idx = 0; idx < markers.length; idx++) {
    const cur = markers[idx]!;
    const nextIdx = idx + 1 < markers.length ? markers[idx + 1]!.lineIdx : Math.min(lines.length, cur.lineIdx + 35);
    const slice = lines.slice(cur.lineIdx + 1, Math.min(nextIdx, cur.lineIdx + 35));
    const joined = cleanText([cur.firstLineRest, ...slice].join("\n"));
    blocks.set(cur.num, joined.slice(0, 1800));
  }
  return blocks;
}

function extractOptionText(block: string, ans: string): string {
  if (!block || !/^[A-E]$/.test(ans)) return "";
  const re = new RegExp(`(?:^|\\n)\\s*\\(?${ans}\\)?[.)\\-–—:]\\s+([^\\n]+(?:\\n(?!\\s*\\(?[A-E]\\)?[.)\\-–—:]\\s)[^\\n]+)?)`, "i");
  const m = block.match(re);
  if (!m) return "";
  return cleanText(m[1]!).replace(/\s+/g, " ").slice(0, 260);
}

function makeSnippet(block: string): string {
  if (!block) return "";
  // Cut before alternatives "(A)" or "A)" when building the question stem snippet
  const stem = block.split(/(?:^|\n)\s*\(?A\)?[.)\-–—:]\s+/)[0] || block;
  const flat = stem.replace(/\s+/g, " ").trim();
  if (flat.length <= 360) return flat;
  return flat.slice(0, 357).trimEnd() + "...";
}

function detectTopic(text: string, examLabel: string): TopicRule {
  const hay = `${text} ${examLabel}`;
  let bestRule: TopicRule | null = null;
  let bestScore = 0;
  for (const rule of TOPIC_RULES) {
    const gRe = new RegExp(rule.re.source, "gi");
    const matches = hay.match(gRe);
    const score = matches ? matches.length : 0;
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }
  if (bestRule) return bestRule;
  return {
    subject: "Conhecimentos Gerais / Específicos",
    re: /.*/,
    tip: "Compare cuidadosamente o comando do enunciado com cada palavra-chave das alternativas, atentando a termos restritivos (apenas, sempre, nunca, exceto).",
    links: [],
  };
}

function buildSearchLinks(examRel: string, q: number, subject: string, snippet: string): ExplanationLink[] {
  const examName = path.dirname(examRel).replace(/^\d+_/, "").replace(/_/g, " ");
  const querySnippet = snippet
    .replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 9)
    .join(" ");
  const fullQuery = querySnippet ? `${examName} questao ${q} ${querySnippet}` : `${examName} questao ${q} ${subject}`;
  return [
    {
      label: `Pesquisar Q${q} (${examName})`,
      url: `https://www.google.com/search?q=${encodeURIComponent(fullQuery)}`,
    },
    {
      label: `Buscar no QConcursos (${examName})`,
      url: `https://www.qconcursos.com/questoes-de-concursos/questoes?q=${encodeURIComponent(querySnippet || `${examName} ${subject}`)}`,
    },
  ];
}

function main() {
  if (!existsSync(KEYS_FILE)) {
    throw new Error(`Arquivo não encontrado: ${KEYS_FILE}. Rode bun run extract:keys primeiro.`);
  }
  const answerKeys = JSON.parse(readFileSync(KEYS_FILE, "utf8")) as Record<string, MappedKeyEntry>;
  let store: Record<string, Record<string, QuestionExplanation>> = {};
  if (existsSync(OUT_FILE)) {
    try {
      store = JSON.parse(readFileSync(OUT_FILE, "utf8"));
    } catch {
      store = {};
    }
  }

  let examsProcessed = 0;
  let examsSkipped = 0;
  let questionsAdded = 0;
  const now = Date.now();

  for (const [docUrl, entry] of Object.entries(answerKeys)) {
    const endNum = entry.startNum + entry.total - 1;
    const existingDoc = store[docUrl] || {};
    const missingQs: number[] = [];
    for (let q = entry.startNum; q <= endNum; q++) {
      const ex = existingDoc[String(q)];
      if (!ex) {
        missingQs.push(q);
      } else if (FORCE && ex.generatedBy !== "llm" && (FORCE_OCR || ex.method !== "tesseract-ocr")) {
        missingQs.push(q);
      }
    }
    if (missingQs.length === 0) {
      examsSkipped++;
      continue;
    }

    const rel = decodeURIComponent(docUrl.replace(/^\/pdfs\//, ""));
    const full = path.join(LIBRARY_DIR, rel);
    if (!existsSync(full)) continue;

    let method: "pdftotext" | "tesseract-ocr" = "pdftotext";
    let rawText = pdfToTextRaw(rel);
    if (rawText.trim().length < 500) {
      // Fallback to OCR for scanned exam PDFs
      method = "tesseract-ocr";
      rawText = pdfToOcrText(rel);
    }
    const blocks = extractQuestionBlocks(rawText, entry.startNum, endNum);
    const examLabel = path.basename(rel, ".pdf");
    const docItems: Record<string, QuestionExplanation> = { ...existingDoc };

    for (const q of missingQs) {
      const k = String(q);
      const ans = entry.key[k] || "";
      const block = blocks.get(q) || "";
      const snippet = makeSnippet(block);
      const optText = entry.mode === "ce" ? "" : extractOptionText(block, ans);
      const topic = detectTopic(block || snippet, examLabel);

      let explanation = "";
      if (ans === "X") {
        explanation = `Questão anulada oficialmente pela banca (${entry.section}). Tema identificado: ${topic.subject}. Não contabiliza erro/acerto na nota líquida.`;
      } else if (entry.mode === "ce") {
        const verdict = ans === "C" ? "CERTO (C)" : "ERRADO (E)";
        explanation = `Gabarito oficial: ${verdict}. Tema identificado: ${topic.subject}. ${topic.tip}${
          ans === "E"
            ? " Em itens ERRADO da banca, procure termos absolutistas, inversão de conceitos, exceções omitidas ou prazos/competências trocados."
            : " Em itens CERTO, o enunciado reproduz de forma fiel a regra, definição técnica ou dispositivo legal aplicável."
        }`;
      } else {
        explanation = `Gabarito oficial: alternativa ${ans}. Tema identificado: ${topic.subject}. ${
          optText ? `Trecho da alternativa correta: "${optText}". ` : ""
        }${topic.tip}`;
      }

      const links = [...topic.links, ...buildSearchLinks(rel, q, topic.subject, snippet)];

      docItems[k] = {
        label: "Explicação por IA",
        generatedBy: "ocr-heuristic",
        subject: topic.subject,
        snippet,
        correctOptionText: optText,
        explanation,
        links,
        method,
        updatedAt: now,
      };
      questionsAdded++;
    }

    store[docUrl] = docItems;
    examsProcessed++;
    console.log(`SYNC [${method}] ${rel} -> +${missingQs.length}q (total ${Object.keys(docItems).length})`);
  }

  mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const tmp = `${OUT_FILE}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(store));
  renameSync(tmp, OUT_FILE);
  console.log(`\nConcluído: ${examsProcessed} prova(s) processada(s), ${examsSkipped} já completa(s), +${questionsAdded} explicação(ões) salva(s) em ${OUT_FILE}`);
}

main();
