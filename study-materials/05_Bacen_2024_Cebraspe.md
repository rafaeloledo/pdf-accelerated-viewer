# Material de Estudo — Banco Central do Brasil / BCB (2024 • Cebraspe)

> **Cargo / Bloco:** Cargo 2 — Analista do Banco Central do Brasil — Área: Tecnologia da Informação
> **Banca:** Cebraspe (Certo / Errado — 120 itens)
> **Ano:** Edital 2024 (aplicação em 04/08/2024)
> **Base de análise:** `02_prova_objetiva_basicos.pdf` (itens 1–50), `03_prova_objetiva_especificos_ti_cargo2.pdf` (itens 51–120), `04_prova_discursiva_ti_cargo2.pdf` (P3 Dissertação + P4 Situação-Problema) e `07_padrao_resposta_discursiva_cargo2.pdf` (padrões definitivos e quesitos, incl. anulação do Quesito 2.7).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
| --- | --- | --- |
| Básicos — Língua Portuguesa (1–25) | Texto I: economia de plataforma e precarização do trabalho; Texto II: Recomendação da UNESCO sobre a Ética da IA (sentidos, travessão, crase, próclise, concordância, reescrita, `;` vs. `,`) | Média (25 itens) |
| Básicos — Lógica e Estatística (26–35) | V.a. discreta ($5c, c, 2c, 3c, 4c$): moda, $P(X=1)$, contínua vs. discreta, média, mediana; variáveis independentes $X,Y$: CV/variância, $Q_1$, $P(X<0 \cap Y>0)$, probabilidade condicional, DP de $(X-Y)$ | Média (10 itens) |
| Básicos — Direito Administrativo (36–40) | Bens de autarquias; afastamento cautelar em PAD (Lei nº 8.112/1990); indisponibilidade do interesse público; LGPD (dados sensíveis para fins sanitários); Código de Ética (espera excessiva = dano moral) | Baixa-Média (5 itens) |
| Básicos — Macro e Microeconomia (41–50) | Contas nacionais: PIBpm, PNBpm, Renda Nacional, depreciação, impostos indiretos/subsídios; índice de preços e viés de substituição (inflação 2022–2023, índice 2021 base 2022); oferta agrícola inelástica (estruturalistas) vs. EMBRAPA; FPP (custo de oportunidade × avanço tecnológico) | Média (10 itens) |
| Específicos — Ciência de Dados e IA (51–64) | BoW, validação cruzada (*K-fold* $k=5$), *deep learning*, Hadoop *Secondary NameNode*, consistência de dados, *clustering*, aprendizado por transferência transdutiva, LLM (`temperature`, `thread`), LSTM, MLOps (automação e versionamento), ética em IA (opacidade) | Alta (14 itens) |
| Específicos — Segurança da Informação (65–71) | SAML 2.0 × OAuth2 (sujeito, IdP, SP); *fuzzing*; XSS e sanitização; MFA adaptativa e definição; NIST CSF 2.0 (funções principais) | Média-Alta (7 itens) |
| Específicos — Engenharia de Software (72–95) | WebSocket, balanceamento *active-standby*, HTTP/1 vs. HTTP/2, gRPC; DevSecOps/DAST/OWASP; HTTP 429 (*rate limit*), XSS/XXE; BDD × TDD; Kubernetes *serverless*, BaaS × FaaS; Python multithreading/assíncrono; UI × UX; GraphQL × RESTful (*stateless*); GoF (*Abstract Factory*, *Facade*, *Composite*, *Memento*); DLT/blockchain; leitura de código Java (recursão) e Python (`len`) | Altíssima (24 itens) |
| Específicos — Infraestrutura em TI (96–112) | YAML Kubernetes (`Service` vs. `Deployment`), IaC, `kube-scheduler` × HPA, CRI-O/Containerd; Grafana, Prometheus (`gauge` vs. `counter`), APM; HTTP × e-mail, LDAP/AD; IaaS × PaaS, *live migration*, HA, *failover* × *failback*; SDN, Windows Admin Center, LAN × WAN, `dpkg` | Altíssima (17 itens) |
| Específicos — Bancos de Dados e Gestão de TI (113–120) | NoSQL *sharding*, SQL subqueries, 3FN × 4FN, *deadlocks* em DW; Scrum (*sprint planning*), Kanban, governança de dados (estratégia), ITIL v4 (gerenciamento de riscos e SLA) | Média (8 itens) |
| Discursivas — P3 (30 pts) + P4 (50 pts) | P3: Desperdício de alimentos e economia global; P4: DevOps (8 etapas), CI, CD (*delivery* × *deployment*), Ansible vs. Maven (POM), Prometheus e *shift-left* | Altíssima (80 pontos) |

## Resumo Direcionado

### Conhecimentos Básicos — Estatística, Direito e Economia (26–50)

- **Estatística — V.a. discreta (26–30):** $\sum P(X=x) = 5c+c+2c+3c+4c = 15c = 1 \Rightarrow c = \mathbf{1/15}$.
  - Moda = **`-2`** (maior prob.: $5/15$). $P(X=1) = 3/15 = \mathbf{0{,}2}$. **Discreta** (suporte finito).
  - Média: $E[X] = \frac{-10 - 1 + 0 + 3 + 8}{15} = \mathbf{0}$.
  - Acumuladas: $P(X \le -2)=5/15$; $P(X \le -1)=6/15$; $P(X \le 0)=8/15 > 0{,}5 \Rightarrow$ **Mediana = `0`** (não $\ge 1$).
- **Duas v.a. contínuas independentes $X, Y$ (31–35):** $P(X<0)=0{,}3$ e $P(Y>0)=0{,}7$.
  - $\mu_X=\mu_Y=1$ e $CV_X = 2 CV_Y \Rightarrow \sigma_X = 2\sigma_Y \Rightarrow \mathbf{Var(X) = 4 Var(Y)}$ (não o dobro!).
  - $P(X<0) = 0{,}30 > 0{,}25 \Rightarrow Q_1$ de $X$ **é inferior a 0**!
  - Independência: $P(X<0 \cap Y>0) = 0{,}3 \times 0{,}7 = \mathbf{0{,}21}$; $P(X<0 \mid Y>0) = P(X<0) = \mathbf{0{,}3}$ (não superior!).
  - $\sigma_X=3, \sigma_Y=4$ independentes: $Var(X-Y) = Var(X)+Var(Y) = 9+16=25 \Rightarrow \sigma_{X-Y} = \mathbf{5}$!
- **Direito Administrativo (36–40):** bens autárquicos têm regime público (impenhoráveis, mas **alienáveis** sob condições legais); afastamento preventivo no PAD é limitado a **até 60 dias**, prorrogável por igual período (não até o fim do PAD!); LGPD permite tratar dados sensíveis para tutela da saúde/fins sanitários (art. 11, II, *f*); **Código de Ética (Decreto nº 1.171/1994):** deixar cidadão à espera excessiva é infração ética **e** dano moral.
- **Macro e Microeconomia (41–50):**
  - Dados: $PIB_{pm}=250$, $RRE=35$, $RNE=60 \Rightarrow RLEE = -25$; $D=30$, $T_i=80$, $Sub=20$.
  - $PNB_{pm} = 250 + (35 - 60) = \mathbf{225}$ (item 42 diz 190 → Errado!); $PNL_{pm} = 225 - 30 = 195$; **$RN = 195 - 80 + 20 = 135$** (item 41 → Certo!).
  - Cesta (4 alim., 3 ind., 5 serv.): 2021 = `4+9+50 = 63`; 2022 = `8+18+100 = 126`; 2023 = `12+18+125 = 155`.
  - Inflação 2022→2023: $\frac{155-126}{126} \approx \mathbf{23{,}0\%}$ (não 25%); índice 2021 (base 2022=100): $\frac{63}{126}\times 100 = \mathbf{50}$!
  - **FPP:** movimento **sobre** a curva = custo de oportunidade; deslocamento **para fora** (de dentro para a curva = redução de ineficiência/desemprego, não necessariamente avanço tecnológico).

### Ciência de Dados, IA e Segurança (51–71)

- **ML / PNL / Big Data (51–64):**
  - **BoW (*Bag of Words*):** considera frequência, mas **ignora ordem e contexto**.
  - **K-fold ($k=5$):** $1$ dobra para **teste/validação** e $k-1=4$ dobras para **treino** (item 54 inverte!).
  - **Hadoop *Secondary NameNode*:** faz *checkpoints* periódicos do *namespace* (`fsimage` + `edits`) — **não** é backup em tempo real (*failover*), auxilia a conter tamanho do *edits log*.
  - **Transfer learning transdutivo:** **mesma tarefa** em **domínios diferentes** (quando domínios são iguais e tarefas diferentes = *indutivo*).
  - **LSTM:** rede neural **recorrente (RNN)**, não convolucional (CNN).
  - **LLM:** `temperature` controla diversidade/criatividade das previsões; em governança/ética de IA, transparência é padrão (opacidade **não** é encorajada!).
  - **MLOps:** automação ponta a ponta + versionamento para reprodutibilidade e auditabilidade.
- **Segurança da Informação (65–71):**
  - **SAML 2.0:** padrão de **autenticação/SSO** (sujeito, IdP, SP); **OAuth 2.0** é protocolo de **autorização** (não implementação de SAML!).
  - ***Fuzzing*:** injeta **grande volume de dados aleatórios/malformados** (não "poucos dados não aleatórios").
  - **XSS:** prevenção exige sanitização de entradas e *encoding/escaping* de saída.
  - **MFA adaptativa:** avalia risco (tentativas de login, IP/geolocalização, horário). MFA combina **fatores distintos** (conhecimento, posse, inerência) — não é derivação criptográfica da senha.
  - **NIST CSF 2.0:** **6 funções** — **Govern**, Identify, Protect, Detect, Respond, Recover (não 3!).

### Engenharia de Software e Programação (72–95)

- **Protocolos & Web (72–75):** **WebSocket** é orientado a **mensagens** (não fluxo bruto de bytes); **HTTP/2** multiplexa **várias solicitações simultâneas** em conexão única (HTTP/1.1 é sequencial por conexão — item 74 inverte!); **gRPC** usa **HTTP/2** como transporte; *active-standby* ativa reserva na falha do principal.
- **DevSecOps & Testes (76–81):** DAST alinhado ao OWASP; **XSS e XXE** são **vulnerabilidades**, não controles; HTTP **429** = *Too Many Requests* (*rate limiting*); **BDD** usa linguagem natural/histórias de usuário; **TDD** escreve o teste **antes** do código (não após!).
- **Kubernetes *Serverless*, BaaS & FaaS (82–86):** todo *pod* roda em um nó (físico ou virtual); **serverless** abstrai dimensionamento de servidores/nós (*pod* **não** gerencia *kubelet*!); **BaaS** = serviços de terceiros via API (auth, BD, cripto); **FaaS** = execução orientada a eventos em contêineres *stateless* gerenciados pelo provedor.
- **UI × UX (88):** **UI** = aparência, interatividade visual e *look & feel*; **UX** = experiência geral, jornada e usabilidade/estabilidade da interação.
- **RESTful × GraphQL (89–90):** **RESTful** é *stateless*; **GraphQL** é camada de consulta de APIs (não executa SQL diretamente no SGBD dentro de REST!).
- **Padrões GoF (91–92):**
  - *Abstract Factory* = criacional (famílias de objetos); ***Facade*** = estrutural (interface simplificada para subsistema) — quem separa construção da representação é ***Builder***!
  - ***Composite*** = estrutural (árvore parte-todo); quem adiciona responsabilidades dinamicamente é ***Decorator***! ***Memento*** = comportamental (captura/restaura estado sem violar encapsulamento).
- **DLT (93):** DLT é registro distribuído/consensuado (criptografia assimétrica é um componente usado para segurança/assinaturas, não a definição de DLT).
- **Leitura de código — Java (94) & Python (95):**
  - Java: `fun(3)` → `3 + fun(2)` → `3 + 2 + fun(1)` → `3 + 2 + 0` = **`5`** (gabarito do item diz `6` → **ERRADO**!).
  - Python: `len("Banco")` = **`5`**, `len(["Banco", "Central", "do Brasil"])` = **`3`**, `len({"Presidente": ..., "Email": ...})` = **`2`**.

### Infraestrutura em TI (96–112)

- **Kubernetes YAML (96):** `kind: Service` + `type: LoadBalancer` cria um **Service**, **não** um `Deployment`!
- **Componentes K8s (98–99):** **`kube-scheduler`** aloca *pods* recém-criados nos nós (quem aumenta/diminui quantidade de *pods* é o **HPA**); K8s opera sem Docker via **CRI-O** ou **containerd**.
- **Observabilidade (100–102):** **Grafana** consulta múltiplos *data sources* e gera dashboards; **Prometheus**: **`gauge`** sobe e desce (ex.: memória/CPU), **`counter`** é monotônico crescente (ex.: total de chamadas HTTP — item 101 inverte!); **APM** captura *traces* e taxa de erros HTTP 500.
- **Protocolos e Serviços (103–104):** **HTTP** é web (envio/recebimento de e-mail usa **SMTP/IMAP/POP3**); **LDAP** é usado em diretórios como Active Directory para autenticação.
- **Nuvem & Continuidade (105–108):** ***live migration*** move VMs ligadas via pré-cópia de memória; **IaaS** entrega infra (VM, rede, storage) — *middleware*/BD/BPM são **PaaS**; ***failover*** alterna para o redundante na falha (***failback*** é o **retorno** ao primário!).
- **SO & Redes (109–112):** **SDN** traz alta flexibilidade, escalabilidade e gerenciamento centralizado (item 109 inverte!); **Windows Admin Center** = gestão via navegador para clusters hiperconvergentes; **`dpkg`** (Debian/Ubuntu) **não** resolve/instala dependências automaticamente (quem faz isso é `apt`/`apt-get`).

### Bancos de Dados e Gestão em TI (113–120)

- **BD (113–116):** *sharding* distribui dados e melhora balanceamento de carga no NoSQL; `SELECT` aceita múltiplas subqueries; **3FN** elimina dependências transitivas (**dependências multivaloradas** = **4FN**!); em **DW** (leitura/OLAP), *deadlocks* transacionais **não** são o gargalo típico (comuns em OLTP).
- **Gestão (117–120):** na *Sprint Planning*, definir **"como"** executar o trabalho cabe aos ***Developers*** (não ao PO); **Kanban** não é ferramenta para prever progresso de sprint do Scrum (foca fluxo contínuo/WIP/*lead time*); governança de dados inclui estratégia de dados; ITIL v4 integra gerenciamento de riscos ao SLA.

## Prova Discursiva / Prática

### P3 — Dissertação (30,0 pts • máx. 40 linhas • 1,50 apresentação/estrutura)
- **Tema:** *Desperdício de alimentos e prejuízo à economia global: como reverter a situação no Brasil*.
- **Critérios do padrão definitivo:**
  1. **Panorama geral (9,5 pts):** problema global (1 bi refeições/dia desperdiçadas vs. 783 mi em fome em 2022) presente em toda a cadeia (colheita → consumidor); perda de recursos naturais, trabalho e energia.
  2. **Impactos na economia global (9,5 pts):** desenvolver **2 ou mais impactos completos** — pressão sobre agricultura, geração de resíduos e gases de efeito estufa, encarecimento do produto final / queda de lucratividade, precariedade logística e agravamento da insegurança alimentar.
  3. **Como reverter no Brasil (9,5 pts):** detalhar **2 ou mais soluções** — aproveitamento integral/receitas, doação por estabelecimentos, orientação/benefícios empresariais, políticas públicas governamentais (infraestrutura/tecnologia agropecuária, educação, distribuição de renda e fiscalização).

### P4 — Situação-Problema DevOps (50,0 pts • máx. 80 linhas • 2,50 apresentação/estrutura)
- **6 problemas da empresa:** (1) atrasos na correção de bugs/regressões; (2) lacuna Dev × Ops / instabilidade em produção; (3) vulnerabilidades de segurança; (4) dificuldade no provisionamento/configuração de infra; (5) ferramenta baseada em **POM** para build Java (= **Maven**, *não* Ansible!); (6) monitoramento de sistemas em servidores.
- **Quesitos e padrão de resposta definitivo:**
  1. **DevOps correto? + 8 etapas (7,0 pts):** **Sim** (reduz silos Dev×Ops e instabilidade). Etapas: *Plan* (requisitos/sprints), *Code* (código-fonte/versionamento), *Build* (compilar/empacotar), *Test* (testes automatizados/bugs), *Release* (pré-implantação/aprovação), *Deploy* (liberação em produção), *Operate* (configuração/disponibilidade da infra), *Monitor* (métricas/gargalos/indisponibilidade).
  2. **Integração Contínua / CI (6,8 pts):** **Sim** — *commits* frequentes em repositório central com build/testes automáticos; abrange **`code` (2), `build` (3) e `test` (4)**.
  3. **Decisão de não usar Entrega Contínua / CD (6,8 pts):** **Não foi acertada** — CD não depende de linguagem ser interpretada/compilada; compila, testa e prepara automaticamente para produção (resolvendo problemas de releases).
  4. **Implantação contínua / *Continuous Deployment* (6,8 pts — QUESITO 2.7 ANULADO):** *Continuous Deployment* **não** exige validação humana — libera automaticamente em produção tudo que passar no pipeline. *(Atenção: o quesito foi anulado no espelho definitivo por ambiguidade de formulação, mas o conceito continua valendo para futuras provas!)*
  5. **Ansible para o Problema 5 (6,7 pts):** **Não foi acertada** — Ansible automatiza provisionamento, gerenciamento de configurações, implantação e orquestração (resolveria o **Problema 4**, não o 5, que exige ferramenta POM/Java como **Maven**).
  6. **Prometheus (6,7 pts):** resolve o **Problema 6** (e auxilia no **Problema 1**). Monitoramento/alerta *open-source* em tempo real de métricas (CPU, memória, disco, impacto de alterações).
  7. ***Shift-left* (6,7 pts):** resolve o **Problema 3** (e auxilia no **Problema 1**). Antecipar testes e verificação de vulnerabilidades para o início do pipeline, melhorando qualidade, cobertura e *feedback* rápido.

## Pegadinhas e Pontos de Atenção

| Item / Parte | Troca conceitual / pegadinha Cebraspe | Valor / conceito correto |
| --- | --- | --- |
| 31 (Estatística) | $CV_X = 2 CV_Y$ ($\mu$ iguais) $\Rightarrow Var(X) = 2 Var(Y)$ | Dobra $\sigma$, logo **quadruplica** ($4\times$) a variância |
| 41–42 (Macro) | $PNB_{pm} = 190$ | $PNB_{pm} = 250 + (35 - 60) = \mathbf{225}$; $RN = \mathbf{135}$ |
| 51 (BoW) | Considera ordem e contexto das palavras | **Ignora** ordem e contexto (só frequência) |
| 54 (K-fold) | $k-1$ partes para teste | $k-1$ para **treino** e $1$ parte para teste/validação |
| 58 (Transfer) | Transdutivo = mesmo domínio, tarefas distintas | Transdutivo = **mesma tarefa**, domínios distintos |
| 61 (LSTM) | Tipo de rede convolucional (CNN) | Rede neural **recorrente (RNN)** |
| 65 (SAML) | OAuth2 é implementação do SAML | SAML = **autenticação/SSO**; OAuth2 = **autorização** |
| 71 (NIST CSF 2.0) | 3 funções principais | **6 funções** (*Govern*, Identify, Protect, Detect, Respond, Recover) |
| 74 (HTTP) | HTTP/2 sequencial vs. HTTP/1 simultâneo | **Invertido:** HTTP/2 multiplexa em conexão única |
| 91–92 (GoF) | *Facade* = construção; *Composite* = dinâmico | Isso é ***Builder*** e ***Decorator***, respectivamente |
| 94 (Java) | `fun(3)` imprime `6` | Caso base retorna `0` → `3+2+0 =` **`5`** |
| 96 (K8s YAML) | `kind: Service` cria *Deployment* | Cria um **`Service`** (`LoadBalancer`) |
| 98 (K8s) | `kube-scheduler` escala número de *pods* | Quem escala é **HPA**; *scheduler* aloca *pod* ao nó |
| 101 (Prometheus) | `gauge` é contador monotônico único | Isso é **`counter`**; `gauge` sobe e desce |
| 106 (Nuvem) | IaaS fornece *middleware*/BPM/BD | Isso é **PaaS** (IaaS entrega VM, rede, storage) |
| 108 (DR) | *Failback* alterna para redundante na falha | ***Failover*** assume na falha; *failback* retorna ao primário |
| 112 (Linux) | `dpkg` instala dependências automaticamente | **`dpkg` não** resolve dependências (use `apt`) |
| 115 (BD) | 3FN elimina dependências multivaloradas | 3FN elimina **transitivas** (multivaloradas = **4FN**) |
| P4 (Prob. 5) | Ansible para projeto Java baseado em **POM** | Ansible = IaC/config (Prob. 4); **POM** = **Apache Maven** |

- **Quesito 2.7 anulado (P4):** memorizar corretamente a diferença — **Entrega Contínua (*Delivery*)** = pronta para produção (pode ter aprovação humana manual antes do *deploy*); **Implantação Contínua (*Deployment*)** = *deploy* em produção 100% automático, **sem** intervenção humana.

## Checklist de Revisão

- [ ] Treinar v.a. discreta (moda, média, mediana, normalização da soma = 1) e propriedades de independência ($Var(X-Y)$, $CV$, $P(A|B)$).
- [ ] Memorizar identidades de contas nacionais ($PNB_{pm}, PNL_{pm}, RN$) e cálculo de índice de preços/inflação.
- [ ] Revisar Direito Adm. cobrado: bens autárquicos, afastamento no PAD (60+60 dias), LGPD (art. 11) e Decreto nº 1.171/1994.
- [ ] Revisar ML/NLP: BoW, *K-fold*, *Secondary NameNode*, *transfer learning* (indutivo/transdutivo), LSTM (RNN), `temperature` em LLM.
- [ ] Revisar SAML 2.0 × OAuth2, *fuzzing*, XSS/XXE, MFA adaptativa e as 6 funções do NIST CSF 2.0.
- [ ] Revisar WebSocket, HTTP/2 × HTTP/1, gRPC, HTTP 429, REST × GraphQL, BaaS × FaaS e UI × UX.
- [ ] Revisar todos os padrões GoF citados (*Abstract Factory*, *Builder*, *Facade*, *Composite*, *Decorator*, *Memento*).
- [ ] Revisar YAML do Kubernetes (`Service` vs. `Deployment`), `kube-scheduler` vs. HPA, Prometheus (`counter` vs. `gauge`), `failover` vs. `failback`, `dpkg` vs. `apt`.
- [ ] Revisar 3FN × 4FN, *sharding*, Scrum (*Sprint Planning*), Kanban e ITIL v4 (riscos/SLA).
- [ ] Dominar P4 DevOps completo: 8 etapas, CI (etapas 2–4), *Continuous Delivery* × *Continuous Deployment*, Ansible × Maven (POM), Prometheus e *shift-left*.
