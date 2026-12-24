# Material de Estudo — TCU / AUFC (2025 • Cebraspe)

> **Cargo / Bloco:** Auditor Federal de Controle Externo (AUFC) — Área Controle Externo / Orientação: Auditoria de Tecnologia da Informação
> **Banca:** Cebraspe (Certo / Errado — 200 itens)
> **Ano:** Edital 2025 (aplicação em 22/02/2026)
> **Base de análise:** `02_prova_objetiva_basicos.pdf` (itens 1–100), `03_prova_objetiva_especificos_ti.pdf` (itens 101–200), `04_prova_discursiva.pdf` (3 questões + Peça de Natureza Técnica) e `07_padrao_resposta_discursiva.pdf` (padrões definitivos e quesitos).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
| --- | --- | --- |
| Básicos — Português e Inglês (1–30) | Harari (*dataísmo*), Pe. António Vieira (*Sermão do bom ladrão*), regência, coesão, crase/vírgulas; Inglês: *electoral accountability* (Keohane, Tocqueville, Mill) e IA em governança financeira pública | Média (30 itens) |
| Básicos — Lógica, Controle e Direito (31–85) | Argumentação e falácias em auditoria; CPI, controle administrativo/hierárquico, legalidade × mérito; parecer prévio e competências do TCU/TCEs; LIA (Lei nº 8.429/1992, sucessores, ANPC); jurisdição una, MS e ação popular; NGP, liderança, Scrum Master, BPMN, EAP/TAP, ESG; poder constituinte, constituições rígidas, licença-paternidade, repartição de competências; Lei nº 14.133/2021 e Decreto nº 11.462/2023 (SRP); PAD/Lei nº 8.112/1990; OSCIP; atos administrativos | Alta (55 itens) |
| Básicos — Auditoria Governamental (86–100) | Auditoria operacional, conformidade e financeira; inspeção vs. levantamento; NBASP-100; matriz de planejamento, revisão analítica, circularização, materialidade e risco; evidências circunstanciais, achados sem dano financeiro e recomendações | Alta (15 itens) |
| Específicos — Infra, Redes e ITIL v4 (101–112, 191–192) | ARP, hiperconvergência, LFS, hardening de DC (MFA), OSPF/IPv6, Wi-Fi 6 (802.11ax/OFDMA), modelo OSI; ITIL v4 (incidentes × problemas, CMDB/federação, SVC, SVS, 4 dimensões, princípio *progredir iterativamente*) | Alta (14 itens) |
| Específicos — Dados, Nuvem, DevOps e APIs (113–136, 155–162) | CSV, REST *stateless*, MongoDB, SQL Server PolyBase; DW, Data Lake, Data Mesh, CI/CD; governança de dados, AWS S3/IAM, PaaS, FinOps, multicloud, *lift and shift*, LGPD em nuvem; Serverless Framework, `ProcessPoolExecutor`, Service Mesh (CCC), JWT, versionamento REST, Docker multi-stage, ElasticSearch/Eland, DevSecOps, GitHub Actions, Grafana, Java *nests*, SonarQube Quality Gate | Altíssima (32 itens) |
| Específicos — Segurança da Informação (137–154) | *Malware/backdoor/keylogger fileless*, SAML 2.0 × OAuth2, *privacy by default*, proxy + SIEM, validação client-side vs. TLS, MFA, IPS × SIEM, MITRE ATT&CK, NIST CSF × CIS Controls, contenção de incidentes, menor privilégio, TLS + simétrica em repouso, ARP spoofing, Docker × K8s, serverless, Zero Trust, RBAC | Alta (18 itens) |
| Específicos — IA, PNL, Multiagentes e MLOps (163–176) | Explicabilidade × interpretabilidade, discriminação algorítmica (*proxies*), sistemas multiagentes (emergência), NER supervisionado, pré-processamento em Transformers, Word2Vec, MLOps (orquestração, versionamento/rollback), RL vs. não supervisionado vs. supervisionado, validação fora do treino | Alta (14 itens) |
| Específicos — Contratações de TIC, COBIT e Ágeis (177–190, 193–200) | ETP × TR, fábrica de software (PF), cessão de direitos patrimoniais, SaaS, sanções/reequilíbrio/SLA, Lei 14.133/2021 + Decreto 10.024/2019 (pregão eletrônico) + IN SGD/ME nº 94/2022 + LGPD; COBIT 2019 (40 objetivos, 5 domínios, governança × gestão); TDD (*red-green-refactor*), DDD (*bounded context*), Daily Scrum, BDD (Gherkin), Kanban (*lead time*) | Altíssima (22 itens) |
| Discursiva — 3 Questões + Peça Técnica (60 pts) | Q1: Responsabilidade civil + TCU; Q2: Segurança em MLOps na nuvem; Q3: Scrum (PO/SM) + TDD + DDD; Peça: Parecer técnico sobre 3 achados em contratação SaaS | Altíssima (60 pontos) |

## Resumo Direcionado

### Controle, Direito, Gestão e Auditoria (Itens 31–100)

- **Argumentação em auditoria (31–36):** relatórios devem expor a **linha argumentativa** (não só conclusões); *"todos os órgãos relevantes usam"* é falácia/apelo popular (*ad populum*); *"é a melhor porque não achamos outra"* sem método analítico também é falácia.
- **Controle Externo e TCU (37–51):**
  - **CPI:** direito da minoria (**1/3** dos membros, não maioria absoluta).
  - **Controle hierárquico/interno:** dentro da mesma estrutura hierárquica (não é externo); **controle de mérito** (conveniência/oportunidade → revogação) ≠ **controle de legalidade** (anulação).
  - **TCU:** exerce controle externo em auxílio ao **Congresso Nacional** (não ao Judiciário); TCEs/TCDF **não são hierarquicamente subordinados** ao TCU; em ilegalidade contratual, **se o Congresso se omitir**, o TCU **pode sustar** (art. 71, §2º).
  - **LIA (Lei nº 8.429/1992):** herdeiro/sucessor responde apenas pelo **ressarcimento do dano** até o limite da herança (**não** pela multa civil!); ANPC exige confissão/reparação nos termos legais.
  - **Jurisdição una:** decisões administrativas são revisáveis pelo Judiciário apenas quanto à **legalidade** (não mérito, salvo flagrante ilegalidade/desproporcionalidade).
- **Constitucional e Administrativo (62–85):**
  - Poder constituinte **decorrente** é o dos estados-membros (não se confunde com reforma da CF, que é derivado reformador).
  - **OSCIP:** fundações públicas **não** podem ser qualificadas como OSCIP.
  - **Atos administrativos:** **anulação** = ilegalidade (ex tunc); **revogação** = conveniência/oportunidade (ex nunc) — atenção à troca clássica (item 83!).
  - **PAD (Lei nº 8.112/1990):** suspensão > 30 dias exige **PAD** obrigatório (até 30 dias admite sindicância).
- **Auditoria Governamental (86–100):**
  - **Levantamento:** conhecer objeto e avaliar viabilidade de fiscalizações futuras (sem juízo de valor de legalidade). **Inspeção:** pontual para esclarecer indícios/obter informações (não permanente/indireta).
  - **NBASP-100:** princípios fundamentais (independência, transparência, responsabilidade/accountability, integridade).
  - **Auditoria de conformidade** ≠ **operacional** (economicidade, eficiência, efetividade). **Matriz de planejamento** organiza objetivos, critérios, questões, procedimentos e riscos.
  - **Revisão analítica:** pode ser usada **também no planejamento** (não só no encerramento). **Circularização:** evidência externa de terceiros. **Inexistência de dano/ilegalidade não impede** achados nem recomendações operacionais!

### Infraestrutura, Redes e ITIL v4 (101–112, 191–192)

- **Redes e SO:** **ARP** é *stateless* (IP→MAC no mesmo domínio de *broadcast*); **LFS** (*Log-Structured File System*) converte escritas em anexações sequenciais a log; **hardening de DC** inclui MFA e remoção de serviços não essenciais; **Wi-Fi 6 (802.11ax)** usa OFDMA para múltiplos clientes de baixa largura de banda e **baixa latência** (não alta!); **IPv6** é camada de **rede** (não transporte).
- **ITIL v4:**
  - **Gerenciamento de Incidentes** = restaurar serviço rapidamente; **Gerenciamento de Problemas** = identificar causas reais/potenciais, *workarounds* e erros conhecidos (item 108 inverte!).
  - **SVC (*Service Value Chain*)**: 6 atividades configuráveis em fluxo não linear; **SVS** integra componentes de valor.
  - **4 dimensões:** *Parceiros e Fornecedores* trata de contratos/relacionamento externo — **Fluxos de Valor e Processos** é que combina/sequencia práticas para criar valor.

### Dados, Nuvem, DevOps e APIs (113–136, 155–162)

- **Dados e Arquiteturas:** **REST** é ***stateless*** (servidor não guarda sessão do cliente); **MongoDB** armazena em BSON/JSON (não XML); **SQL Server PolyBase** consulta fontes externas via T-SQL; **Data Mesh** = propriedade de domínio (dados como produto); **Data Warehouse** armazena dados transformados/estruturados (não formato bruto original como Data Lake).
- **Nuvem & FinOps:** **AWS S3** usa *buckets* (armazenamento orientado a objetos com metadados); **PaaS** gerencia SO/runtime (aplicação fica com o cliente!); **SaaS** gerencia tudo até o app; **IAM** permite políticas granulares por recurso/ação; **FinOps** combina pessoas, processos e tecnologia para visibilidade/otimização de custos em nuvem; ***lift and shift*** (*rehost*) migra sem reescrever (não moderniza antes!); **multicloud** reduz *vendor lock-in*.
- **Concorrência / APIs / DevOps:**
  - `ProcessPoolExecutor` com tarefas de 8 s, 3 s e 2 s **em paralelo** terminaria em ~8 s (saída sequencial de ~13 s indica execução síncrona/não concorrente!).
  - **Service Mesh:** *sidecar proxies* (data plane) implementam *cross-cutting concerns* (retentativa, mTLS, telemetria) fora dos microsserviços.
  - **JWT:** **codificação** (*Base64URL*) permite leitura sem chave; **decodificação** apenas lê — segurança vem da assinatura (JWS) ou criptografia (JWE).
  - **Docker `COPY`:** sintaxe é `COPY --from=builder <ORIGEM> <DESTINO>` (item 130 **inverte** origem e destino!).
  - **GitHub Actions:** `on: page_build:` não é `push` para `main` (item 133 armadilha de YAML!).
  - **Grafana:** porta padrão é **`3000`** (não `8080`).
  - **SonarQube + Jenkins:** `waitForQualityGate abortPipeline: true` **aborta** o pipeline em `FAILED` (item 136 diz o contrário!).
  - **Java *nests* (JDK 11+):** permitem acesso `private` nativo entre *nestmates* na JVM sem métodos sintéticos.

### Segurança da Informação (137–154)

- **Malware *fileless*:** opera em memória usando ferramentas nativas (*living off the land*); não exige *rootkit* em kernel para *keylogger*.
- **SAML 2.0 × OAuth 2.0:** SAML = **autenticação/SSO** (IdP emite *assertions* XML); OAuth 2.0 = **autorização** (*authorization server* emite *access tokens*). São protocolos distintos!
- **Privacidade por padrão (*privacy by default*):** configurações iniciais devem **minimizar** coleta de dados (nunca ampliar).
- **Controles & Frameworks:** validação *client-side* + TLS **não** evita injeção; **MFA** = senha (conhecimento) + TOTP (posse); **SIEM** correlaciona/alerta (não substitui bloqueio em linha do **IPS**); **MITRE ATT&CK**: *Exfiltration* é **tática**, não técnica substituta; **NIST CSF** (*Identify*) alinha-se ao inventário de ativos do **CIS Controls**; **ARP spoofing** não depende de IP spoofing.
- **Zero Trust × RBAC:** Zero Trust **não** confia em conexões por VPN corporativa (*never trust, always verify*); **RBAC** *é* eficaz para menor privilégio quando bem modelado.

### IA, PNL, Multiagentes e MLOps (163–176)

- **Ética/IA:** **discriminação algorítmica** inclui uso de variáveis ***proxies*** correlacionadas a grupos protegidos.
- **PNL:** Transformers ainda exigem **pré-processamento** (tokenização); **Word2Vec** é uma rede rasa (2 camadas, sem atenção — não *deep learning* com atenção).
- **ML & MLOps:** **MLOps** abrange treino, *deploy*, versionamento/governança de modelos, *rollback* e monitoramento contínuo; **aprendizado por reforço (RL)** usa *feedback* avaliativo (**recompensa**), sendo distinto do supervisionado e do não supervisionado; validação exige conjunto separado (treino ≠ generalização).

### Contratações de TIC, COBIT 2019 e Ágeis (177–190, 193–200)

- **Contratações (Lei nº 14.133/2021, IN SGD/ME nº 94/2022, Decreto nº 10.024/2019, LGPD):**
  - ETP **não substitui** TR; planejamento não começa pelo TR (começa por DFD/ETP/Mapa de Riscos).
  - Fábrica de software pode ser remunerada por PF/UST; cessão de direitos patrimoniais do código-fonte desenvolvido sob demanda.
  - Sanções (art. 156): advertência, multa, impedimento de licitar e declaração de inidoneidade (esfera administrativa — não só judicial!). Reequilíbrio **não** é automático.
  - Pregão eletrônico obrigatório para bens/serviços comuns na APF direta; **controlador e operador** devem manter registro das operações de tratamento (art. 37 LGPD).
  - Sustentabilidade e acessibilidade **não** são opcionais na Lei nº 14.133/2021.
- **COBIT 2019 (193–195):** **40 objetivos** em **5 domínios** (EDM = Governança; APO, BAI, DSS, MEA = Gestão). **Governança** = avaliar, direcionar e monitorar (EDM); **Gestão** = planejar, construir, executar e monitorar atividades para atingir objetivos.
- **Ágeis (196–200):**
  - **TDD:** *red* = escrever o teste que **falha** primeiro → *green* = código mínimo para passar → *refactor* = melhorar estrutura.
  - **DDD:** ***bounded context*** delimita **múltiplos** modelos coesos (não um único modelo global!).
  - **Daily Scrum:** evento dos *Developers* (SM **não** distribui tarefas diárias).
  - **BDD:** especificações executáveis em linguagem ubíqua / **Gherkin** (*Dado/Quando/Então*).
  - **Kanban:** ***lead time*** = do compromisso (*commitment*) até a entrega (*delivery*).

## Prova Discursiva / Prática

### Questão 1 — Responsabilidade Civil do Estado e TCU (10,0 pts • 0,50 apresentação)
- **Aspecto 1 (5,0 pts):** art. 37, §6º, CF/88 — **teoria do risco administrativo** (responsabilidade objetiva: ação/omissão + dano + nexo causal + ausência de excludentes: força maior/caso fortuito, culpa exclusiva da vítima ou de terceiro); **dupla garantia (STF)** (ação contra o Estado, agente ilegítimo); **direito de regresso** tem natureza **subjetiva** (exige dolo ou culpa).
- **Aspecto 2 (4,5 pts):** controle externo (art. 71, II, CF/88) — julgar contas/irregularidades com prejuízo ao erário (incluindo TCE), condenar ao ressarcimento integral; decisão tem eficácia de **título executivo** extrajudicial (independência mitigada das instâncias).

### Questão 2 — Segurança em Pipeline MLOps na Nuvem (10,0 pts • 0,50 apresentação)
- **Cenário:** contêiner de inferência acessando buckets fora do escopo; modelo generativo atualizado sem revisão de segurança; requisições automáticas não autorizadas; documentos internos não rotulados.
- **Falhas (4,5 pts):** (i) privilégio excessivo / falta de IAM granular por bucket/prefixo/ação; (ii) ausência de *gates* de segurança/revisão na promoção do modelo (governança de mudanças); (iii) erro de deploy/falta de restrição de rede (*egress* sem *allowlist*/NetworkPolicies); (iv) falta de classificação/rotulagem de dados e DLP; (v) ausência de monitoramento preventivo/detecção de anomalias.
- **Medidas corretivas (5,0 pts):** menor privilégio + *deny-by-default* + *service accounts* dedicadas por *pod*; *NetworkPolicies*, *egress allowlist*, namespaces e *admission controls* (OPA/PSP); DevSecOps com *gates* formais, IaC/*policy-as-code*, *scans* e assinatura de artefatos/*supply chain*; *canary release*/*shadow deployment*; criptografia em repouso/trânsito + KMS; rotulagem + DLP; logging estruturado e alertas em tempo real.

### Questão 3 — Scrum, TDD e DDD em Auditoria (10,0 pts • 0,50 apresentação)
- **Aspecto 1 (4,5 pts):** **inversão de papéis** — *Product Owner* (maximizar valor e gerir/priorizar *Product Backlog*) × *Scrum Master* (líder servidor, facilitador do Scrum e remoção de impedimentos).
- **Aspecto 2 (5,0 pts):** testar após codificação com foco só em interface **não é TDD** (exige *test-first* no ciclo *red-green-refactor*). **DDD** (modelagem de domínio + **linguagem ubíqua**) alinha especialistas de negócio/TI e permite ao auditor verificar aderência real às regras legais/normativas.

### Peça de Natureza Técnica — Parecer sobre Contratação SaaS (30,0 pts • 1,50 apresentação)
- **Achado 1 (8,0 pts — Irregular):** ETP ignorou **TCO** (ciclo de vida completo), preteriu software livre / **SEI (PEN)** sem justificativa técnica/econômica (IN SGD/ME nº 94/2022) e pesquisou apenas orçamentos de fornecedores — violou prioridade de parâmetros públicos (**art. 23, §1º, Lei nº 14.133/2021** + **IN SEGES/ME nº 65/2021**).
- **Achado 2 (7,5 pts — Irregular):** pagamento fixo sem **SLA/IMR** e sem glosa viola **art. 144 da Lei nº 14.133/2021**, **Súmula TCU nº 269** e **IN SGD/ME nº 94/2022**; ausência de reversibilidade/portabilidade gera ***vendor lock-in***; falta de cláusulas **LGPD** para dados sensíveis (papéis de controlador/operador, segurança, soberania/localização preferencial no Brasil).
- **Achado 3 (7,0 pts — Irregular):** acumulação de fiscal técnico e administrativo viola **segregação de funções** (art. 5º, Lei nº 14.133/2021); erro de nomenclatura ("integrantes" são do planejamento; na gestão são **"fiscais"** — IN 94/2022); falta de qualificação técnica viola **eficiência e art. 117** (dever de capacitação/apoio técnico).
- **Conclusão (6,0 pts):** declarar irregularidade dos 3 achados; recomendar anulação, suspensão ou saneamento (refazer ETP/TCO e pesquisa; inserir SLAs/IMR/glosas/portabilidade/LGPD; nova portaria de fiscalização segregada e capacitada). Subsidiariamente: assinatura de prazo, cautelar ou comunicação ao Congresso.

## Pegadinhas e Pontos de Atenção

| Item / Parte | Como a Cebraspe tentou enganar | Correção objetiva |
| --- | --- | --- |
| 44 (LIA) | Sucessor responde por ressarcimento **e multa civil** | Responde apenas pelo **ressarcimento do dano**, até o limite da herança |
| 50 (TCU) | Vedado ao TCU sustar contrato mesmo na omissão do Congresso | Na inércia do Congresso (art. 71, §2º), o **TCU decide a respeito** |
| 83 (Atos Adm.) | **Anulação** por conveniência e oportunidade | Conveniência/oportunidade = **revogação**; ilegalidade = **anulação** |
| 99–100 (Auditoria) | Sem dano/ilegalidade não há achado nem recomendação | **Há** achado e recomendação operacional mesmo sem dano/ilegalidade |
| 108 (ITIL v4) | Define *incidente* como causa raiz / erros conhecidos | Isso é gerenciamento de **problemas** (incidente restaura o serviço) |
| 130 (Docker) | `COPY --from=builder /app/app.jar /app/target/*.jar` | Sintaxe correta é `<ORIGEM> <DESTINO>` (está invertida!) |
| 133 (GH Actions) | `on: page_build:` dispara em *push* para `main` | Evento incorreto — deveria ser `push: branches: [main]` |
| 134 (Grafana) | `http_port` padrão = `8080` | Porta padrão do Grafana = **`3000`** |
| 136 (SonarQube) | `abortPipeline: true` deixa o pipeline seguir em `FAILED` | Pelo contrário: **interrompe** o pipeline quando falha |
| 153 (Zero Trust) | Conexão por VPN corporativa é confiável por padrão | **Nunca** confia na origem/VPN (*never trust, always verify*) |
| 170 (Word2Vec) | Rede profunda com várias camadas e atenção | Rede neural **rasa** (2 camadas), sem mecanismo de atenção |
| 195 (COBIT 2019) | Gestão avalia sistema de governança | **Governança** (EDM) avalia/direciona/monitora; **gestão** executa |
| 196 (TDD) | Fase *red* = escrever código de produção | *Red* = escrever **teste que falha** primeiro |
| 197 (DDD) | *Bounded context* exige um único modelo global | Delimita **múltiplos** modelos independentes e coesos |

- **Normas-chave da Peça Técnica (memorizar citações):** **Lei nº 14.133/2021** (arts. 5º segregação, 23 §1º pesquisa de preços, 117 fiscal qualificado, 144 pagamento vinculado a resultado), **IN SGD/ME nº 94/2022** (*integrantes* no planejamento ≠ *fiscais* na gestão; TCO; SEI/PEN), **IN SEGES/ME nº 65/2021**, **Súmula TCU nº 269** e **LGPD** (controlador/operador, dados sensíveis, soberania).

## Checklist de Revisão

- [ ] Diferenciar NBASP-100, auditoria operacional/conformidade/financeira, inspeção × levantamento e matriz de planejamento.
- [ ] Revisar responsabilidade civil do Estado (art. 37, §6º, dupla garantia, regresso subjetivo) e art. 71 da CF/88 (TCU/TCE).
- [ ] Memorizar todas as normas da Peça Técnica: Lei 14.133/2021 (arts. 5º, 23 §1º, 117, 144), IN SGD/ME 94/2022, IN SEGES/ME 65/2021, Súmula TCU 269 e LGPD.
- [ ] Revisar ITIL v4 (incidente × problema, SVC, SVS, 4 dimensões, CMDB) e COBIT 2019 (40 objetivos, 5 domínios, EDM vs. Gestão).
- [ ] Revisar `COPY` Dockerfile, GitHub Actions (`on:`), Grafana (`3000`), SonarQube `waitForQualityGate` e `ProcessPoolExecutor`.
- [ ] Revisar DW × Data Lake × Data Mesh, PaaS/SaaS, FinOps, *lift and shift*, multicloud e Service Mesh.
- [ ] Revisar *malware fileless*, SAML 2.0 × OAuth2, Zero Trust, RBAC, MITRE ATT&CK, NIST CSF × CIS Controls e SIEM × IPS.
- [ ] Revisar MLOps seguro (IAM granular, *egress allowlist*/NetworkPolicies, OPA, gates DevSecOps, DLP, KMS, *canary*/*shadow*).
- [ ] Revisar RL vs. supervisionado/não supervisionado, Word2Vec, *proxies* em discriminação algorítmica e explicabilidade.
- [ ] Dominar Scrum (PO × SM × Developers, Daily), TDD (*red-green-refactor*), DDD (*bounded context*, linguagem ubíqua), BDD (Gherkin) e Kanban (*lead time*).
