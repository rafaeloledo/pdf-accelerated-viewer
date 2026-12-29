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

interface CandidateMarker {
  num: number;
  lineIdx: number;
  pageIdx: number;
  tier: 1 | 2 | 3 | 4; // 4: "QUESTÃO N", 3: "N." / "N)", 2: Cebraspe inline "N Prose", 1: standalone "N"
  firstLineRest: string;
  preview: string;
  hasOptionsAhead: boolean;
  looksLikeInstruction: boolean;
}

const TOPIC_RULES: TopicRule[] = [
  {
    subject: "Banco de Dados & SQL",
    re: /\b(sql|select|join|group by|having|normaliza[cç]|3fn|bcnf|sgbd|postgres|oracle|mysql|mongodb|nosql|chave prim[aá]ria|chave estrangeira|transa[cç][aã]o|acid|olap|oltp|data warehouse|modelagem dimensional|estrela|snowflake|etl|elt|indice|[ií]ndice b-tree)\b/i,
    tip: "Verifique a sintaxe exata, as propriedades ACID/níveis de isolamento, formas normais ou diferença entre modelagem relacional/dimensional/NoSQL.",
    links: [
      { label: "Documentação PostgreSQL (SQL)", url: "https://www.postgresql.org/docs/current/sql.html" },
      { label: "SQL Tutorial — W3Schools", url: "https://www.w3schools.com/sql/" },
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
    re: /\b(tcp|udp|ip|ipv4|ipv6|arp|cidr|sub-?rede|dns|dhcp|http|https|ftp|ssh|snmp|bgp|ospf|vlan|mpls|osi|camada de transporte|camada de rede|roteador|switch|nat|proxy|vpn|load balancer|rest|grpc|websocket)\b/i,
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
    re: /\b(engenharia de software|requisitos|uml|diagrama de classes|caso de uso|design pattern|padr[oõ]es de projeto|singleton|factory|observer|adapter|facade|solid|coes[aã]o|acoplamento|tdd|bdd|teste unit[aá]rio|teste de integra[cç][aã]o|refatora[cç][aã]o|clean code|arquitetura de software|microsservi[cç]os|mvc|clean architecture|ddd|api rest|web service|soap|wsdl|sonarqube)\b/i,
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
    re: /\b(docker|kubernetes|k8s|pod|container|cont[eê]iner|terraform|ansible|iac|ci\/cd|jenkins|gitlab|github actions|iaas|paas|saas|serverless|lambda|aws|azure|gcp|nuvem|cloud|microsservi[cç]o|observabilidade|prometheus|grafana|opentelemetry|devsecops|hiperconvergentes?|service mesh)\b/i,
    tip: "Confirme o modelo de responsabilidade compartilhada (IaaS/PaaS/SaaS), objetos do Kubernetes e práticas de integração/entrega contínua.",
    links: [
      { label: "Documentação Kubernetes", url: "https://kubernetes.io/pt-br/docs/home/" },
      { label: "Documentação Docker", url: "https://docs.docker.com/" },
    ],
  },
  {
    subject: "Sistemas Operacionais & Linux",
    re: /\b(linux|unix|kernel|processo[s]?\s+(?:em execu|no linux|filho|pai|zumbi|bloqueado|pronto)|thread|deadlock|escalonamento de processo|mem[oó]ria virtual|pagina[cç][aã]o|sem[aá]foro|mutex|sistema de arquivos|ext4|ntfs|chmod|chown|grep|awk|sed|bash|shell|windows server|windows explorer|active directory|ldap)\b/i,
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
    re: /\b(tribut|ctn|icms|iss|ipi|irpf|irpj|cofins|pis|fato gerador|lan[cç]amento tribut|decad[eê]ncia|prescri[cç][aã]o|imunidade tribut|isen[cç][aã]o|cr[eé]dito tribut[aá]rio|substitui[cç][aã]o tribut[aá]ria|sped|nf-e|efd|simples nacional|reforma tribut|ibs|cbs|ec\s*132)\b/i,
    tip: "Confronte os dispositivos do CTN/CF: hipóteses de suspensão, extinção e exclusão do crédito tributário, competências e prazos decadenciais/prescricionais.",
    links: [
      { label: "CTN — Lei 5.172/1966 (Planalto)", url: "https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm" },
      { label: "Constituição Federal — Planalto", url: "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" },
    ],
  },
  {
    subject: "Direito Constitucional",
    re: /\b(constitui[cç][aã]o|cf\/?88|direitos fundamentais|rem[eé]dio constitucional|habeas corpus|mandado de seguran[cç]a|adi|adc|adpf|controle de constitucionalidade|poder legislativo|poder executivo|poder judici[aá]rio|compet[eê]ncia privativa|compet[eê]ncia concorrente|emenda constitucional|art\.\s*5[oº°]|art\.\s*37|presidencialismo|estado democr[aá]tico)\b/i,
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
    re: /\b(balan[cç]o patrimonial|dre|ativo circulante|passivo|patrim[oô]nio l[ií]quido|deprecia[cç][aã]o|amortiza[cç][aã]o|provis[aã]o|cpc|dfc|dva|nbct|auditoria|demonstra[cç][oõ]es cont[aá]beis|demonstra[cç][oõ]es financeiras|escritura[cç][aã]o mercantil|amostragem|evid[eê]ncia de auditoria|achado|risco de auditoria|materialidade|controle interno|coso|concilia[cç][aã]o|lan[cç]amento cont[aá]bil)\b/i,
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
    re: /\b(crase|concord[aâ]ncia|reg[eê]ncia|pontua[cç][aã]o|ora[cç][aã]o subordinada|pronome|coloca[cç][aã]o pronominal|pr[oó]clise|[eê]nclise|mes[oó]clise|coer[eê]ncia|coes[aã]o|sintaxe|morfologia|sem[aâ]ntica|infere-se|depreende-se|reescrita|v[ií]rgula|sujeito|predicado|voz passiva)\b/i,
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

// Cover / instruction / boilerplate detectors
const STRONG_COVER_PAGE_RE =
  /\b(leia atentamente as instru[cç][oõ]es|instru[cç][oõ]es gerais|sua prova|informa[cç][oõ]es gerais|caderno de quest[oõ]es cont[eé]m|n[aã]o ser[aã]o aceitas reclama[cç][oõ]es|comunique imediatamente ao fiscal|assinatura do candidato|dura[cç][aã]o da prova|folha de respostas.*ap[oó]s|espa[cç]o para rascunho|folha de rascunho|texto definitivo|n[aã]o haver[aá] substitui[cç][aã]o d[oe] cart[aã]o|ao receber o material, confira)\b/i;

const INSTRUCTION_LINE_RE =
  /\b(cart[aã]o[- ]?resposta|cart[aã]oresposta|folha de respostas|fiscal de sala|chefe de sala|n[aã]o ser[aã]o aceitas reclama[cç][oõ]es|comunique imediatamente ao fiscal|n[aã]o haver[aá] substitui[cç][aã]o|caderno de quest[oõ]es cont[eé]m|dura[cç][aã]o de \d+\s*\([^)]+\)\s*horas?|ao receber o material,?\s*confira|o preenchimento do cart[aã]o|aten[cç][aã]o:\s*o candidato deve|assinatura do candidato|leia atentamente as instru[cç][oõ]es|concurso p[uú]blico nacional unificado do governo federal edital|n[aã]o existem m[eé]todos f[aá]ceis para resolver problemas dif[ií]ceis|utilize o texto a seguir como motivador para a produ[cç][aã]o de sua reda[cç][aã]o|transcreva para a sua folha de respostas|permanecer em sala por|aparelho eletr[oô]nico|telefone celular|caneta esferogr[aá]fica|preencha a folha de respostas|somente ser[aã]o permitidos)\b/i;

const HARD_COVER_HEADING_RE =
  /^\s*(instru[cç][oõ]es|sua prova|informa[cç][oõ]es gerais|orienta[cç][oõ]es gerais|capa|aten[cç][aã]o)\s*[:\-–—]?\s*$/im;

const PURE_NON_OBJECTIVE_HEADING_RE =
  /^\s*(reda[cç][aã]o|prova discursiva|provas? discursivas?|quest[oõ]es discursivas?|estudo de caso|espa[cç]o para rascunho|folha de rascunho|rascunho|gabarito oficial|gabarito preliminar|gabarito definitivo|folha de texto definitivo)\s*$/im;

const BARCODE_NOISE_RE = /^(?:[Il|1!\s]{12,}|[_\-=~.·*]{6,}|\d{10,})$/;

const RUNNING_HEADER_RE =
  /^(?:caderno de prova\b.*|cebraspe\s*[–—\-|].*|concurso p[uú]blico nacional unificado\b.*|p[aá]g(?:ina)?\.?\s*\d+(?:\s*(?:de|\/)\s*\d+)?|\(?\s*correta\s*:\s*[a-e]\s*\)?|pcimarkpci.*|www\.[a-z0-9.-]+|tipo\s+\d+\s*[–—\-]?\s*(?:branca|verde|amarela|azul|rosa|cinza)?|prova\s+\d+\s*[-–—]\s*gabarito\s+\d+.*|modelo\s+tipo\s*[-–—]?\s*\d+|col[eé]gio\s+\d+\s+sala\s+\d+.*)$/i;

const DATE_CONTINUATION_RE =
  /^(?:de\s+)?(?:janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i;

const MEASURE_UNIT_RE =
  /^(?:horas?|hora|minutos?|min|seg\.|reais|real|metros?|km|kg|g|ml|l|cm|mm|anos?|meses|m[eê]s|dias?|pontos?|quest[oõ]es|itens|milh[oõ]es|milh[aã]o|bilh[oõ]es|bilh[aã]o|mil|%|por cento)(?![\p{L}\p{N}])/iu;

const CODE_TOKEN_RE =
  /^(?:(?:pipeline|agent|stages|stage|steps|script|def|var|let|const|return|function|public|private|protected|class|import|from|export|if|else|for|while|try|catch|finally|echo|sh|node|post|always|success|failure)(?![\p{L}\p{N}])|\{|\}|\)|;|\/\/|#)/iu;

const CEBRASPE_GROUP_INTRO_RE =
  /(?:julgue\s+os\s+(?:pr[oó]ximos\s+|seguintes\s+)?itens|julgue\s+os\s+itens\s+(?:a\s+seguir|subsecutivos|que\s+se\s+seguem|abaixo|acima|seguintes))/i;

const SECTION_START_RE =
  /(?:--\s*CONHECIMENTOS\s+(?:GERAIS|B[AÁ]SICOS|ESPEC[IÍ]FICOS)\s*--|^\s*CONHECIMENTOS\s+(?:GERAIS|B[AÁ]SICOS|ESPEC[IÍ]FICOS)\s*$|^\s*PROVA\s+OBJETIVA(?:\s+DE\s+CONHECIMENTOS.*)?\s*$|^\s*PROVA\s+[IVX]+\s*$)/im;

function getPdfPageCount(fullPath: string): number {
  const res = Bun.spawnSync(["pdfinfo", fullPath], { stdout: "pipe", stderr: "pipe" });
  if (res.exitCode !== 0) return 0;
  const m = res.stdout.toString().match(/^Pages:\s+(\d+)/m);
  return m ? parseInt(m[1]!, 10) : 0;
}

function pdfToTextPages(relPath: string): string[] {
  const full = path.join(LIBRARY_DIR, relPath);
  const rawRes = Bun.spawnSync(["pdftotext", "-raw", full, "-"], { stdout: "pipe", stderr: "pipe" });
  const rawText = rawRes.exitCode === 0 ? rawRes.stdout.toString() : "";
  if (rawText.trim().length >= 500) {
    return rawText.split("\f");
  }
  const defRes = Bun.spawnSync(["pdftotext", full, "-"], { stdout: "pipe", stderr: "pipe" });
  const defText = defRes.exitCode === 0 ? defRes.stdout.toString() : "";
  if (defText.trim().length >= 500) {
    return defText.split("\f");
  }
  return [];
}

function pdfToOcrPages(relPath: string, maxPages = 35): string[] {
  const full = path.join(LIBRARY_DIR, relPath);
  const totalPages = getPdfPageCount(full);
  const limit = totalPages > 0 ? Math.min(totalPages, maxPages) : maxPages;
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "pdf-exp-ocr-"));
  try {
    const prefix = path.join(tmpDir, "p");
    const render = Bun.spawnSync(["pdftoppm", "-png", "-r", "180", "-l", String(limit), full, prefix], {
      stdout: "pipe",
      stderr: "pipe",
    });
    if (render.exitCode !== 0) return [];
    const imgs = readdirSync(tmpDir).filter((f) => f.endsWith(".png")).sort();
    const out: string[] = [];
    for (const img of imgs) {
      const r = Bun.spawnSync(["tesseract", path.join(tmpDir, img), "stdout", "--psm", "3", "-l", "por"], {
        stdout: "pipe",
        stderr: "pipe",
      });
      out.push(r.exitCode === 0 ? r.stdout.toString() : "");
    }
    return out;
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

function countPattern(text: string, re: RegExp): number {
  const m = text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"));
  return m ? m.length : 0;
}

function stripInlineBarcodePrefix(line: string): string {
  // FCC scanned headers sometimes prepend barcode artifacts like "Illllllll IIIIII llll Caderno de Prova ..."
  let cleaned = line.replace(/^(?:[Il|]{2,}\s+){2,}/, "").trim();
  cleaned = cleaned.replace(/^Caderno de Prova\b[^_]*_{2,}\s*/i, "").trim();
  cleaned = cleaned.replace(/^Caderno de Prova\s+['’"][^'’"]+['’"],?\s*Tipo\s*\d+\s*/i, "").trim();
  cleaned = cleaned.replace(/^[\dIl|]+\s+(?:[Il|]{2,}\s+){2,}Caderno de Prova\b.*$/i, "").trim();
  cleaned = cleaned.replace(/_{4,}/g, " ").trim();
  return cleaned;
}

function cleanPageLines(pageText: string): string[] {
  const rawLines = pageText.split(/\r?\n/);
  const out: string[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    let line = (rawLines[i] || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
    if (!line) {
      if (out.length > 0 && out[out.length - 1] !== "") out.push("");
      continue;
    }
    line = stripInlineBarcodePrefix(line);
    if (!line) continue;
    if (BARCODE_NOISE_RE.test(line)) continue;
    if (RUNNING_HEADER_RE.test(line)) continue;
    if (/^\(\s*correta\s*:\s*[a-e]\s*\)$/i.test(line)) continue;
    // Skip trailing standalone page barcode / vertical watermark fragments
    if (line.length <= 2 && /^[_|\\\/.,;:'"•·\-]+$/.test(line)) continue;
    // Skip repeated "Caderno de Prova ..." mixed with OCR noise
    if (/caderno de prova/i.test(line) && /tipo\s*0*\d+/i.test(line)) continue;
    out.push(line);
  }
  return out;
}

function isPureCoverOrInstructionPage(rawPage: string, pageIdx: number, mode: "abcde" | "abcd" | "ce", startNum: number): boolean {
  const txt = rawPage.trim();
  if (txt.length < 30) return true;

  const coverHits = countPattern(txt, STRONG_COVER_PAGE_RE);
  const instructionLineHits = countPattern(txt, INSTRUCTION_LINE_RE);
  const hasCoverHeading = HARD_COVER_HEADING_RE.test(txt);
  const hasSectionStart = SECTION_START_RE.test(txt);
  const hasQuestaoLabels = countPattern(txt, /^\s*QUEST[ÃA]O\s+\d{1,3}\b/im);
  const hasOptionGroups = countPattern(txt, /^\s*\(?A\)?[.)]\s+\S/im);
  const hasCebraspePrompt = CEBRASPE_GROUP_INTRO_RE.test(txt);

  // Explicit cover / instruction page (no real questions on it)
  if (hasCoverHeading && hasQuestaoLabels === 0 && hasOptionGroups === 0 && !hasCebraspePrompt) {
    return true;
  }
  if ((coverHits >= 2 || instructionLineHits >= 2) && hasQuestaoLabels === 0 && hasOptionGroups < 2 && !hasCebraspePrompt) {
    return true;
  }
  // On page 1 (index 0), be extra conservative: skip if it has ANY cover signal unless it clearly starts real questions
  if (pageIdx === 0) {
    const hasStrongExamStart =
      hasQuestaoLabels >= 2 ||
      hasOptionGroups >= 2 ||
      (mode === "ce" && hasCebraspePrompt) ||
      (mode === "ce" && startNum > 20 && countPattern(txt, new RegExp(`^\\s*${startNum}\\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]`, "m")) >= 1);
    if (!hasStrongExamStart && (coverHits >= 1 || instructionLineHits >= 1 || hasCoverHeading || !hasSectionStart)) {
      // Wait: if page 1 has neither cover signals nor strong question signals, check if it's a title/cover sheet
      if (coverHits >= 1 || instructionLineHits >= 1 || hasCoverHeading) return true;
      if (txt.length < 1800 && /edital|concurso p[uú]blico|cargo:|prova objetiva|tipo\s+\d/i.test(txt)) return true;
    }
  }

  // Skip pure Redação / Discursiva / Rascunho / Gabarito table pages
  if (PURE_NON_OBJECTIVE_HEADING_RE.test(txt)) {
    const hasObjectiveContent = hasQuestaoLabels >= 1 || hasOptionGroups >= 2 || hasCebraspePrompt;
    if (!hasObjectiveContent) return true;
  }

  // Skip trailing FURB/etc. answer key table page (many "01 C 02 D" or standalone letters)
  if (pageIdx >= 3 && hasQuestaoLabels === 0 && hasOptionGroups === 0) {
    const letterDensity = countPattern(txt, /\b[A-E]\b/g);
    const numCount = countPattern(txt, /\b\d{1,3}\b/g);
    if (/gabarito/i.test(txt) && numCount >= 20 && letterDensity >= 20 && txt.length < 3500) {
      return true;
    }
  }

  return false;
}

function stripMixedPagePreamble(lines: string[]): string[] {
  // Some Cebraspe exams put 3-6 bulleted instruction lines right above "-- CONHECIMENTOS GERAIS --" on page 2
  const limit = Math.min(lines.length, 40);
  let instructionHits = 0;
  let cutIdx = -1;
  for (let i = 0; i < limit; i++) {
    const l = lines[i]!;
    if (INSTRUCTION_LINE_RE.test(l) || /^•\s/.test(l) || /folha de respostas/i.test(l) || /c[oó]digo\s+[ce]\b/i.test(l)) {
      instructionHits++;
    }
    if (
      instructionHits >= 1 &&
      (SECTION_START_RE.test(l) || CEBRASPE_GROUP_INTRO_RE.test(l))
    ) {
      cutIdx = CEBRASPE_GROUP_INTRO_RE.test(l) ? i : i + 1;
      break;
    }
  }
  return cutIdx > 0 ? lines.slice(cutIdx) : lines;
}

function normalizeFlattenedText(s: string): string {
  // Rejoin hyphenated line breaks: "observando-\n-se" -> "observando-se", "apre-\nsenta" -> "apresenta"
  let t = s
    .replace(/([a-zA-ZÀ-ÿ])-\s*\n\s*-([a-zA-ZÀ-ÿ])/g, "$1-$2")
    .replace(/([a-zA-ZÀ-ÿ])-\s*\n\s*([a-zà-ÿ])/g, "$1$2")
    .replace(/\f/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return t;
}

function detectOptionBlockAhead(lines: string[], startIdx: number, maxLookahead = 40): boolean {
  const end = Math.min(lines.length, startIdx + maxLookahead);
  let foundA = false;
  let foundB = false;
  for (let i = startIdx; i < end; i++) {
    const l = lines[i]!.trim();
    if (/^\(?A\)?[.)\-–—:]\s*\S/.test(l)) foundA = true;
    else if (foundA && /^\(?B\)?[.)\-–—:]\s*\S/.test(l)) foundB = true;
    if (foundA && foundB) return true;
  }
  return false;
}

interface FilteredDoc {
  lines: string[];
  linePageIdx: number[];
  firstQuestionPage: number;
  skippedPages: number[];
}

function buildFilteredDoc(pages: string[], mode: "abcde" | "abcd" | "ce", startNum: number): FilteredDoc {
  const lines: string[] = [];
  const linePageIdx: number[] = [];
  const skippedPages: number[] = [];
  let firstQuestionPage = -1;

  for (let p = 0; p < pages.length; p++) {
    const rawPage = pages[p] || "";
    const skip = isPureCoverOrInstructionPage(rawPage, p, mode, startNum);
    if (skip) {
      skippedPages.push(p + 1);
      continue;
    }
    let pLines = cleanPageLines(rawPage);
    if (firstQuestionPage === -1) {
      pLines = stripMixedPagePreamble(pLines);
      firstQuestionPage = p + 1;
    } else {
      // Stop if we hit a trailing discursiva/rascunho section after objective questions started
      if (pLines.length > 0 && pLines.slice(0, 5).some((l) => PURE_NON_OBJECTIVE_HEADING_RE.test(l))) {
        const pageJoined = pLines.join("\n");
        const hasMoreObjective =
          countPattern(pageJoined, /^\s*QUEST[ÃA]O\s+\d{1,3}\b/im) >= 1 ||
          countPattern(pageJoined, /^\s*\(?A\)?[.)]\s+\S/im) >= 2;
        if (!hasMoreObjective) {
          skippedPages.push(p + 1);
          continue;
        }
      }
    }
    for (const l of pLines) {
      lines.push(l);
      linePageIdx.push(p);
    }
    // Page break sentinel (blank line)
    if (lines.length > 0 && lines[lines.length - 1] !== "") {
      lines.push("");
      linePageIdx.push(p);
    }
  }

  return { lines, linePageIdx, firstQuestionPage, skippedPages };
}

function collectCandidates(doc: FilteredDoc, startNum: number, endNum: number, mode: "abcde" | "abcd" | "ce"): CandidateMarker[] {
  const { lines, linePageIdx } = doc;
  const candidates: CandidateMarker[] = [];

  // Detect if document uses explicit "QUESTÃO N" labels heavily
  let explicitCount = 0;
  for (const l of lines) {
    if (/^QUEST[ÃA]O\s+0*\d{1,3}\b/i.test(l)) explicitCount++;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.trim();
    if (!line) continue;

    let num = -1;
    let tier: 1 | 2 | 3 | 4 = 1;
    let rest = "";

    // Tier 4: Explicit "QUESTÃO 01", "Questão 12:"
    const mq = line.match(/^QUEST[ÃA]O\s+0*(\d{1,3})\b[\s.:–—-]*(.*)$/i);
    if (mq) {
      num = parseInt(mq[1]!, 10);
      tier = 4;
      rest = (mq[2] || "").trim();
    }

    // Tier 3: "12. Text...", "01. Text...", "12) Text...", "01- Text..." / "01 - Text..."
    if (num < 0 && explicitCount < 10) {
      const mp = line.match(/^0*(\d{1,3})\s*(?:[.)]\s*|[-–—]\s*)(.+)$/);
      if (mp) {
        const candidateRest = mp[2]!.trim();
        if (
          /^[\p{Lu}"'(«¿¡]/u.test(candidateRest) &&
          !DATE_CONTINUATION_RE.test(candidateRest) &&
          !MEASURE_UNIT_RE.test(candidateRest) &&
          !CODE_TOKEN_RE.test(candidateRest) &&
          !/^\d/.test(candidateRest)
        ) {
          num = parseInt(mp[1]!, 10);
          tier = 3;
          rest = candidateRest;
        }
      }
    }

    // Tier 2: Cebraspe inline unpunctuated "101 ARP é um protocolo..." (or no-space "102As arquiteturas...")
    if (num < 0 && (mode === "ce" || explicitCount < 5)) {
      const mi =
        line.match(/^0*(\d{1,3})\s+([\p{Lu}"'(«¿¡].{8,})$/u) ||
        (mode === "ce" ? line.match(/^0*(\d{1,3})([\p{Lu}][\p{Ll}].{8,})$/u) : null);
      if (mi) {
        const candidateRest = mi[2]!.trim();
        if (
          !DATE_CONTINUATION_RE.test(candidateRest) &&
          !MEASURE_UNIT_RE.test(candidateRest) &&
          !CODE_TOKEN_RE.test(candidateRest) &&
          !/^(?:TIPO|EDITAL|PROVA|BLOCO|CADERNO|SALA|ORDEM|QUEST[ÃA]O|GABARITO|P[ÁA]G|CONCURSO|MINIST[ÉE]RIO|SECRETARIA|BANCA|CARGO|INSCRI[ÇC][ÃA]O|NO\s+DO)\b/i.test(candidateRest) &&
          !/^[-–—]/.test(candidateRest)
        ) {
          num = parseInt(mi[1]!, 10);
          tier = mode === "ce" ? 3 : 2;
          rest = candidateRest;
        }
      }
    }

    // Tier 2b: Cebraspe trailing item number ("Os resultados abrangentes... 51")
    if (num < 0 && mode === "ce") {
      const mt = line.match(/^([\p{Lu}"'(«].{18,}?)\s+0*(\d{1,3})$/u);
      if (mt) {
        const candidateRest = mt[1]!.trim();
        if (!/(?:\bart\.?|\bn\.?[oº°]?|\blei|\binciso|\bitem|\bp[aá]g\.?|\bde|\bno|\bna|§)$/i.test(candidateRest)) {
          num = parseInt(mt[2]!, 10);
          tier = 3;
          rest = candidateRest;
        }
      }
    }

    // Tier 1: Standalone question number on its own line (CNU/FGV, some FCC/Cebraspe)
    if (num < 0 && explicitCount < 10) {
      const ms = line.match(/^(0?\d{1,3})$/);
      if (ms) {
        const isZeroPaddedShort = /^0\d$/.test(ms[1]!); // e.g. code line numbers "01", "02", "03"
        let nextLineIdx = i + 1;
        while (nextLineIdx < lines.length && !lines[nextLineIdx]!.trim()) nextLineIdx++;
        const nextLine = (lines[nextLineIdx] || "").trim();
        const prevLine = i > 0 ? (lines[i - 1] || "").trim() : "";

        const nextLooksLikeProse =
          nextLine.length >= 16 &&
          !/^\d+$/.test(nextLine) &&
          !DATE_CONTINUATION_RE.test(nextLine) &&
          !CODE_TOKEN_RE.test(nextLine) &&
          !RUNNING_HEADER_RE.test(nextLine) &&
          !/^(?:CONCURSO P[ÚU]BLICO|EDITAL|PROVA\s+\d|BLOCO\s+\d|CARGO|NOME DO|ASSINATURA|INSTRU[ÇC][ÕO]ES|SALA|ORDEM|TIPO\b|COL[ÉE]GIO)/i.test(nextLine);

        // Reject standalone line inside code block numbering (consecutive zero-padded numbers)
        const prevIsZeroPaddedNum = /^0\d$/.test(prevLine);
        const nextIsZeroPaddedNum = /^0\d$/.test(nextLine);

        // FCC sometimes puts standalone "1." on its own line
        if (!isZeroPaddedShort && !prevIsZeroPaddedNum && !nextIsZeroPaddedNum && nextLooksLikeProse) {
          num = parseInt(ms[1]!, 10);
          tier = 1;
          rest = "";
        }
      }
    }

    if (num < startNum || num > endNum) continue;

    // Also match standalone "1." / "12." with nothing else on the line (common in FCC!)
    const standaloneDot = line.match(/^0*(\d{1,3})\s*[.)]\s*$/);
    if (standaloneDot && explicitCount < 10) {
      // handled below if not already matched
    }

    const previewLines: string[] = [];
    if (rest) previewLines.push(rest);
    for (let j = i + 1; j < Math.min(lines.length, i + 6) && previewLines.join(" ").length < 220; j++) {
      const l = lines[j]!.trim();
      if (l) previewLines.push(l);
    }
    const preview = previewLines.join(" ");
    const looksLikeInstruction = INSTRUCTION_LINE_RE.test(preview);
    const hasOptionsAhead = mode !== "ce" ? detectOptionBlockAhead(lines, i + 1, 45) : false;

    candidates.push({
      num,
      lineIdx: i,
      pageIdx: linePageIdx[i] || 0,
      tier,
      firstLineRest: rest,
      preview,
      hasOptionsAhead,
      looksLikeInstruction,
    });
  }

  // Also add standalone "12." / "12)" lines if not already captured at same lineIdx
  const usedLines = new Set(candidates.map((c) => c.lineIdx));
  if (explicitCount < 10) {
    for (let i = 0; i < lines.length; i++) {
      if (usedLines.has(i)) continue;
      const line = lines[i]!.trim();
      const msDot = line.match(/^0*(\d{1,3})\s*[.)]\s*$/);
      if (!msDot) continue;
      const num = parseInt(msDot[1]!, 10);
      if (num < startNum || num > endNum) continue;
      let nextLineIdx = i + 1;
      while (nextLineIdx < lines.length && !lines[nextLineIdx]!.trim()) nextLineIdx++;
      const nextLine = (lines[nextLineIdx] || "").trim();
      if (nextLine.length < 12 || /^\d+$/.test(nextLine)) continue;
      const preview = lines.slice(nextLineIdx, Math.min(lines.length, nextLineIdx + 5)).join(" ");
      candidates.push({
        num,
        lineIdx: i,
        pageIdx: linePageIdx[i] || 0,
        tier: 3,
        firstLineRest: "",
        preview,
        hasOptionsAhead: mode !== "ce" ? detectOptionBlockAhead(lines, nextLineIdx, 45) : false,
        looksLikeInstruction: INSTRUCTION_LINE_RE.test(preview),
      });
    }
  }

  candidates.sort((a, b) => a.lineIdx - b.lineIdx || b.tier - a.tier);
  return candidates;
}

function candidateBaseScore(c: CandidateMarker, mode: "abcde" | "abcd" | "ce"): number {
  let score = c.tier * 12;
  if (c.looksLikeInstruction) score -= 120;
  if (mode !== "ce" && c.hasOptionsAhead) score += 10;
  if (mode === "ce" && c.preview.length >= 45) score += 6;
  // Slightly prefer candidates that appear after page 1 when tied (cover risk)
  if (c.pageIdx >= 1 && c.tier <= 3) score += 2;
  return score;
}

function selectMonotonicMarkers(candidates: CandidateMarker[], mode: "abcde" | "abcd" | "ce"): CandidateMarker[] {
  const usable = candidates.filter((c) => !c.looksLikeInstruction);
  if (usable.length === 0) return [];

  // Deduplicate exact same (lineIdx) keeping highest tier
  const byLine = new Map<number, CandidateMarker>();
  for (const c of usable) {
    const prev = byLine.get(c.lineIdx);
    if (!prev || c.tier > prev.tier) byLine.set(c.lineIdx, c);
  }
  const arr = [...byLine.values()].sort((a, b) => a.lineIdx - b.lineIdx);

  // If document has lots of explicit Tier 4 ("QUESTÃO N") markers, restrict primarily to Tier 4
  const t4Count = arr.filter((c) => c.tier === 4).length;
  const active = t4Count >= 10 ? arr.filter((c) => c.tier === 4) : arr;

  // Dynamic Programming: maximum-score strictly increasing chain (num increases AND lineIdx increases)
  const n = active.length;
  const dp = new Array<number>(n);
  const parent = new Array<number>(n).fill(-1);

  for (let i = 0; i < n; i++) {
    const cur = active[i]!;
    const base = candidateBaseScore(cur, mode);
    dp[i] = base;

    // Look back at a bounded window for performance and locality
    const lookbackStart = Math.max(0, i - 180);
    for (let j = i - 1; j >= lookbackStart; j--) {
      const prev = active[j]!;
      if (prev.num >= cur.num) continue;
      if (prev.lineIdx >= cur.lineIdx) continue;
      const numGap = cur.num - prev.num;
      const lineGap = cur.lineIdx - prev.lineIdx;

      let trans = 0;
      if (numGap === 1) trans += 18;
      else if (numGap <= 3) trans += 8;
      else if (numGap <= 8) trans += 2;
      else trans -= Math.min(12, Math.floor(numGap / 4));

      // Penalize suspiciously tiny line gaps between consecutive questions (e.g. numbered list items)
      if (mode !== "ce" && lineGap < 3) trans -= 15;
      else if (mode === "ce" && lineGap < 2) trans -= 8;

      const candScore = dp[j]! + base + trans;
      if (candScore > dp[i]!) {
        dp[i] = candScore;
        parent[i] = j;
      }
    }
  }

  let bestIdx = 0;
  for (let i = 1; i < n; i++) {
    if (dp[i]! > dp[bestIdx]!) bestIdx = i;
  }

  const chain: CandidateMarker[] = [];
  for (let k = bestIdx; k !== -1; k = parent[k]!) {
    chain.push(active[k]!);
  }
  chain.reverse();
  return chain;
}

function cleanQuestionBlock(rawBlock: string, mode: "abcde" | "abcd" | "ce"): string {
  const lines = rawBlock.split(/\r?\n/);
  const kept: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!.trim();
    if (!l) {
      if (kept.length > 0 && kept[kept.length - 1] !== "") kept.push("");
      continue;
    }
    if (BARCODE_NOISE_RE.test(l)) continue;
    if (RUNNING_HEADER_RE.test(l)) continue;
    if (/^\(\s*correta\s*:\s*[a-e]\s*\)$/i.test(l)) continue;
    if (PURE_NON_OBJECTIVE_HEADING_RE.test(l) && kept.length >= 2) break;
    // On Cebraspe items, stop if we run into the intro command for the NEXT block of items
    if (mode === "ce" && kept.length >= 1 && CEBRASPE_GROUP_INTRO_RE.test(l)) break;
    if (mode === "ce" && kept.length >= 1 && SECTION_START_RE.test(l)) break;
    kept.push(l);
  }
  // Remove trailing section intro lines ("A respeito do Serverless Framework...") on Cebraspe
  if (mode === "ce") {
    while (kept.length > 1) {
      const last = kept[kept.length - 1]!;
      if (!last || /^(?:a respeito d|em rela[cç][aã]o [aà]|considerando\b|com rela[cç][aã]o\b|no que se refere\b|acerca d)/i.test(last)) {
        // Only trim if there's already substantial text before it
        const restLen = kept.slice(0, -1).join(" ").length;
        if (restLen >= 45 && !/[.!?]$/.test(last)) {
          kept.pop();
          continue;
        }
        if (restLen >= 45 && /julgue os/i.test(last)) {
          kept.pop();
          continue;
        }
      }
      break;
    }
  }
  return normalizeFlattenedText(kept.join("\n")).slice(0, 2200);
}

function extractQuestionBlocks(
  pages: string[],
  startNum: number,
  endNum: number,
  mode: "abcde" | "abcd" | "ce",
): { blocks: Map<number, string>; skippedPages: number[]; firstQuestionPage: number } {
  const doc = buildFilteredDoc(pages, mode, startNum);
  const candidates = collectCandidates(doc, startNum, endNum, mode);
  const chain = selectMonotonicMarkers(candidates, mode);

  const blocks = new Map<number, string>();
  const maxLinesPerQuestion = mode === "ce" ? 28 : 55;
  const chainPageByNum = new Map<number, number>();
  const allMarkerLines = new Set(candidates.filter((c) => !c.looksLikeInstruction).map((c) => c.lineIdx));

  for (let idx = 0; idx < chain.length; idx++) {
    const cur = chain[idx]!;
    const nextIdx = idx + 1 < chain.length ? chain[idx + 1]!.lineIdx : Math.min(doc.lines.length, cur.lineIdx + maxLinesPerQuestion);
    const endIdx = Math.min(nextIdx, cur.lineIdx + maxLinesPerQuestion);
    const slice = doc.lines.slice(cur.lineIdx + 1, endIdx);
    const raw = [cur.firstLineRest, ...slice].join("\n");
    const cleaned = cleanQuestionBlock(raw, mode);

    // Final safety guard: never store cover-page instructions as a question
    if (cleaned.length < 15) continue;
    if (INSTRUCTION_LINE_RE.test(cleaned.slice(0, 280))) continue;

    blocks.set(cur.num, cleaned);
    chainPageByNum.set(cur.num, cur.pageIdx);
  }

  // Gap-recovery pass: handle PDFs where `pdftotext -raw` emitted column 2 before column 1 on a page
  // (e.g. BB Q29/Q30 before Q28, CNU Q9/Q10 before Q8). Strictly bounded to neighboring question pages.
  for (let q = startNum; q <= endNum; q++) {
    if (blocks.has(q)) continue;
    let minPage = 0;
    let maxPage = pages.length;
    for (let p = q - 1; p >= startNum; p--) {
      if (chainPageByNum.has(p)) {
        minPage = chainPageByNum.get(p)!;
        break;
      }
    }
    for (let n = q + 1; n <= endNum; n++) {
      if (chainPageByNum.has(n)) {
        maxPage = chainPageByNum.get(n)!;
        break;
      }
    }
    const localCands = candidates
      .filter((c) => c.num === q && !c.looksLikeInstruction && c.pageIdx >= minPage && c.pageIdx <= maxPage)
      .sort((a, b) => candidateBaseScore(b, mode) - candidateBaseScore(a, mode));
    const best = localCands[0];
    if (!best) continue;

    // Stop at the next question marker line (even if out-of-order) or page change
    let endIdx = Math.min(doc.lines.length, best.lineIdx + maxLinesPerQuestion);
    for (let li = best.lineIdx + 1; li < endIdx; li++) {
      if (allMarkerLines.has(li) && li - best.lineIdx >= (mode === "ce" ? 1 : 3)) {
        endIdx = li;
        break;
      }
      if ((doc.linePageIdx[li] ?? best.pageIdx) > best.pageIdx && li - best.lineIdx >= (mode === "ce" ? 2 : 6)) {
        endIdx = li;
        break;
      }
    }
    const raw = [best.firstLineRest, ...doc.lines.slice(best.lineIdx + 1, endIdx)].join("\n");
    const cleaned = cleanQuestionBlock(raw, mode);
    if (cleaned.length < 15) continue;
    if (INSTRUCTION_LINE_RE.test(cleaned.slice(0, 280))) continue;
    blocks.set(q, cleaned);
  }

  return { blocks, skippedPages: doc.skippedPages, firstQuestionPage: doc.firstQuestionPage };
}

function findOptionPositions(block: string): Array<{ letter: string; start: number; bodyStart: number }> {
  const found: Array<{ letter: string; start: number; bodyStart: number }> = [];
  const expected = ["A", "B", "C", "D", "E"];
  let searchFrom = 0;

  for (const letter of expected) {
    const slice = block.slice(searchFrom);
    // Match option marker at line start (or beginning of block)
    const re = new RegExp(`(?:^|\\n)\\s*(?:\\(${letter}\\)|${letter}[.)\\-–—:])\\s+`, "m");
    const m = slice.match(re);
    if (!m || m.index === undefined) {
      if (letter === "E" && found.length === 4) break;
      break;
    }
    const start = searchFrom + m.index;
    const bodyStart = start + m[0].length;
    found.push({ letter, start, bodyStart });
    searchFrom = bodyStart;
  }

  // Only trust sequential options if we matched at least A, B, C
  return found.length >= 3 ? found : [];
}

function extractOptionText(block: string, ans: string): string {
  if (!block || !/^[A-E]$/.test(ans)) return "";
  const opts = findOptionPositions(block);
  if (opts.length > 0) {
    const idx = opts.findIndex((o) => o.letter === ans);
    if (idx !== -1) {
      const start = opts[idx]!.bodyStart;
      const end = idx + 1 < opts.length ? opts[idx + 1]!.start : block.length;
      return block.slice(start, end).replace(/\s+/g, " ").trim().slice(0, 280);
    }
  }
  return "";
}

function makeSnippet(block: string, mode: "abcde" | "abcd" | "ce"): string {
  if (!block) return "";
  let stem = block;
  if (mode !== "ce") {
    const opts = findOptionPositions(block);
    if (opts.length > 0) {
      stem = block.slice(0, opts[0]!.start);
    } else {
      stem = block.split(/(?:^|\n)\s*\(?A\)?[.)\-–—:]\s+/)[0] || block;
    }
  }
  const flat = stem.replace(/\s+/g, " ").trim();
  if (flat.length <= 360) return flat;
  return flat.slice(0, 357).trimEnd() + "...";
}

function toUnicodeWordBoundary(source: string): string {
  // Replace JS ASCII \b (which treats accented Portuguese letters like á/ç/ã as \W!)
  // with Unicode letter/digit lookarounds so "grafo" never matches inside "parágrafo".
  let s = source;
  if (s.startsWith("\\b")) s = "(?<![\\p{L}\\p{N}])" + s.slice(2);
  if (s.endsWith("\\b")) s = s.slice(0, -2) + "(?![\\p{L}\\p{N}])";
  return s;
}

function detectTopic(text: string): TopicRule {
  let bestRule: TopicRule | null = null;
  let bestScore = 0;
  for (const rule of TOPIC_RULES) {
    const gRe = new RegExp(toUnicodeWordBoundary(rule.re.source), "giu");
    const matches = text.match(gRe);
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
    const targetQs: number[] = [];
    for (let q = entry.startNum; q <= endNum; q++) {
      const ex = existingDoc[String(q)];
      if (!ex) {
        targetQs.push(q);
      } else if (FORCE && ex.generatedBy !== "llm" && (FORCE_OCR || ex.method !== "tesseract-ocr")) {
        targetQs.push(q);
      }
    }
    if (targetQs.length === 0) {
      examsSkipped++;
      continue;
    }

    const rel = decodeURIComponent(docUrl.replace(/^\/pdfs\//, ""));
    const full = path.join(LIBRARY_DIR, rel);
    if (!existsSync(full)) continue;

    let method: "pdftotext" | "tesseract-ocr" = "pdftotext";
    let pages = pdfToTextPages(rel);
    if (pages.length === 0) {
      method = "tesseract-ocr";
      pages = pdfToOcrPages(rel);
    }

    const { blocks, skippedPages, firstQuestionPage } = extractQuestionBlocks(pages, entry.startNum, endNum, entry.mode);
    const docItems: Record<string, QuestionExplanation> = { ...existingDoc };

    let withSnippet = 0;
    for (const q of targetQs) {
      const k = String(q);
      const ans = entry.key[k] || "";
      const block = blocks.get(q) || "";
      const snippet = makeSnippet(block, entry.mode);
      if (snippet) withSnippet++;
      const optText = entry.mode === "ce" ? "" : extractOptionText(block, ans);
      const topic = detectTopic(block || snippet);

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
    const skipNote = skippedPages.length > 0 ? ` skip=[${skippedPages.join(",")}]` : "";
    console.log(
      `SYNC [${method}] ${rel} -> ${withSnippet}/${targetQs.length} snippets (p${firstQuestionPage}+${skipNote})`,
    );
  }

  mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const tmp = `${OUT_FILE}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(store));
  renameSync(tmp, OUT_FILE);
  console.log(`\nConcluído: ${examsProcessed} prova(s) processada(s), ${examsSkipped} já completa(s), +${questionsAdded} explicação(ões) salva(s) em ${OUT_FILE}`);
}

main();
