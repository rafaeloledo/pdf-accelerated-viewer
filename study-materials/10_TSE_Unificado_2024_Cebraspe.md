# Material de Estudo — TSE Unificado (2024 • Cebraspe)

> **Cargo/Áreas:** Analista Judiciário — Apoio Especializado — Tecnologia da Informação (Cargo 17)  
> **Banca:** Cebraspe (Certo/Errado — 120 itens + Discursiva)  
> **Ano:** 2024 (CPNUJE — aplicação em 08/12/2024)  
> **Base de análise:** `02_prova_objetiva_basicos_cargos_2a17.pdf` (itens 1–50), `03_prova_objetiva_especificos_analista_ti_cargo17.pdf` (itens 51–120), `04_prova_discursiva_analista_ti_cargo17.pdf` e `07_padrao_resposta_discursiva_ti_cargo17.pdf`

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
|---|---|---|
| Língua Portuguesa (itens 1–30) | Interpretação de 3 textos (CDC, fato×ficção, comunicação/interação), `houver`/`houvesse`, função sintática, crase, próclise em gerúndio, coesão referencial (`que`, `a`), sujeito elíptico, vírgula, `já que`=`uma vez que`, `trata-se de`, adjetivo pátrio, `esquecer`, `se` indeterminador, clivada (`é...que`), tipologia textual | Média |
| Direito Administrativo (itens 31–50) | Lei nº 14.133/2021 (pregão, sigilo/diferimento de proposta, egressos, vinculação ao edital, inexigibilidade × dispensa), abuso de poder, auxílio-natalidade (Lei 8.112), poder de polícia (delegação a SEM), cargo em comissão, greve/desconto, decreto autônomo, presunção relativa, resolução × parecer, aposentadoria (ato complexo), competência exclusiva, responsabilidade civil (força maior, nuclear, erro judiciário, regresso, omissão) | Alta |
| Desenvolvimento, Microsserviços e Arquitetura (itens 51–57, 65–79, 99–105) | Java (classe anônima, `@Override` × `@extends`), Zuul, Spring Cloud, H2 Database, Git (`push`/`pull`, `cherry-pick`), GitLab CI (`.gitlab-ci.yml`), RabbitMQ, dívida técnica, backlog ágil, *stubs* × *mocks*, testes estáticos, DevOps/CI, Ansible (Windows), *low-code/no-code*, *circuit breaker*, web services (WSDL, UDDI), interoperabilidade, Scrum (review × retrospective), UML (diagrama de objetos), extranet/VPN, SOA/ESB, Rust (`Arc` × `Mutex`), Python/Pandas (`values.tolist()`), `libcurl` (`CURLMOPT_MAXCONNECTS`), Windows Service (`ServiceBase`) | Muito Alta |
| Normativos CNJ (itens 58–64) | Resoluções CNJ nº 335/2020 (PDPJ-Br), 396/2021 (ENSEC-PJ / CGSI-PJ / PPINC-PJ), 522/2023; Portarias CNJ nº 252/2020, 253/2020, 131/2021 e 162/2021 (merge request/grupo revisor, TDD/testes na PDPJ-Br, requisitos de segurança) | Muito Alta |
| SO, Redes e Servidores de Aplicação (itens 80–88, 102) | RHEL 7 (`systemctl start/enable sshd.service`, `subscription-manager register`, `yum search` × `yum find`), TCP/IP (controle de congestionamento, UDP/ICMP, handshake `SYN` × `ACK`), Tomcat 10 (SSL/TLS `keytool`, HTTP/2 em conector HTTP/1.1), JBoss 7 (`server.log` × `jboss-eap.log`), GRUB/`initrd` | Muito Alta |
| Bancos de Dados e Dados (itens 54–55, 89–98) | PostgreSQL (`INHERITS` × `REFERENCES`), H2 (relacional, não NoSQL), MySQL (`SHOW OPEN TABLES WHERE In_use > 0`), normalização (3FN/dependência transitiva), modelagem dimensional (fato × dimensão), integridade referencial (FK nula), DDL × DML (`DELETE`, `CREATE INDEX`, `ALTER TABLE`), `SELECT SUM(...)`, *data lake*, NoSQL (quórum/latência), BD em memória (volatilidade) | Muito Alta |
| Governança, Gestão e Segurança (itens 106–120) | PSI, PMBOK 7 (*roadmap*, linha de base/medição), ISO 31010 (Delphi, HAZOP), NIST SP 800-53 rev. 5 e CIS Controls v8 (pentest, controle de acesso/fluxo), Microsoft SDL (MFA), DevSecOps (CI), OWASP SAMM, ITIL 4 (SLM, garantia × utilidade, prática dev software, disponibilidade/MTBF × MTTR), COBIT 2019 (dados, `EDM`) | Muito Alta |
| Prova Discursiva (Cargo 17) | SAST (definição e princípio) × DAST (definição e princípio) × classificação *white box* e *black box* (50 pts, até 30 linhas) | Muito Alta |

## Resumo Direcionado

### Desenvolvimento, Linguagens, Git e Mensageria

- **Java (item 51):** em classe anônima sobrescrevendo método, usa-se **`@Override`** (a anotação **`@extends` não existe** em Java).
- **Zuul e Spring Cloud:**
  - **Zuul:** serviço de borda (*API Gateway*) para roteamento dinâmico e monitoramento de microsserviços.
  - **Spring Cloud:** padrões de sistemas distribuídos (configuração centralizada, descoberta de serviços).
- **RabbitMQ (item 57):** *message broker* para comunicação **assíncrona e desacoplada** via filas; permite manutenção nos consumidores sem parar todo o serviço.
- **Git e GitLab CI:**
  - `git push`: **envia** commits locais ao repositório remoto.
  - `git pull`: **baixa e mescla** do remoto para o local (*o item 56 inverteu os dois!*).
  - `git cherry-pick <hash>`: reaplica um commit específico em outra branch gerando **novo hash**.
  - `.gitlab-ci.yml`: define *stages*, *jobs*, variáveis, regras de *deploy* e condições.
- **Rust (item 99):**
  - `Arc::new(0)` oferece **apenas contagem atômica de referência** — **não** exclusão mútua.
  - Para chamar `.lock()` com segurança entre threads, é preciso **`Arc<Mutex<0>>`**.
- **Python / Pandas (item 100):**
  ```python
  tabela = df[['Nome', 'Situacao']].values.tolist()
  print(tabela[0][0])  # Imprime 'Alice', NÃO ['Alice', 'Aprovada']!
  ```
- **libcurl e Windows Service (itens 101 e 103):**
  - `curl_multi_setopt(cm, CURLMOPT_MAXCONNECTS, ...)` limita conexões simultâneas no `CURLM`.
  - `new MyService()` apenas instancia; quem inicia o ciclo de vida no SCM é **`ServiceBase.Run(ServicesToRun)`**.

### Engenharia de Software, Qualidade, Arquitetura e DevOps

| Conceito | Distinção cobrada pelo Cebraspe |
|---|---|
| *Mocks* × *Stubs* (item 67) | ***Mocks*** verificam **comportamento** (interações); ***stubs*** retornam valores fixos para verificar **estado**. |
| Testes estáticos & CI (68–69) | Detectam complexidade excessiva cedo e com menor custo; CI estimula *shift-left* e análise estática. |
| Ansible no Windows (70) | Executa a partir do **nó de controle** conectando-se aos **nós gerenciados** (não o contrário). |
| *Low-code* / *No-code* (71) | Compatibilidade multiplataforma pronta é **vantagem**, não limitação. |
| *Circuit breaker* (72) | Estado *half-open*: sucesso → **fechado** (*closed*); falha → **aberto** (*open*). |
| Web services / Interop. (73–74) | **WSDL** descreve interface; **UDDI** publica/descobre. Troca por protocolos padronizados = interoperabilidade **técnica/sintática** (não de dados). |
| Scrum (75) | *Sprints* são **iterativas** (não lineares): *Review* (produto) → *Retrospective* (processo). |
| UML (76) | Diagrama de **objetos** = instâncias estáticas; entrega/hardware/rede = diagrama de **implantação**. |
| SOA / ESB (79) | "Componentes muito pequenos e independentes" = **microsserviços** (não **ESB**). |
| Extranet / VPN (78) | Extensão segura da intranet via tunelamento VPN. |

### Linux (RHEL 7), Redes TCP/IP e Servidores Web

- **RHEL 7 (itens 80–82):**
  - `systemctl start sshd.service` (inicia agora) + `systemctl enable sshd.service` (inicia no boot).
  - `subscription-manager register` (como root) registra no Red Hat Subscription Management.
  - Busca de pacotes = **`yum search pacote1`** (`yum find` **não existe**).
- **Bootloader GRUB (item 102):** `/boot/initrd.img-...` é o *initrd* com drivers/utilitários essenciais para inicialização do kernel.
- **TCP/IP (itens 83–85):**
  - Controle de congestionamento: camada de transporte ajusta taxa com base em feedback/sinais de congestionamento.
  - **ICMP** pertence à camada de **rede (IP)**, não transporte!
  - Abertura TCP (*3-way handshake*): cliente envia **`SYN`** (não `ACK`).
- **Tomcat 10 e JBoss 7 (itens 86–88):**
  - Tomcat SSL/TLS usa **`keytool`** para gerar *keystore*; HTTP/2 requer `UpgradeProtocol` em conector HTTP/1.1.
  - JBoss EAP grava log padrão em **`server.log`** (não `jboss-eap.log`).

### Banco de Dados, SQL, NoSQL e Big Data

- **PostgreSQL (item 54):** herança de tabela usa **`INHERITS (cidade)`** (não `REFERENCES`, que é FK).
- **H2 Database (item 55):** é SGBD **relacional (SQL)** em Java (não NoSQL JSON/vetorial).
- **MySQL (item 89):** `SHOW OPEN TABLES WHERE In_use > 0;` exibe tabelas atualmente em uso.
- **3FN (item 90):** `funcionario(id, depto, gerente)` possui **dependência transitiva** (`id → depto → gerente`) → decompor.
- **Modelagem Dimensional e FK (itens 91–92):** **fato** = métricas/quantidades; **dimensão** = descritores. **FK** pode ser `NULL` se a coluna permitir nulidade.
- **DDL × DML (itens 93 e 95):**
  - `DELETE` (eliminar registros) = **DML** | `CREATE INDEX` = **DDL**.
  - `ALTER TABLE ... ADD COLUMN` = **DDL** (não DML).
- **SQL (item 94):** `SELECT SUM(valorVenda) FROM vendas WHERE valorVenda > 150.00;` soma corretamente (`250+200+300+180`).
- **NoSQL, *Data Lake* e In-Memory (itens 96–98):**
  - ***Data lake*** aceita dados brutos (*schema-on-read*), sem exigir limpeza/estruturação prévia.
  - **Replicação por quórum:** pode adicionar **latência na escrita** (aguarda confirmação de réplicas).
  - **BD em memória:** **não** é inerentemente mais seguro contra queda de energia (RAM é volátil).

### Normativos do CNJ (Itens 58–64)

- **Res. CNJ nº 396/2021 (PPINC-PJ / CGSI-PJ):**
  - Comunicação de incidente relevante ao MP e à polícia judiciária quando aplicável.
  - **CGSI-PJ:** coordenado pela autoridade de SI do órgão, nomeada pelo presidente.
- **Conflito de requisitos (item 60):** prevalecem requisitos de **segurança** (mesmo não funcionais).
- **Res. CNJ nº 335/2020 (PDPJ-Br):**
  - Plataforma única em nuvem para aplicações, microsserviços e modelos de IA.
  - Correção de erros/falhas **não** compete ao Comitê Gestor Nacional (cabe aos mantenedores).
  - Incentivo a **testes automatizados / TDD** (unidade e integração).
- **Grupo Revisor de Código (Portarias 252/253/131/162):** *merge requests* sem aceitação/rejeição expressa seguem regras específicas (não há sobrestamento automático para a sprint seguinte nos termos do item 64).

### Governança, Gestão de Projetos e Segurança (Itens 106–120)

- **PSI:** políticas específicas (acesso, física, ativos) devem ser alinhadas e complementares à PSI.
- **PMBOK 7:** **`roadmap`** = cronograma de alto nível + marcos + eventos significativos + pontos de decisão. **Linha de base** = domínio de desempenho da **medição**.
- **ISO 31010:** **Delphi** = técnica de **identificação/avaliação** por consenso de especialistas (**não** tratamento operacional). **HAZOP** = exame estruturado e sistemático de operações planejadas.
- **NIST SP 800-53 rev. 5 / CIS v8:** **pentest** avalia resiliência (inclui pessoas e processos). Controle de fluxo de informação entre sistemas conectados **deve ser aplicado** (não proibido!).
- **Desenvolvimento Seguro:**
  - **Microsoft SDL:** MFA é controle crítico (especialmente para administradores).
  - **DevSecOps:** **mantém** integração contínua (CI) adicionando verificações de segurança.
  - **OWASP SAMM:** gerenciamento formal de incidentes com avaliação automatizada de logs.
- **ITIL 4 (itens 116–118):**
  - **Utilidade** = "o que o serviço faz" | **Garantia** = adequação ao uso (*item 116 inverteu!*).
  - **Existe sim** prática específica de *Desenvolvimento e gerenciamento de software*.
  - **`MTBF`** = tempo médio **entre** falhas | **`MTTR`** = rapidez de restauração (*item 118 inverteu!*).
- **COBIT 2019 (itens 119–120):**
  - **`APO14`** (*Managed Data*) trata do ciclo de vida dos ativos de dados críticos.
  - **`EDM`** (*Evaluate, Direct and Monitor*) agrupa objetivos de **governança**.

### Direito Administrativo (Itens 31–50)

- **Lei nº 14.133/21:** pregão obrigatório para bens/serviços comuns (menor preço ou maior desconto); vinculação ao edital aplica-se à Administração e licitantes; egressos do sistema prisional = facultado em edital; sigilo admite outras hipóteses além do diferimento das propostas (ex.: orçamento sigiloso); fornecedor exclusivo = **inexigibilidade** (não dispensa!).
- **Agentes, Poderes e Atos:** abuso de poder pode ser comissivo ou omissivo; **auxílio-natalidade** alcança cônjuge/companheiro servidor se a parturiente não for servidora; delegação de **polícia de trânsito** a SEM (capital majoritariamente público, sem concorrência) é constitucional (STF); desconto por greve admite exceção quando motivada por conduta ilícita estatal; **decreto autônomo** não cria/extingue órgãos nem aumenta despesa; presunção de legitimidade/veracidade é **relativa**; opinião consultiva = **parecer** (não resolução); aposentadoria = **ato complexo** (STF); competência exclusiva não pode ser delegada.
- **Responsabilidade Civil:** força maior exclui; danos nucleares = risco integral (independe de culpa); erro judiciário indeniza **mesmo após trânsito em julgado**; **regresso** exige **dolo ou culpa**; omissão exige violação de dever específico.

## Prova Discursiva / Prática

- **Tema (Cargo 17 — Analista TI, 50,00 pontos, máx. 30 linhas):** **Técnicas de análise de segurança das aplicações (SAST × DAST)**.
- **Quesitos exatos e pontuação (`04_prova_discursiva` + `07_padrao_resposta`):**
  1. **Definição de SAST (10,00 pts):** metodologia que analisa o **código-fonte ou versões compiladas** quando o programa **não está em execução**, visando encontrar vulnerabilidades de segurança.
  2. **Princípio de funcionamento da SAST (10,00 pts):** inspeção estática em estágios iniciais do desenvolvimento (SDLC), corrigindo falhas antes de compilar/implantar a versão final.
  3. **Definição de DAST (10,00 pts):** teste de segurança em aplicativo em **estado operacional (em execução)** para descobrir vulnerabilidades.
  4. **Princípio de funcionamento do DAST (10,00 pts):** **simula ataques automatizados** imitando um invasor malicioso, buscando respostas/resultados inesperados exploráveis.
  5. **Classificação *white box* × *black box* justificada (7,50 pts):** **SAST = *white box*** (caixa branca, pois acessa o código-fonte); **DAST = *black box*** (caixa preta, pois testa em execução sem conhecer o código-fonte).
  - **Apresentação e estrutura textual:** até **2,50 pontos** (legibilidade, margens, parágrafos e organização). *Total = 47,50 + 2,50 = 50,00 pontos.*

## Pegadinhas e Pontos de Atenção

- **Clássica Cebraspe de "inversão exata":** esta prova inverteu **`git push` × `git pull`**, **`mocks` × `stubs`**, **`utilidade` × `garantia` (ITIL 4)**, **`MTBF` × `MTTR`** e **`white box` × `black box`** (na discursiva, atenção máxima!).
- **Comandos falsos/trocados:** `yum find` (correto: `yum search`), `jboss-eap.log` (correto: `server.log`), `@extends` em Java (correto: `@Override`), `REFERENCES` em herança PostgreSQL (correto: `INHERITS`), `ALTER TABLE` como DML (correto: **DDL**), `DELETE` como DDL (correto: **DML**).
- **Rust e Python na leitura atenta:** `Arc::new(0)` não tem `Mutex`; `tabela[0][0]` imprime **`Alice`** (string), não a sublista `['Alice', 'Aprovada']`.
- **TCP/IP e segurança:** `ICMP` não é camada de transporte; cliente envia **`SYN`** (não `ACK`); **DevSecOps** mantém CI; **H2** é SQL relacional (não NoSQL); **Delphi** (ISO 31010) não é técnica de tratamento.
- **Direito Administrativo Cebraspe:** *dispensável* × *inexigível* (exclusividade = inexigível); regresso **exige** dolo ou culpa; decreto autônomo **não** aumenta despesa nem cria/extingue órgão.

## Checklist de Revisão

- [ ] Dominar padrão de resposta da discursiva: SAST (*white box*, estático, código-fonte) × DAST (*black box*, dinâmico, simula ataques)
- [ ] Revisar inversões clássicas Cebraspe: `git push`/`pull`, `mocks`/`stubs`, `utilidade`/`garantia`, `MTBF`/`MTTR`
- [ ] Revisar Java (`@Override`), Rust (`Arc<Mutex<T>>`), Python Pandas (`values.tolist()`) e `ServiceBase.Run()`
- [ ] Revisar RHEL 7 (`systemctl start/enable`, `subscription-manager`, `yum search`), `initrd`, Tomcat (`keytool`/HTTP2) e JBoss (`server.log`)
- [ ] Revisar TCP/IP (camadas, ICMP, handshake `SYN`, controle de congestionamento)
- [ ] Revisar PostgreSQL (`INHERITS` × `REFERENCES`), H2 (SQL), MySQL (`SHOW OPEN TABLES`), DDL × DML e 3FN
- [ ] Revisar *data lake* (*schema-on-read*), quórum NoSQL (latência escrita) e BD em memória (volatilidade)
- [ ] Revisar Scrum (iterativo), UML (objetos × implantação), SOA/ESB × microsserviços, *circuit breaker* e Ansible (nós gerenciados)
- [ ] Revisar Resoluções CNJ 335/2020 (PDPJ-Br), 396/2021 (PPINC-PJ, CGSI-PJ) e 522/2023
- [ ] Revisar PMBOK 7 (*roadmap*, linha de base), ISO 31010 (Delphi × HAZOP), NIST 800-53 / CIS v8, SDL, DevSecOps e OWASP SAMM
- [ ] Revisar ITIL 4 (prática de dev de software, SLM, disponibilidade) e COBIT 2019 (`EDM`, gestão de dados)
- [ ] Revisar Lei nº 14.133/21 (inexigibilidade × dispensa, orçamento sigiloso), decreto autônomo, auxílio-natalidade e responsabilidade civil
