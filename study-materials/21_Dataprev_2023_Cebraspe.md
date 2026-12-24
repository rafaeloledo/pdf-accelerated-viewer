# Material de Estudo — Dataprev (2023 • CEBRASPE)

> **Cargos analisados (Nível Superior):**  
> • **Cargo 7** — Desenvolvimento de Software  
> • **Cargo 11** — Engenharia de Dados  
> • **Cargo 19** — Segurança Cibernética e Proteção de Dados *(prova específica de Segurança Cibernética)*  
> • **Cargo 20** — Segurança da Informação e Proteção de Dados  
> **Banca:** CEBRASPE (formato **Certo / Errado** — 120 itens/cargo)  
> **Ano:** 2023  
> **Base de análise:** **5 cadernos integrais de Provas Objetivas** (Conhecimentos Gerais itens 1–50 + Específicos itens 51–120 de cada cargo; *sem gabarito oficial e sem prova discursiva neste acervo*).

## Arquitetura da Prova (120 itens Certo / Errado)

- **Conhecimentos Gerais (itens 1–50, comum aos 4 cargos):** Língua Portuguesa (1–20), Língua Inglesa (21–30), Raciocínio Lógico (31–35), Atualidades (36–40) e **Legislação de SI e Proteção de Dados (41–50)**.
- **Conhecimentos Específicos (itens 51–120):** 70 itens por cargo — **com um bloco comum compartilhado** (POSIN, ISO/IEC 27002:2022, SSDLC, OWASP, PMBOK 7, Gestão de Riscos, ITIL 4, COBIT 2019, BPMN e Cloud/IaC).
- **Regra expressa no caderno:** ausência de marcação ou dupla marcação **não são apenadas** (não recebem pontuação negativa).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões/edital | Prioridade |
| :--- | :--- | :---: |
| **Português e Inglês** *(1–30)* | Interpretação (cibersegurança/LGPD, IBGE mortalidade, *embedded BI*, microplásticos), crase, conjunções (`pois` vs `então`), vírgulas, `sobre`/`sob`, reescrita/concordância (`é necessário dados`), vocabulário e inferência em inglês. | Alta |
| **Raciocínio Lógico e Atualidades** *(31–40)* | Argumentação válida (`P1, P2, P3 ⊢ C`), nº de linhas da tabela-verdade ($2^n$), contrapositiva, negação de disjunção/condicional, incêndios no Havaí (2023), BRICS/Ucrânia, SIN (energia), SELIC/COPOM, inflação na Argentina. | Média |
| **Legislação SI e Proteção de Dados** *(41–50 + Cargo 20)* | LAI (12.527/2011), Delitos Informáticos (12.737/2012), Marco Civil (12.965/2014), LGPD (13.709/2018), **GDPR**, E-Ciber, PNSI (Dec. 9.637/2018), Dec. 10.748/2021, Dec. 11.200/2022, Plano de Gestão de Incidentes, **IN GSI nº 1, 2, 3, 5 e 6**. | Máxima |
| **Núcleo Comum de Governança, Riscos e Cloud** *(repetido entre cargos)* | POSIN, **ABNT NBR ISO/IEC 27002:2022**, SSDLC, análise estática vs dinâmica, OWASP Top 10, **PMBOK 7ª ed.**, Gestão de Riscos, **ITIL 4**, **COBIT 2019**, **BPMN**, IaaS/PaaS/SaaS, nuvem pública/privada, zonas de disponibilidade e **IaC**. | Máxima |
| **Desenvolvimento de Software** *(Cargo 7)* | JavaScript, Clean Code, Web Services, SonarQube, intranet/extranet, UDDI, XSLT/XPath, DevOps, testes ágeis, **APF** (SE), Scrum 2020, Kanban (WIP), reuso, requisitos, CSS, HTTPS handshake, PWA, blockchain, arquitetura hexagonal, IA (máquinas reativas), CMS desacoplado, MongoDB, MER/normalização/SQL (DCL/DDL/VIEW/UNION/produto cartesiano). | Alta |
| **Engenharia de Dados** *(Cargo 11)* | BI, SAD/DSS, APF (contagem de aplicação), análise prescritiva vs descritiva, mineração de processos, ER, dashboards (3 camadas), estruturado/semiestruturado, PDCA na avaliação de modelos, **ETL vs ELT**, OLTP vs OLAP, modelagem conceitual/dimensional (estrela/floco de neve), 1FN/2FN/3FN, integridade referencial, JOINs ANSI, DDL/DML, Data Lake vs relacional. | Alta |
| **Segurança Cibernética** *(Cargo 19)* | **SNMPv1/v2/v3**, **MIB-II / RMON1 / RMON2**, criptografia (Blowfish, AES, assimétrica), X.509, assinatura digital, IDS/IPS, ACL por coluna, **ISO 27005 / 22301**, LGPD, **BAS**, **SIEM**, **NIST CSF** (5 funções), firewall/proxy/NAT, pentest BlackBox, **STRIDE**, **NIST SP 800-61**, **MITRE ATT&CK**, SAST vs DAST, Pandas, IoT, **802.11g/802.1Q/802.3**, OSI e UDP. | Alta |
| **Segurança da Informação & Cloud** *(Cargo 20)* | Legislação GSI/LGPD/GDPR (detalhada), ciclo de Deming (PDCA/SGSI), biometria, IP, criptografia, phishing vs *man-in-the-middle*, blockchain, TCP/IP vs X.25, IPsec, Assembly/Python, contêineres, Microsoft 365 E5 (Power BI Pro), *privacy/security by design and by default*, **Azure** (Blob Storage, Bastion/`AzureBastionSubnet`, Data Services), **GCP** (Dataproc, Apigee), **AWS** (Direct Connect, VMware Cloud SLA). | Alta |

## Resumo Direcionado

### Conhecimentos Gerais: Português, Inglês, RLM e Atualidades
- **Português (CEBRASPE):** clássicos de reescrita e gramática:
  - *Crase:* proibida antes de masculino plural indeterminado (*"a riscos substanciais"* — item 7).
  - *Conjunções:* **`pois`** (explicativa/causal) ≠ **`então`** (conclusiva — item 8).
  - *Concordância:* *"É necessário dados"* (sem artigo) vs *"São necessários os dados"* (item 20).
  - *Parônimos:* **`sobre`** (acerca de) vs **`sob`** (embaixo de — item 16).
  - *Vírgulas:* restringir vs explicar em particípios intercalados (*", publicados no DOU,"* — item 15).
- **Raciocínio Lógico (itens 31–35):**
  - $P_1: (R \lor D) \rightarrow P$ tem **3 proposições simples** ($R, D, P$) → tabela-verdade com $2^3 = \mathbf{8}$ linhas (não < 6!).
  - $P_2: P \rightarrow A$: **equivalente** é a contrapositiva ($\neg A \rightarrow \neg P$), **não** a negação de ambos ($\neg P \rightarrow \neg A$)! E se $A$ é V, $P \rightarrow A$ é sempre **V**.
  - Negação de $(R \lor D) \rightarrow P$: **MANÉ** (mantém a 1ª e nega a 2ª) = $(R \lor D) \land \neg P$.
  - Validade (`P1, P2, P3 ⊢ C`): de $P_3$ ($\neg D \land A$), **não** se conclui $P$ (afirmação do consequente em $P_2$) → argumento **inválido**!

### Legislação de SI, Proteção de Dados e INs do GSI *(Altíssima incidência!)*
| Norma | Ponto crítico cobrado nas provas (Gerais + Cargo 20) |
| :--- | :--- |
| **LAI (Lei nº 12.527/2011)** | Busca/fornecimento gratuitos (cobra-se apenas reprodução); **CGU** como instância recursal para info não sigilosa |
| **Lei nº 12.737/2012** | Produzir/distribuir malware p/ invasão = mesma pena do art. 154-A; ação pública incondicionada contra concessionária |
| **Marco Civil (Lei nº 12.965/2014)** | **Dados cadastrais** podem ser requisitados sem ordem judicial por autoridade competente; não suspensão salvo débito direto |
| **LGPD (Lei nº 13.709/2018)** | Exceções (art. 4º); crianças = 1 dos pais/resp.; multa simples = **2%** (teto R$ 50 mi); **operador** ≠ encarregado; **pseudonimização** ≠ anonimização; ANPD = 5 diretores |
| **GDPR (União Europeia)** | **Revogou/substituiu** a Diretiva 95/46/CE; cobre tratamento automatizado **e** não automatizado em ficheiros |
| **PNSI (Dec. nº 9.637/2018)** | Participação no CGSI é prestação de serviço público **não remunerada**; capacitação de RH é princípio |
| **Dec. nº 10.748/2021** | Rede Federal de Gestão de Incidentes Cibernéticos e equipes setoriais |
| **Dec. nº 11.200/2022** | Plano Nacional de Segurança de Infraestruturas Críticas (monitoramento contínuo e proteção) |
| **IN GSI nº 1 / nº 2 / nº 3** | **IN 1:** POSIN (gestor + comitê interno) • **IN 2:** ETIR obrigatória p/ quem administra rede • **IN 3:** continuidade |
| **IN GSI nº 5 / nº 6** | **IN 5:** nuvem para sistemas estruturantes • **IN 6:** uso de mídias sociais institucionais |

### Núcleo Comum: Governança, Riscos, ISO 27002:2022 e Cloud/IaC
- **ITIL 4:** solicitação regular acordada = **Gerenciamento de Solicitação de Serviço** *(não Gerenciamento de Incidente!)*.
- **COBIT 2019:** **DSS** contém solicitações, incidentes, problemas e continuidade; **APO02** = estratégia gerenciada.
- **PMBOK 7ª ed.:** princípio **Enfoque no Valor** (resultados > entregas); domínios de desempenho **não** são executados em sprints nem em sequência fixa.
- **ISO/IEC 27002:2022:** acessos privilegiados restritos/controlados/com expiração; evitar e-mail de terceiros para segredos temporários; chaves comprometidas **não** devem continuar ativas (destruir ou arquivar com rigor conforme política); acesso a código-fonte restrito (suporte **não** tem acesso irrestrito!).
- **SSDLC / OWASP Top 10:** *modelagem de ameaças* no design; *revisão de código* ocorre na implementação (não só no design); análise **estática (SAST)** = caixa branca sem executar (acha sintaxe e XSS); análise **dinâmica (DAST)** = caixa preta em execução (acha exceções não tratadas). **Security Misconfiguration** = senhas/contas *default*; **Insecure Design** ≠ mitigação de SQLi com `LIMIT`.
- **Cloud & IaC:** `IaaS` (pago por uso), `PaaS` (cliente foca na aplicação), `SaaS` (não *"service as a software"* — pegadinha!). **Nuvem privada** é infraestrutura **dedicada** (não compartilhada!). **Front-end** é o lado cliente/dispositivo (infra de storage/segurança está no **back-end**!). **Zonas de disponibilidade** = data centers isolados dentro de uma região.

### Quadro Técnico Rápido: SNMP, ETL/ELT e OLTP/OLAP
| Comparativo | Coluna A | Coluna B |
| :--- | :--- | :--- |
| **SNMP v1 / v2 / v3** | **v1:** comunidade texto claro (`RO`/`RW`), **UDP 161/162** | **v2:** + `GetBulk` e `Inform` • **v3:** + autenticação e privacidade |
| **ETL × ELT** | **ETL:** transforma antes; menos espaço no destino | **ELT:** carrega bruto; menor custo de manutenção em Data Lake |
| **OLTP × OLAP** | **OLTP:** transacional/operacional (3FN) | **OLAP:** analítico (DW/Data Mart, estrela/floco de neve) |
| **IDS × IPS** | **IDS:** passivo, monitora e alerta | **IPS:** ativo, detecta e bloqueia tráfego malicioso |
| **SAST × DAST** | **SAST:** caixa branca, sem executar código | **DAST:** caixa preta, aplicação em execução |
| **Privacy by Design × Default** | **Design:** privacidade em todo o ciclo de vida | **Default:** dados protegidos automaticamente sem ação do usuário |

### Especialidades: Dev (C7), Dados (C11), Cibernética (C19) e SI (C20)
- **Cargo 7 (Dev):** JS é dinamicamente tipado (não exige compilação/inicialização prévia estrita); **Clean Code** declara variáveis próximas ao uso (não todas no topo); **intranet e extranet** são ambas redes privadas (extranet dá acesso controlado a parceiros externos); **Scrum Master** é líder-servidor (não "administra recursos"); **Kanban** exige **limites de WIP**; **blockchain** dispensa terceira parte mediadora; **Arquitetura Hexagonal** isola domínio da infraestrutura; **MongoDB** *collection* ≈ **tabela** (não tupla — documento ≈ tupla!); **DDL** = `CREATE/ALTER/DROP` (`UPDATE` é **DML**); **VIEW** não armazena linhas físicas próprias; `SELECT` sem `WHERE` em múltiplas tabelas = **produto cartesiano**; `UNION` exige **mesmo número e compatibilidade de tipos**.
- **Cargo 11 (Dados):** **BI** transforma dado → informação → decisão → ação; **OLTP** (transacional) vs **OLAP** (DW/Data Mart); **ETL** transforma antes (economiza armazenamento no destino) vs **ELT** transforma depois (tende a ter menor custo de manutenção em data lakes/nuvem); **XML/CSV/JSON** são **semiestruturados** (não puramente estruturados!); **Estrela/Floco de Neve** são modelos **dimensionais** (não relacionais), e a **tabela Fato** (não dimensão) é a maior!; **3FN** implica obrigatoriamente **2FN e 1FN**; **ANSI SQL** tem também **`FULL OUTER JOIN`** (além de INNER, LEFT, RIGHT, CROSS); **DML** manipula *dados* (não estrutura/objetos).
- **Cargo 19 (Cibernética):** **SNMP** usa portas **UDP 161 (agente) e 162 (gerente)** (não 31/32!); SNMPv1 usa comunidades em texto claro (`read-only`, `read-write`); SNMPv2 adicionou `GetBulkRequest` e `Inform`; SNMPv3 adiciona autenticação e privacidade/integridade. **AES** tem bloco de **128 bits** (64 bits é DES/Blowfish!). **X.509** **nunca** contém a chave privada. **Assinatura digital** garante autenticidade, integridade e não repúdio (**não** confidencialidade!). **IDS** (passivo/alerta) vs **IPS** (ativo/bloqueia). **NIST CSF** (versão da prova: 5 funções — Identificar, Proteger, Detectar, Responder, Recuperar — **não** estritamente sequenciais). **NIST SP 800-61** (4 fases: preparação; detecção e análise; contenção/erradicação/recuperação; pós-incidente). **802.11g** = 2,4 GHz / 54 Mbps; **802.1Q** (não 801.Q!) = VLAN trunk; **802.3** = Ethernet/CSMA-CD; **UDP** = sem conexão, sem garantia de entrega e sem criptografia 3DES nativa.
- **Cargo 20 (SI & Cloud):** **Phishing** ≠ interceptação *Man-in-the-Middle*! **X.25** não é camada de aplicação TCP/IP. **Privacy by Design** (todo o ciclo) vs **Privacy by Default** (proteção automática sem ação do usuário); *Security by Design* é **desde** a fase de design (não *após*). **Azure Blob Storage** (objetos), **Azure Bastion** (exige sub-rede `AzureBastionSubnet`), **GCP Dataproc** (Spark/Hadoop), **AWS Direct Connect** (duplo = resiliência; SLA crítico nunca é 89,99%!).

## Prova Discursiva / Prática

- **Não consta** prova discursiva nem prova prática nos arquivos extraídos (apenas os 5 cadernos de provas objetivas).

## Pegadinhas e Pontos de Atenção

- **Itens literais com pequenas trocas letais (assinatura CEBRASPE):**
  - `801.Q` no lugar de `802.1Q` (Cargo 19, Q101).
  - `service as a software` no lugar de `software as a service` (Cargo 20, Q85).
  - `multa de 5%` no lugar de `2%` na LGPD (Cargo 20, Q67).
  - `não é aplicável` / `encarregado = operador` / `anonimização = pseudonimização` (LGPD).
  - `UDP 31/32` no lugar de `UDP 161/162` (SNMP).
  - `AES de 64 bits` (na verdade bloco de 128 bits).
  - `coleção MongoDB = tupla` (na verdade tabela).
  - `tabela dimensão sempre maior que fato` (inverso!).
- **Efeito multiplicador do bloco comum:** estudar muito bem **ISO 27002:2022, ITIL 4, COBIT 2019, PMBOK 7, BPMN, Gestão de Riscos, Cloud/IaC e Legislação SI/GSI** pontua simultaneamente tanto em Gerais quanto em Específicos de quase todos os cargos.
- **Inversão de conceitos pareados:** IDS vs IPS, SAST vs DAST, ETL vs ELT, OLTP vs OLAP, solicitação vs incidente, autenticidade vs confidencialidade, *by design* vs *by default*.
- **Atenção às figuras omitidas no texto:** os itens de BPMN (`#1, #2, #3, #Decisão`), diagrama ER (Cargo 11, Q65–66) e arquitetura AWS (Cargo 20, Q99–100) dependem de figuras originais do PDF ao resolver como simulado.

## Checklist de Revisão

- [ ] Revisar gramática CEBRASPE (crase, `pois`/`então`, vírgulas, `sobre`/`sob`, concordância em reescrita)
- [ ] Treinar tabela-verdade, contrapositiva, negação de condicional/disjunção e validade de argumentos
- [ ] Dominar LAI, Lei 12.737/2012, Marco Civil (dados cadastrais vs sigilo) e LGPD (bases, art. 4º, art. 5º, art. 14, art. 52)
- [ ] Revisar GDPR, PNSI (Dec. 9.637/2018), Dec. 10.748/2021, Dec. 11.200/2022 e INs GSI nº 1, 2, 3, 5 e 6
- [ ] Revisar POSIN, ISO/IEC 27002:2022, ISO 27005, ISO 22301 e ciclo PDCA
- [ ] Revisar ITIL 4 (incidente vs solicitação), COBIT 2019 (DSS vs APO), PMBOK 7 e BPMN (gateways)
- [ ] Revisar SSDLC, SAST vs DAST, OWASP Top 10, NIST CSF, NIST SP 800-61, STRIDE e MITRE ATT&CK
- [ ] Revisar Cloud (IaaS/PaaS/SaaS, pública/privada, AZ, IaC) e serviços AWS/Azure/GCP
- [ ] Revisar criptografia (AES/Blowfish/RSA, X.509, assinatura digital) e SNMPv1/v2/v3 + RMON/MIB-II
- [ ] Revisar redes (802.11g, 802.1Q, 802.3, OSI, TCP/IP, UDP, IPsec, IDS/IPS, SIEM)
- [ ] Revisar Dev: JS, Clean Code, Scrum 2020, Kanban, APF, Hexagonal, MongoDB, SQL (DDL/DML/DCL/UNION/VIEW)
- [ ] Revisar Dados: ETL vs ELT, OLTP vs OLAP, estrela/floco de neve, 1FN/2FN/3FN, JOINs ANSI e semiestruturados
