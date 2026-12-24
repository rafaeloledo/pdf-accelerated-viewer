# Material de Estudo — ANPD (2026 • Cebraspe)

> **Órgão:** Agência Nacional de Proteção de Dados (ANPD)  
> **Cargo / Formações:** Especialista em Regulação de Proteção de Dados (R$ 17.726,42 • 40h • Brasília/DF): **Cargo 1** (Dados e Regulação — 10 vagas), **Cargo 2** (Direito — 25 vagas), **Cargo 3** (Qualquer Formação — 10 vagas) e **Cargo 4** (Tecnologia da Informação — 5 vagas)  
> **Banca:** Cebraspe (Certo/Errado: +1,00 / -1,00 / 0,00 em branco; 120 itens — P1: 50 Básicos + P2: 70 Específicos; Discursiva P3: 40,00 pts; Curso de Formação em Brasília/DF)  
> **Ano:** 2026 (Edital nº 1, de 18/12/2026; prova prevista: 18/04/2027)  
> **Base de análise:** **Edital / Conteúdo Programático** (`01_edital_abertura_2026.pdf`). *Não há provas aplicadas neste repositório — todo o material é estritamente derivado do programa oficial.*

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos previstos no Edital (Item 17) | Prioridade |
| --- | --- | --- |
| Conhecimentos Básicos (Todos os cargos — 50 itens) | Língua Portuguesa e Redação Oficial; Ética Pública (Dec. 1.171/1994, Lei 8.112, Lei 12.813/2013, Lei 9.784 arts. 18–21); Noções de Regulação e Agências (Lei 13.848/2019, LINDB, Lei 13.874/2019, Regulação Responsiva, IA na regulação); Direito Administrativo (LAI, Lei 9.986/2000, LIA); LGPD, **ECA Digital (Lei 15.211/2025 e Dec. 12.880/2026)**, Marco Civil e **Decretos 12.975 e 12.976/2026**, Regimento Interno ANPD (Res. CD/ANPD 36/2026) | Alta |
| Cargo 1 — Dados e Regulação (70 itens) | Estatística, Programação Python 3 e Preparação de Dados; ML/IA (redes neurais, *transformers*, LLMs, RAG, agentes seguros); Ciência de Dados (CRISP-DM, SQL, Data Mesh, BI, governança, geoprocessamento); Economia e Regulação (microeconomia, falhas, captura, agente-principal, *sandbox*, Dec. 10.411/2020) | Alta |
| Cargo 2 — Direito (70 itens) | Dir. Constitucional; Dir. Administrativo + Res. CD/ANPD 1/2021 e 4/2023; Proteção de Dados/LGPD (Res. 2/2022, 15/2024, 18/2024, 19/2024, Enunciado 1/2023); ECA Digital (Lei 15.211/2025, aferição de idade, *dark patterns*); Direito Digital (MCI, Decs. 12.975 e 12.976/2026, IA) | Alta |
| Cargo 3 — Qualquer Formação (70 itens) | Gestão de Riscos, Governança e Conformidade; Metodologia de Pesquisa (jurídica, empírica, cenários, visualização); Políticas Públicas Digitais (Lei 14.129/2021, UE GDPR/DSA/AI Act, UK Online Safety Act, Austrália); Gestão Pública (SWOT, PESTEL, BSC, OKRs, BPMN, Lean, Process Mining, RPA, Lei 14.133, IA no setor público); Dir. Const. e Admin. (**Lei 15.352/2026**) | Alta |
| Cargo 4 — Tecnologia da Informação (70 itens) | Segurança da Informação/Privacidade (ISO 27001/27002:2022, CIS, NIST CSF, SSO/SAML/OAuth2/OIDC, FIDO2/WebAuthn, biometria, SDL/CLASP/OWASP, Docker/K8s security, OSINT, cadeia de custódia); Segurança de Redes e Defesa (Firewall, IDS/IPS, EDR/XDR, SOAR, SIEM, IPsec/DNSSEC/DMARC/DKIM/SPF, 802.1X/WPA3, MITRE, PNCiber/PNSI/E-Ciber/PPSI); Criptografia (RSA/AES/ECC, Signal, hashes, ataques, Blockchain); Malware & Eng. Reversa (Assembly, sandbox); BD (SQLite, NoSQL, OLAP); IA/ML/LLMs; Web/APIs (REST, GraphQL, C/Java/JS/Python, SonarQube); SO e Forense (NTFS/exFAT/EXT4/XFS, cloud recovery, Android/iOS); Redes/Tor/Cloud; ITIL 4 + MCI + **Res. CD/ANPD 15/2024** | Alta |

## Resumo Direcionado

### Conhecimentos Básicos (Comum a Todos os Cargos)
- **Língua Portuguesa:** Compreensão/interpretação, coesão, tempos/modos verbais, morfossintaxe (coordenação, subordinação, pontuação, concordância, regência, crase, colocação pronominal), reescrita e **Manual de Redação da Presidência da República**.
- **Ética Pública e Conflito de Interesses:**
  - **Dec. 1.171/1994** e deveres da **Lei 8.112/1990** (limites da obediência hierárquica, autonomia técnica).
  - **Lei 12.813/2013 (arts. 3º–5º, 8º, 10):** conflito de interesses, prevenção, consulta e quarentena/encaminhamento.
  - **Lei 9.784/1999 (arts. 18–21):** hipóteses de **impedimento** (objetivo — ex.: interesse direto, atuou como perito/testemunha) vs. **suspeição** (subjetivo — amizade íntima/inimizade notória).
- **Regulação e Agências:** Falhas de mercado (externalidades, bens públicos/comuns, assimetria de informação: **seleção adversa** e **perigo moral**, barreiras à entrada) e falhas de governo. **Lei 13.848/2019** (governança, Agenda Regulatória, controle social, AIR/ARR), **Lei 9.986/2000** (investidura, mandatos não coincidentes, vedações, quarentena), **LINDB (arts. 20–30)** e **Lei 13.874/2019** (Liberdade Econômica). Uso de dados/IA na atuação fiscalizatória e riscos no setor público.
- **Direito Administrativo:** Atos (extinção: cassação, anulação, revogação, convalidação, decadência), poderes, organização (direta/indireta), delegação/avocação, **Lei 8.429/1992 (LIA)**, **LAI (Lei 12.527/2011 + Dec. 7.724/2012 e 7.845/2012)**.
- **Eixo Central — Dados, ECA Digital e Plataformas (novo marco de 2025/2026!):**
  - **LGPD (Lei 13.709/2018):** conceitos, escopo e não aplicação, dados pessoais/sensíveis/anonimizados/pseudonimizados, princípios, bases legais, direitos dos titulares, agentes, encarregado (**Res. CD/ANPD 18/2024**), segurança/incidentes, transferência internacional, sanções, poder público.
  - **ECA Digital (Lei 15.211/2025 + Dec. 12.880/2026):** proteção integral e melhor interesse; serviços direcionados ou de *acesso provável*; perfilamento, caixas de recompensa (*loot boxes*), lojas de apps; configurações padrão mais protetivas; gestão de riscos e uso compulsivo; **mecanismos de aferição de idade**; supervisão parental; jogos, publicidade e redes sociais; canais de notificação/remoção e governança/sanções.
  - **Marco Civil (Lei 12.965/2014) + Dec. 12.975/2026 e 12.976/2026:** competências da ANPD, proteção de mulheres no ambiente digital, responsabilidade dos provedores por conteúdo de terceiros (e interpretação do STF), transparência e riscos sistêmicos.
  - **ANPD institucional:** **Lei 15.352/2026** (citada no preâmbulo e Cargo 3) e **Regimento Interno (Res. CD/ANPD 36/2026)**.

### Núcleo Técnico — Cargo 1 (Dados e Regulação)
- **Estatística e Python 3:** EDA, distribuições, estimação, IC, testes de hipóteses, ANOVA, correlação/regressão vs. causalidade em dados administrativos. Python 3 modular (estruturas, exceções, testes, reprodutibilidade). Pré-processamento: ausentes, *outliers*, desbalanceamento, codificação, normalização/padronização, seleção de atributos e **prevenção de *data leakage***.
- **ML, Redes Neurais, LLMs e Agentes:** Supervisionado/não supervisionado/semi-supervisionado/reforço; regularização, *ensembles*, viés-variância, *over/underfitting*. **Validação cruzada e temporal**. Métricas: precisão, sensibilidade, especificidade, calibração, custo FP vs. FN, **desempenho por grupos e discriminação**, explicabilidade. Redes neurais (MLP, CNN, RNN, **Transformers**), *transfer learning*, *embeddings*, LLMs, RAG, *prompts*, avaliação de alucinações. **Agentes de IA seguros:** autorização, rastreabilidade, supervisão, defesa contra ***prompt injection*** (instruções maliciosas em conteúdo externo) e vazamento de dados.
- **Ciência de Dados, BI & Engenharia:** **CRISP-DM**, dados abertos, SQL, modelagem relacional/dimensional/multidimensional, **DW / Data Mart / Data Lake / Data Mesh**, qualidade, dashboards, geoprocessamento e governança.
- **Economia & Regulação:** Concorrência, oligopólio, monopólio; **teoria econômica da regulação**, **teoria da captura**, **agente-principal**; regulação por incentivos, fiscalização responsiva, **sandbox regulatório**, AIR/ARR (**Dec. 10.411/2020**).

### Núcleo Jurídico — Cargo 2 (Direito)
- **Resoluções ANPD cobradas explicitamente:**
  - **Res. CD/ANPD 1/2021** (Fiscalização e PAS); **Res. 2/2022** (Agentes de Pequeno Porte); **Res. 4/2023** (Dosimetria e Sanções); **Enunciado 1/2023** (crianças e adolescentes); **Res. 15/2024** (Comunicação de Incidentes); **Res. 18/2024** (Encarregado); **Res. 19/2024** (Transferência Internacional/Cláusulas-Padrão).
- **ECA Digital e Direito Digital:** estimativa vs. inferência vs. verificação de idade vs. credenciais etárias; limitações da autodeclaração; minimização na aferição de idade; arquiteturas persuasivas/*dark patterns*; aliciamento, exploração sexual, *cyberbullying*, IA aplicada a crianças/adolescentes; responsabilidade no MCI e jurisprudência do STF; riscos sistêmicos em plataformas.

### Núcleo Gestão & Políticas — Cargo 3 (Qualquer Formação)
- **Riscos e Governança:** inerente vs. residual; individuais, coletivos e sistêmicos; apetite/tolerância ao risco; controles preventivos, detectivos e corretivos; remediação.
- **Pesquisa & Políticas Digitais:** métodos quantitativos, qualitativos e mistos; direito comparado; avaliação de políticas públicas; prospecção de cenários (*strategic foresight*). **Lei 14.129/2021 (Governo Digital)**; benchmarks internacionais: **UE (GDPR, DSA, AI Act)**, **Reino Unido (Online Safety Act)** e **Austrália**.
- **Gestão Pública:** SWOT, PESTEL, **BSC público**, **OKRs**, KPIs na cadeia de valor (insumo → processo → produto → resultado → impacto), **BPM/BPMN, Lean, Process Mining, RPA**, Lei 14.133/2021, design de serviços/linguagem simples e uso supervisionado de IA generativa no setor público.

### Núcleo TI & Segurança — Cargo 4 (Tecnologia da Informação)
- **Segurança, IAM & Contêineres:** **ISO/IEC 27001:2022 e 27002:2022** (atenção à edição 2022 de ambas!), **CIS Controls**, **NIST CSF**. IAM: **SSO, SAML, OAuth 2.0, OIDC, MFA, FIDO2/WebAuthn**, biometria. Desenv. seguro: **SDL, CLASP, OWASP Top 10**. Contêineres: **Docker, Kubernetes e *runtime security***. Inteligência/forense: **OSINT, esteganografia**, coleta de evidências e **cadeia de custódia**.
- **Defesa de Redes & Políticas Federais:** Firewall, IDS/IPS, EDR/XDR, SOAR, SIEM, NAT, proxy, VPN. Protocolos: **IPsec, DNSSEC, DMARC, DKIM, SPF**; Wi-Fi (**EAP, WEP/WPA/WPA2/WPA3, 802.1X**); sniffers/*traffic shaping*. Ataques: DoS/DDoS, botnets, phishing, *zero-day*, ping da morte, UDP/MAC flood, IP/ARP spoofing, buffer overflow, SQLi, XSS, DNS poisoning. **MITRE ATT&CK**, APTs. Políticas: **PNCiber, PNSI, E-Ciber e PPSI (SGD/MGI)**.
- **Criptografia & Malware:** Simétricos/assimétricos (**RSA, AES, ECC, IDEA, Twofish, Blowfish, 3DES, RC4**), modos de operação, **Diffie-Hellman, Protocolo Signal**, certificação digital, hashes (**MD5, SHA-1, SHA-2, SHA-3**, colisões), ataques (força bruta, canal lateral, texto conhecido/escolhido, MITM), Blockchain. Malware (vírus, keylogger, trojan, spyware, backdoor, worm, rootkit, adware, *fileless*, ransomware, polimórfico), análise estática/dinâmica, *sandboxing*, ofuscação, *packers*, descompilação, debuggers e **Assembly**.
- **BD, IA, Web, SO, Redes & Governança:** SQLite, SQL, transações/logs, NoSQL, multidimensional; ML/DL/PLN/LLMs/IA generativa; **HTML/XML/JSON, REST, GraphQL**, **C, Java, JS, Python**, OO/procedural, compiladores/ligadores/interpretadores, **SonarQube**; SOs (**Kernel, E/S, middleware; NTFS, FAT32, exFAT, EXT3, EXT4, XFS**), recuperação de arquivos (incluindo AWS/Azure/GCP), **Android e iOS**; OSI/TCP-IP, SCTP/OSPF/BGP/TLS/SSH/SFTP, **redes Tor**, cloud; **ITIL 4**, **MCI (guarda/coleta de logs)** e **Res. CD/ANPD 15/2024**.

## Prova Discursiva / Prática

*Edital-only — estrutura oficial definida no item 9:*
- **Valor total:** **40,00 pontos** (aprovação mínima: `NFPD >= 20,00 pts`).
- **Composição:**
  1. **Redação** (comum a todos os cargos, **até 20 linhas**, **20,00 pts**): tema de **Conhecimentos Básicos**.
  2. **Questão discursiva — situação-problema** (**até 20 linhas**, **20,00 pts**): tema de **Conhecimentos Específicos** do cargo/formação.
- **Fórmula de correção Cebraspe (para cada texto):**
  $$\text{NR (ou NQD)} = NC - \frac{4 \times NE}{TL}$$
  - $NC$ = nota de domínio de conteúdo + apresentação/estrutura (máx. `20,00`); $NE$ = número de erros gramaticais; $TL$ = total de linhas efetivamente escritas.
  - Divergência entre 2 examinadores > 25% da nota máxima (5,00 pts) aciona 3ª correção.
- **Eliminação na objetiva (nota de corte para corrigir discursiva):** `NP1 < 10,00`, `NP2 < 21,00` ou `NFPO < 36,00`. Há **regra de proporcionalidade de gênero** (Dec. 11.785/2023) ampliando aprovações femininas se < 50% por cargo/modalidade (sem excluir homens aprovados).

## Pegadinhas e Pontos de Atenção

- **Legislação ultrarrecente (2025/2026):** Este edital traz normas novas como **ECA Digital (Lei 15.211/2025 + Dec. 12.880/2026)**, **Decretos 12.975 e 12.976/2026**, **Lei 15.352/2026** e **Res. CD/ANPD 36/2026** — não confie em resumos antigos pré-2025!
- **Resoluções específicas da ANPD:** Decorar escopo e prazos de cada uma (**1/2021, 2/2022, 4/2023, 15/2024, 18/2024, 19/2024, 36/2026** e Enunciado 1/2023).
- **Fator de erro na discursiva é pesado (`4 × NE / TL`):** Como os textos têm **até 20 linhas**, cada erro gramatical desconta `0,20` ponto em um texto de 20 linhas (e `0,40` em 10 linhas!). Escreva perto do limite de 20 linhas com revisão rigorosa.
- **Cebraspe +1 / -1:** Em 120 itens (50 Básicos + 70 Específicos), chutar sem convicção derruba nota abaixo dos mínimos (`NP1 ≥ 10`, `NP2 ≥ 21`, `NFPO ≥ 36`).
- **Atenção à versão das normas ISO no Cargo 4:** O edital cobra **ISO/IEC 27001:2022** e **27002:2022** (não mais a 27001:2013).
- **Tema transversal em todos os cargos:** Inteligência Artificial + proteção de dados + crianças/adolescentes + riscos sistêmicos aparecem tanto em Básicos quanto nos Específicos — fortes candidatos à discursiva!

## Checklist de Revisão

- [ ] Dominar LGPD completa + Res. CD/ANPD 1/2021, 2/2022, 4/2023, 15/2024, 18/2024, 19/2024, 36/2026 e Enunciado 1/2023
- [ ] Estudar na íntegra o **ECA Digital (Lei 15.211/2025)** e o **Decreto 12.880/2026** (aferição de idade, risco, *loot boxes*, uso compulsivo)
- [ ] Revisar Marco Civil (guarda de logs, responsabilidade de provedores, STF) + **Decretos 12.975 e 12.976/2026**
- [ ] Revisar Ética (Dec. 1.171/1994), Lei 12.813/2013 (conflito de interesses) e Lei 9.784/1999 arts. 18–21 (impedimento vs. suspeição)
- [ ] Revisar Lei 13.848/2019, Lei 9.986/2000, **Lei 15.352/2026**, LINDB (arts. 20–30) e Lei 13.874/2019
- [ ] *Cargo 1:* Python 3, prevenção de *data leakage*, validação temporal, justiça/discriminação em ML, RAG, agentes seguros (*prompt injection*), Data Mesh, captura/agente-principal, *sandbox*
- [ ] *Cargo 4:* ISO 27001/27002:2022, NIST CSF, CIS Controls, OAuth2/OIDC/SAML/FIDO2/WebAuthn, Kubernetes security, EDR/XDR/SOAR/SIEM
- [ ] *Cargo 4:* Protocolos IPsec/DNSSEC/DMARC/DKIM/SPF, 802.1X/WPA3, Signal, hashes/colisões, ataques criptográficos, PNCiber/PNSI/E-Ciber/PPSI
- [ ] *Cargo 4:* Malware/eng. reversa (Assembly, *sandbox*), GraphQL/REST/SonarQube, SQLite/NoSQL, EXT4/NTFS/XFS e forense em nuvem, Android/iOS, Tor
- [ ] *Cargo 3:* Lei 14.129/2021, GDPR/DSA/AI Act/Online Safety Act, BSC/OKRs/BPMN/Lean/Process Mining/RPA
- [ ] Treinar redação e questão técnica **de exatamente 18–20 linhas** aplicando a penalidade `4 × NE / TL`
