# Material de Estudo — STJ (2024 • Cebraspe)

> **Órgão:** Superior Tribunal de Justiça (STJ)  
> **Cargos / Áreas:** Analista Judiciário — Apoio Especializado: **Cargo 3** (Análise de Sistemas de Informação) e **Cargo 18** (Suporte em Tecnologia da Informação)  
> **Banca:** Cebraspe (Certo/Errado; 120 itens — 50 Básicos + 70 Específicos)  
> **Ano:** 2024 (aplicação: 01/12/2024)  
> **Base de análise:** Provas objetivas (Básicos + Específicos Cargos 3 e 18), Provas Discursivas e Padrões de Resposta Definitivos.

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
| --- | --- | --- |
| Língua Portuguesa & Redação Oficial | Interpretação e reescrita (Lynn Hunt, Machado de Assis), polissemia, pronomes (`lho`), concordância (`mantêm`), Manual de Redação (endereçamento/vocativo, precisão) | Média |
| Direito Constitucional, Admin. & Legislação STJ | CF/88 (partidos, algemas, empregados públicos, RM/aglomerações, MP/polícia, conflito STJ), Lei 12.618/2012 (FUNPRESP-JUD), consórcios, Lei 14.133, LGPD/Res. STJ 5/2023, Lei 9.784/1999, CADH, PcD (Dec. 6.949/2009, Lei 13.146/2015, Res. CNJ 401/2021), Código de Conduta e RISTJ, LIA (Lei 8.429/1992), Agenda 2030 e Sustentabilidade (IN STJ/GDG 4/2024, Res. CNJ 400/2021) | Alta |
| Governança de TI, Projetos & Processos | ITIL v4, COBIT 2019, PDTIC/PETIC STJ, PMBOK (abordagem preditiva vs. adaptativa, IDC/CPI vs. *burn rate*, comunicação passiva), cadeia de valor, BPM, UML 2.5, indicadores direcionadores vs. de resultado | Alta |
| Normativos CNJ (PDPJ-Br, Segurança & Contratações) | Res. CNJ 335/2020 e 522/2023 (PDPJ-Br), Portarias CNJ 252 e 253/2020, Portaria CNJ 131/2021 e Res. CNJ 396/2021, Portaria CNJ 162/2021 (ENSC-PJ), Res. CNJ 468/2022 (contratações de TIC) | Alta |
| Engenharia de Software, Ágil & Arquitetura (Cargo 3) | Scrum e Kanban, MPS.BR 2021, CMMI-DEV v2, APF (IFPUG — estado consistente), arquitetura em camadas/referência, requisitos funcionais/não funcionais/domínio, RESTful, JSON, DDD (*bounded contexts*, linguagem ubíqua), OO/herança, Clean Code (SRP), *refactoring*, JUnit (`@EnabledOnOs`), Hibernate (`Eager`), Angular/CSS3/HTML5/XML, eMAG | Alta |
| Java, Microsserviços, DevOps & Kubernetes (Cargos 3 e 18) | Java (operador ternário), Flyway, Zuul, MapStruct, Swagger, H2, Keycloak, Webhooks, Git (`clone --bare -l`, *merge*, Gitflow), CI/CD, Kubernetes (*pod*, *master/control plane* vs. *worker*, `etcd`) | Alta |
| Redes, Infraestrutura & Monitoramento (Cargo 18) | Jumbo frames (MTU), par trançado Cat 5/5e, 802.11 (CSMA/CA), fibra multimodo vs. monomodo, VLAN, NAT dinâmico vs. PAT, roteador (Camada 3), LDAP/TLS, IMAP (TCP/143), AD (`edb.log` vs. `ntds.dit`), VPN (SSL/TLS vs. IPsec/AH), SYN flood, Nagios (`-v`), SNMP (UDP) | Alta |
| Segurança da Informação & Desenv. Seguro | ISO/IEC 27001:2013 e 27002:2022, políticas, autenticidade vs. integridade, GCN vs. gestão de incidentes, OAuth 2.0 e OIDC, *access point spoofing* vs. *wardriving*, DoS/DDoS, SPF vs. DKIM, *spear phishing*/*whaling*, APT, *leakware*/*doxware*, MITRE ATT&CK, NIST SSDF (RV), SDL, CLASP, OWASP Top 10, criptografia ECC, programação defensiva | Alta |
| Banco de Dados, Ciência de Dados, BI & IA | PostgreSQL (`Postmaster`, usuário `postgres`), NoSQL (documentos em JSON/BSON, não apenas XML), ACID (atomicidade), 3FN, DW (desnormalizado) vs. OLTP, OLAP, ETL (T vs. L), Big Data, *data mining*, *feedforward* vs. recorrentes, *stemming*, regressão linear vs. logística, RAG, GMM, curva ROC/AUC | Alta |

## Resumo Direcionado

### Conhecimentos Básicos (Português, Redação Oficial e Legislação)
- **Redação Oficial:** Entre autoridades de mesma hierarquia (ex.: presidente do STJ ao presidente do STF), usa-se **A Sua Excelência o Senhor** (endereçamento) e **Senhor Ministro** (vocativo); atributo **precisão** = articulação de linguagem comum ou técnica para perfeita compreensão.
- **CF/88:** Partidos prestam contas à **Justiça Eleitoral** (não aos Tribunais de Contas). Algemas apenas em casos excepcionais (SV 11). Empregados públicos ingressam por concurso público. Estados criam RM, aglomerações urbanas e microrregiões por **lei complementar** (não depende de cada município). MP exerce controle **externo** da atividade policial (não interno). Conflito entre juiz do trabalho (TRT) e juiz de direito (TJ) → competência originária do **STJ** (art. 105, I, *d*).
- **FUNPRESP-JUD (Lei 12.618/2012):** Cessão com ônus para o cessionário obriga o cessionário a recolher a contribuição do patrocinador. Teto da diretoria executiva = subsídio de ministro do STF. Opção de migração é **irrevogável e irretratável**. **É permitida** fundação única contemplando os três Poderes (a vedação não existe; podem criar fundação própria ou compartilhada).
- **Licitações, Consórcios e LGPD:** Consórcio público = pessoa jurídica de direito público ou privado (Lei 11.107/2005). Funções de confiança (chefia, direção, assessoramento) exigem **servidor efetivo** (não dispensa concurso; cargo em comissão é que dispensa). Lei 14.133 admite margem de preferência para bens/serviços com normas técnicas brasileiras; se capacidade produtiva for insuficiente, o edital pode prever aquisição complementar. **Lei 9.784/1999:** motivação *aliunde* (concordância com pareceres/decisões anteriores) **é permitida** (art. 50, § 1º).
- **Direitos Humanos e PcD:** Convenção sobre Direitos das PcD (Dec. 6.949/2009) tem status de **Emenda Constitucional** (art. 5º, § 3º, CF) e exige adaptação razoável inclusive para privados de liberdade. **Lei 13.146/2015 (art. 28, § 1º):** instituições privadas **não podem** cobrar valores adicionais para inclusão. **Pacto de São José (Dec. 678/1992):** veda restabelecimento da pena de morte abolida e fixa readaptação social como finalidade essencial da pena privativa de liberdade.
- **LIA (Lei 8.429/1992 pós-14.230/2021):** Atos contra princípios exigem **lesividade relevante**; entidades privadas com benefício fiscal também são tuteladas; negar publicidade a atos oficiais = atentado contra **princípios** (art. 11, IV), não prejuízo ao erário; **não existe** improbidade culposa para agente ou terceiro (exige dolo).
- **Normas STJ e Sustentabilidade:** **Res. CNJ 400/2021:** critérios de sustentabilidade são obrigatórios também em obras/reformas/manutenção predial. **Código de Conduta STJ:** redução da subjetividade interpretativa é objetivo; cópias necessárias às atribuições ordinárias não dependem de autorização prévia. **RISTJ:** CJF funciona junto ao STJ; Conselho de Administração aprova critérios de progressão/ascensão.

### Governança de TI, Projetos, Processos e Normativos CNJ
- **COBIT 2019:** Princípio *Aplicar modelo único integrado* vs. *Abordagem holística* (componentes — processos, estruturas, arquiteturas, pessoas — atuando em conjunto compõem a **abordagem holística**, não o modelo integrado).
- **ITIL v4:** Substituiu o ciclo de vida do ITIL v3 por **Sistema de Valor de Serviço (SVS)** e 34 práticas (Gerais, de Gerenciamento de Serviço — incluindo *Infraestrutura e Gerenciamento de Plataforma* — e Técnicas). "Estratégia de serviços do ciclo de vida" é terminologia do ITIL v3!
- **PMBOK e Processos:** Escopo sujeito a mudanças → abordagem **adaptativa/ágil**, não preditiva. **IDC (CPI)** = `VA / CR` (não é *burn rate*; *burn rate* é taxa de consumo de orçamento/recursos). **Comunicação passiva** = busca indireta em repositórios/políticas/modelos online. **Indicadores direcionadores (*leading*)** antecipam/permitem alterar resultados; indicadores de resultado (*lagging*) apenas monitoram o efeito. **Processo primário** entrega valor ao cliente; de **gerenciamento** mede, monitora e controla. **Cadeia de valor** = visão macro ponta a ponta; sua limitação é justamente precisar de decomposição adicional em notações detalhadas.
- **Normativos CNJ:**
  - **PDPJ-Br (Res. 335/2020 e 522/2023):** modelo de desenvolvimento **colaborativo/descentralizado** em comunidade (não centralizado!). **Portarias 252 e 253/2020:** serviços estruturantes = funcionalidades básicas do PJe + integração/coreografia/interoperabilidade; **Comitê Gestor Nacional** coordena a governança.
  - **Res. 396/2021 (ENSC-PJ):** funções do protocolo de prevenção incluem identificar, proteger, detectar, responder **e recuperar** (5 funções). Gerenciamento de crises: planejamento, execução e melhoria contínua. Desinstalar *plug-ins/add-ons* não autorizados = função **proteger** (não detectar).
  - **Portaria CNJ 131/2021:** *merge request* na PDPJ-Br exige aprovação de pelo menos **dois tribunais distintos** do desenvolvedor.
  - **Res. 468/2022 (Contratações TIC):** fase de planejamento **não** é facultativa na inexigibilidade (em regra obrigatória). Equipe de gestão de contrato = Gestor + fiscais demandante, técnico e administrativo. Equipe de planejamento apoia pregoeiro/comissão na seleção do fornecedor e PoC.

### Engenharia de Software, Ágil, DevOps e Arquitetura
- **Ágil:** **Kanban** limita o *WIP* (*Work in Progress*), mas **não usa *sprints*** (fluxo contínuo); *sprints* são do **Scrum**.
- **Qualidade e Estimativa:** **CMMI-DEV v2 Nível 5 (Em Otimização)** → análise de causa-raiz com técnicas estatísticas e quantitativas. **MPS.BR 2021** organiza processos em grupos (SW = software; SV = serviços — não divide SW em "serviços e organizacionais"). **APF/IFPUG:** estado consistente = processamento concluído, requisito funcional atendido, sem ações pendentes.
- **Arquitetura, DDD e OO:** RESTful = *stateless* (sem estado). JSON: um objeto contém pares `"chave": valor`, cujo valor pode ser primitivo, array ou outro objeto. Regras de negócio ficam na camada de **lógica de negócio**, não na de apresentação. **DDD:** *bounded contexts* mapeados em *context map*; **linguagem ubíqua** é vocabulário compartilhado entre negócio e TI (não linguagem de marcação XML!). **Herança OO:** subclasses **herdam** e podem sobrescrever (*override*) métodos da classe-pai (o inverso do que o item propôs). **Clean Code (SRP):** uma única razão para mudar. **Refactoring:** melhora estrutura interna **sem alterar** comportamento externo.
- **Java & Ecossistema:**
  - Operador ternário aninhado: `int x=11, y=-7, z=22; (x>=y) ? ((x>=z)?x:z) : ((y>=z)?y:z)` → retorna o maior (`22`).
  - **Flyway:** versionamento/migração de schema de banco de dados (DevOps para BD).
  - **Zuul:** API Gateway para roteamento dinâmico, monitoramento e filtros de segurança.
  - **MapStruct:** gerador de código em tempo de compilação para mapeamento entre Java Beans/DTOs.
  - **Swagger/OpenAPI:** especificação/documentação de APIs REST (não é uma interface API exclusiva de Java).
  - **H2:** banco **relacional** (SQL) em memória/embarcado, **não** NoSQL chave-valor.
  - **Keycloak:** IAM / SSO (OAuth2, OIDC, SAML), **não** gerenciador de infraestrutura Docker.
  - **Webhooks:** *callbacks* HTTP orientados a eventos em tempo real.
- **DevOps, Git & Kubernetes:**
  - **CI** = integração contínua (build/testes automatizados + artefato no repositório). **CD (*Continuous Delivery*)** = pronto para deploy em produção (manual/gate); *Continuous Deployment* = deploy automático em produção.
  - `git clone --bare -l /home/projetox/.git /pub/projetox` → clona repositório local como *bare* (sem *working tree*) usando *hardlinks* (`-l`); **não** faz *merge* com `master`.
  - **Gitflow:** branch principal de produção é `main`/`master`, **não** `feature`.
  - **Kubernetes:** menor unidade = **pod** (1+ contêineres); **`etcd`** = BD distribuído chave-valor com estado/configuração do cluster. ***Control plane* (master)** coordena e mantém saúde; ***worker nodes*** executam os pods.
- **Frontend & Acessibilidade:** **Angular** é framework TypeScript. **CSS3** transformações 3D atuam nos eixos X, Y **e Z** (não apenas bidimensional). **XML** é linguagem de **marcação** (não programação). **JUnit 5 `@EnabledOnOs`** restringe a execução a SO(s) específico(s). **Hibernate `FetchType.EAGER`** carrega imediatamente as entidades associadas na consulta. **eMAG:** orienta comportamento/estrutura/conteúdo acessível (inclui opção de estender/alterar limite de tempo).

### Redes, Infraestrutura e Monitoramento (Cargo 18)
- **Camada Física e Enlace:** **Jumbo frames** elevam MTU de 1.500 bytes para ~9.000 bytes (reduz *overhead*). Par trançado = 4 pares com taxas de torção diferentes (reduz *crosstalk*). **Cat 5 / 5e:** 100 Mbps / 1 Gbps, 100 MHz, até 100 m. **IEEE 802.11:** **CSMA/CA** previne colisões no meio compartilhado (não encripta dados — encriptação é WPA2/WPA3). **Fibra multimodo:** núcleo **50 ou 62,5 μm** (curtas distâncias); **monomodo:** núcleo **8–10 μm** (até dezenas de km em 10G).
- **Camadas 3 a 7 e Serviços:** **VLAN** segmenta logicamente domínio de *broadcast*. **NAT dinâmico** mapeia IP privado a um **pool** de IPs públicos; usar um único IP público da interface com portas distintas é **PAT / Overload**. **Roteador** opera na **Camada 3 (Rede)** e usa IP (não DNS/Camada 2). **LDAP** usa **TLS** (LDAPS ou StartTLS) para criptografia. **IMAP** usa **TCP** porta **143** (não UDP). **AD:** banco de dados fica em **`ntds.dit`**; `edb.log` é log de transações. **SNMP** usa **UDP** (161/162) e versões 1/2c têm fragilidades de segurança.
- **Nagios:** Validação de sintaxe da configuração no Linux:
  ```bash
  /usr/local/nagios/bin/nagios -v /usr/local/nagios/etc/nagios.cfg
  ```

### Segurança da Informação & Desenvolvimento Seguro
- **ISO/IEC 27001 e 27002:2022:** 4 temas de controles: **organizacionais**, de **pessoas**, **físicos** e **tecnológicos**. Alta direção demonstra liderança promovendo melhoria contínua. Políticas específicas por tema devem alinhar-se à política geral.
- **Princípios, GCN e Incidentes:** **Integridade** = não modificação/destruição não autorizada ou acidental; **autenticidade** = comprovação de origem/identidade. **Gestão de incidentes** trata eventos/impactos cibernéticos; **GCN** garante continuidade das operações críticas diante de interrupções.
- **OAuth 2.0 / OIDC:** OAuth 2.0 usa *refresh tokens* para renovar *access tokens*; **OpenID Connect (OIDC)** adiciona camada de **autenticação** sobre a autorização do OAuth 2.0.
- **Ataques e Email:** Circular fisicamente buscando redes Wi-Fi = ***wardriving*** (não *access point spoofing*). **DoS** = fonte única; **DDoS** = múltiplas fontes (*botnet*). **SYN flood** inunda pacotes **TCP SYN** (esgota fila *half-open*), não requisições HTTP. **VPN SSL/TLS** não usa cabeçalho **AH** (AH e ESP são do **IPsec**). **SPF** valida IP remetente via registro DNS (não assina digitalmente); assinatura com chave pública é **DKIM**. ***Spear phishing*** = alvo/grupo específico; ***whaling*** = altos executivos (CEO/CFO). **APT** = alvo específico, stealth e persistência prolongada (não "entrada e saída rápidas"). ***Leakware/doxware*** ameaça **divulgar/expor** dados sensíveis (não destruir; destruir = *wiper*).
- **Desenvolvimento Seguro & Cripto:** **NIST SSDF** prática **RV** = responder a vulnerabilidades pós-implantação. **SDL** = modelagem de ameaças na fase de *design*. **CLASP** cobre **todo o SDLC** (não só testes). **OWASP Top 10** foca em **aplicações web/APIs** (não SOs). **ECC** (curvas elípticas) = criptografia assimétrica baseada no ECDLP (logaritmo discreto). **MITRE ATT&CK** = base de táticas/técnicas adversárias (TTPs).

### Banco de Dados, Ciência de Dados, BI e IA
- **PostgreSQL:** Processo principal **`Postmaster`** (gerencia filhos/conexões). Usuário administrador do SGBD (`postgres`) **não** é obrigatoriamente o `root` do SO.
- **Modelagem e NoSQL:** **3FN** = sem dependências transitivas (colunas não-chave dependem diretamente da chave primária). **NoSQL documentos** armazenam tipicamente **JSON/BSON** (não exclusivamente XML). **ACID** é de bancos **transacionais/relacionais** (não Big Data em geral); atomicidade = tudo ou nada. **DW** = dados históricos/analíticos, modelagem dimensional **desnormalizada** (esquema estrela), não OLTP. **ETL:** *Extract* coleta, ***Transform*** limpa/padroniza, ***Load*** carrega no destino.
- **IA & ML:** **Feedforward** propaga sinal em sentido único (sem *feedback* recorrente na inferência). **Stemming** reduz palavras ao radical. **Regressão linear múltipla** produz valores **contínuos** (não restritos a `[0,1]`; probabilidade `[0,1]` é **regressão logística**). **RAG** integra busca contextual externa ao *prompt* de um LLM. **GMM** (*Gaussian Mixture Model*) = agrupamento probabilístico não supervisionado. **AUC-ROC** é método **não paramétrico** (não assume normalidade).

## Prova Discursiva / Prática

### Cargo 3 — Análise de Sistemas de Informação (40,00 pontos; máx. 30 linhas)
- **Tema:** Situação hipotética de empresa de software com falhas em controles internos e governança de TI decidindo implementar o **COBIT 2019**.
- **Itens exigidos e pontuação (até 2,00 pts apresentação/estrutura + 38,00 pts conteúdo):**
  1. Dois impactos de falhas nos controles internos na operação e estratégia (**8,00 pts**).
  2. Dois impactos de deficiências na governança de TI na operação e estratégia (**8,00 pts**).
  3. Dois benefícios esperados da implementação do COBIT 2019 (**10,00 pts**).
  4. Três medidas de um plano de ação para implementar o COBIT 2019 (**12,00 pts**).
- **Chaves do Padrão de Resposta Definitivo:**
  - *Controles internos:* acesso não autorizado, incidentes, perda de dados/violações de conformidade, fraude interna, queda de produtividade/qualidade de software, danos à reputação e perda de confiança.
  - *Deficiências de governança:* desalinhamento TI-estratégia, má alocação de recursos, custos excessivos/multas, prejuízo à inovação/competitividade, comunicação precária e decisões estratégicas falhas.
  - *Benefícios COBIT 2019:* controles internos robustos, conformidade (ex.: LGPD), criação de valor, integração de objetivos de TI aos estratégicos, otimização de recursos, gestão de riscos e engajamento de *stakeholders*.
  - *Plano de ação:* diagnosticar cenário atual e lacunas, definir estado futuro/objetivos/metas, capacitar equipes, comunicar mudanças amplamente, integrar com ITIL/ISO, definir prioridades/prazos/responsáveis e monitorar/melhorar continuamente.

### Cargo 18 — Suporte em Tecnologia da Informação (40,00 pontos; máx. 30 linhas)
- **Tema:** **Criptografia** no âmbito da segurança da informação.
- **Itens exigidos e pontuação (até 2,00 pts apresentação/estrutura + 38,00 pts conteúdo):**
  1. Funcionamento da criptografia simétrica e assimétrica (**14,00 pts**).
  2. Conceito de certificado digital e dois usos (**12,00 pts**).
  3. Conceito de algoritmos de hash e seus princípios (**12,00 pts**).
- **Chaves do Padrão de Resposta Definitivo:**
  - *Simétrica:* chave única/secreta compartilhada entre emissor e receptor. *Assimétrica:* par de chaves (pública para cifrar, privada do receptor para decifrar).
  - *Certificado digital:* documento eletrônico que identifica pessoa/empresa na Internet; usos: assinatura digital com validade jurídica, acesso a serviços públicos (RFB/INSS), bancos, NF-e, sistemas corporativos.
  - *Hash:* função criptográfica que transforma entrada de qualquer tamanho em saída de tamanho fixo (integridade e assinaturas digitais); princípios: **irreversibilidade**, **unicidade**, **resistência à colisão** e **recorrência** (determinismo).

## Pegadinhas e Pontos de Atenção

- **Troca clássica de definições (Cebraspe):** *Autenticidade* vs. *Integridade*; *SPF* vs. *DKIM*; *Wardriving* vs. *AP spoofing*; *Leakware* vs. *Wiper*; *Master* vs. *Worker* no Kubernetes; *CI* vs. *CD*; *Linear* vs. *Logística*; *Multimodo* vs. *Monomodo*; *AH (IPsec)* vs. *SSL/TLS*; *SYN Flood* vs. *HTTP Flood*; *H2 (relacional)* vs. *NoSQL*.
- **Restrições falsas ("exclusivamente", "apenas", "somente"):** CLASP "exclusivamente em testes", OWASP "apenas sistemas operacionais", Big Data "apenas volume", sustentabilidade CNJ "facultativa para obras", RISTJ "à exceção apenas de HC", motivação Lei 9.784 "não podendo ser *aliunde*".
- **Mistura de versões de frameworks:** COBIT 2019 com princípio rotulado errado; ITIL v4 descrito com "Estratégia de Serviços do ciclo de vida" (conceito do ITIL v3); MPS.BR 2021 com estrutura de processos trocada.
- **Normativos próprios do Judiciário/STJ:** Errar quem é o modelo da PDPJ-Br (colaborativo, não centralizado) ou dispensar planejamento em inexigibilidade na Res. CNJ 468/2022.
- **Discursiva objetiva:** No Cebraspe, cada item é pontuado por **contagem exata** de exemplos/medidas (ex.: pedir 3 medidas e listar 2 dá Conceito 2 de 3).

## Checklist de Revisão

- [ ] Diferenciar corretamente as 4 categorias de controles da ISO/IEC 27002:2022 (organizacionais, pessoas, físicos, tecnológicos)
- [ ] Revisar princípios do COBIT 2019 (especialmente *Abordagem holística* vs. *Modelo único integrado*) e estrutura SVS do ITIL v4
- [ ] Fixar Resoluções CNJ 335/2020, 396/2021, 400/2021, 401/2021, 468/2022 e Portarias 131/2021, 162/2021, 252/2020
- [ ] Revisar CI vs. Continuous Delivery vs. Continuous Deployment, Git (`clone --bare`, Gitflow) e Kubernetes (*control plane*, *worker*, *pod*, `etcd`)
- [ ] Dominar distinções de Cargo 3: Flyway, Zuul, MapStruct, Swagger, H2, Keycloak, DDD, APF/IFPUG e CMMI-DEV v2
- [ ] Dominar redes Cargo 18: MTU/Jumbo frames, Cat 5e, fibra mono vs. multimodo, NAT vs. PAT, LDAP/TLS, IMAP TCP/143, `ntds.dit`, `nagios -v`
- [ ] Revisar ataques e protocolos: SPF/DKIM, OAuth2/OIDC, SYN flood, APT, *leakware/doxware*, *whaling*, SSDF/SDL/CLASP/OWASP
- [ ] Revisar BD/BI/IA: 3FN, DW vs. OLTP, ETL, `Postmaster`, regressão linear vs. logística, RAG, GMM, AUC-ROC
- [ ] Memorizar os 4 princípios do *hash* e fluxo simétrico/assimétrico + certificado digital (discursiva Cargo 18)
- [ ] Revisar Lei 12.618/2012 (FUNPRESP-JUD), Lei 8.429/1992 (pós-14.230), Lei 13.146/2015 e Redação Oficial
