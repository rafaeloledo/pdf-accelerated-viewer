# Material de Estudo — Petrobras (2021 • Cebraspe)

> **Cargo/Áreas:** Analista / Ênfases: **Enf. 4 (Engenharia de Software)**, **Enf. 5 (Infraestrutura)** e **Enf. 7 (Ciência de Dados)**  
> **Banca:** Cebraspe (Certo/Errado — 50 itens Básicos + 70 itens Específicos por ênfase)  
> **Ano:** 2021  
> **Base de análise:** Caderno de Conhecimentos Básicos (PT 1–30, EN 31–50) + cadernos de Específicos Enf. 4 (51–120), Enf. 5 (51–120) e Enf. 7 (51–120).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões/edital | Prioridade |
|---|---|---|
| **Básicos: Português (1–30)** | Interpretação, tipologia (dissertativo-argumentativo, informativo), coesão (`este`, `pelo qual`), concordância, colocação pronominal (próclise/ênclise), particípio (`escrito`), crase, adjetivas restritivas vs. explicativas, pontuação. | Média |
| **Básicos: Inglês (31–50)** | Interpretação de 3 textos (Almería/Westerns, abandono de smartphones, Marte), sinônimos (`has`/`must`, `yet`/`however`, `absconds with`, `prickly`), referenciação pronominal (`They`). | Média |
| **Enf. 4 — Eng. de Software (51–120)** | Scrum/RUP/SAFe, MER, BPMN, DevOps (CI/CD), Requisitos/UX (personas, storytelling, MVP, critérios de aceitação), SOAP/REST/WSDL/SOA, GoF, POO/interfaces, profiling/GC, ASP.NET Core/CSS/JS, SQA/SCM/caixa-preta/Halstead/code smells, pilha/Selection Sort/recursão, SQL/2FN/NoSQL grafos, nuvem/IaC/IoT, DW/OLAP/BI, RPC/HTTPS, NIST SP 800-61/IAST, ISO 27002/31000, ITIL v4. | Alta |
| **Enf. 5 — Infraestrutura (51–120)** | SNMP/MIB, barramento, RSVP/DiffServ, DNS (TCP/UDP 53), Apache (`SSLEngine`, `mod_cache`, `DirectoryIndex`), Windows 10 (RDP, TCP/IP, `ipconfig /flushdns`), testes/RNF, escopo/EAP/PERT-CPM, SIEM, perímetro, DDoS, vírus polimórfico vs. stealth, MFA, NAS/SAN, virtualização/hypervisor bare-metal/VLAN, HPC/cluster, DevOps/contêineres/microsserviços, nuvem (IaaS/SaaS/custos), ITIL v3, COBIT 4.1, pentest/NIST 800-61, ISO 31000/27002, IoT, SQL/ACID/FK/triggers/locks, Java Servlet, RLM (tabela-verdade, argumentos). | Alta |
| **Enf. 7 — Ciência de Dados (51–120)** | Variáveis dummy, matriz de confusão, ROC, overfitting/underfitting (bias × variância), regressão linear simples vs. logística, árvore de decisão/entropia/Random Forest, SVM margem rígida, bagging vs. boosting, scikit-learn, otimização bayesiana, PCA (autovalores), GMM, K-Means, RNAs (perceptron, ativação, backpropagation, RNN, early stopping, CNN, Keras `fit`), visão/NLP (Mask R-CNN, stop-words, CBOW, TF-IDF), séries temporais (FACP, ruído branco), boxplot/Z-score, imputação (KNN/MICE/MAR), encoding binário, Pandas (`read_csv`), MER/SQL/FK/entidade fraca, NoSQL chave-valor, HDFS, cálculo (derivada/integral/parcial), álgebra linear, NumPy, estatística/TLC/Chebyshev, Big-O, nuvem/SaaS/CI-CD. | Alta |

## Resumo Direcionado

### Conhecimentos Básicos (PT e EN)
- **Português:**
  - *Particípio (Q14):* verbo *escrever* é abundante? **Não** — apenas **`escrito`** é forma correta (*escrevido* é errado).
  - *Crase (Q30):* *"relacionadas à escrita"* ocorre por **regência nominal** (*relacionado a* + artigo *a*), não locução adverbial de modo.
  - *Colocação pronominal (Q28):* sujeito explícito não atrativo (*"Os sacerdotes indianos"*, *"Professores carismáticos"*) permite tanto próclise quanto ênclise facultativa (*se recusavam / recusavam-se*).
  - *Sintaxe (Q13, Q18, Q20, Q23):* *"que se produz"* (partícula atrativa `que` exige próclise, nunca *"que produz-se"*!). *"ferramentas de pedra primitivas"* (plural qualifica ferramentas; singular qualificaria pedra).
- **Inglês:** `has to` ≈ `must` (obrigação); `Yet` (início de frase) ≈ `However`; `absconds with` = foge levando (≠ `keeps`); `prickly` = espinhosa/tensa (≠ `peaceful`).

### Engenharia de Software & Arquitetura (Enf. 4)
- **Ágil, RUP e SAFe (Q51–52, Q100–103):**
  - *Sprint* origina-se do **Scrum** (não do RUP — no RUP há fases/iterações). No Scrum, todo o trabalho (inclusive Daily e Retrospective) ocorre **dentro das Sprints**.
  - Métodos ágeis **valorizam** qualificação individual e reduzem documentação pesada/formal excessiva. **SAFe** escala Scrum/XP para grandes organizações.
- **Web Services & SOA (Q65–68):**
  - WSDL (*Web Services Description Language*) descreve interfaces SOAP em XML.
  - **Inversão clássica (Q66):** **REST** usa verbos **HTTP** (`GET`, `POST`, `PUT`, `DELETE`, não HTML!) e JSON/XML; **SOAP** normalmente usa `POST` com envelope **XML**.
- **Padrões de Projeto & POO (Q69–75, Q83–87):**
  - GoF: criacionais, estruturais, comportamentais. **Design pattern não é código pronto nem framework** — é solução conceitual reutilizável.
  - **Interfaces (Q72):** em POO/Java, classes **implementam** interfaces (e estendem/herdam classes).
  - **Code smells — Bloaters (Q83):** código excessivamente grande/inchado (métodos/classes longos); *código irrelevante/removível* é **Dispensables** (Dead Code).
  - **Pilha (Q84–85):** `push` **insere** no topo; `pop` **remove** do topo (LIFO).
  - **Selection Sort (Q86):** ordenação *in-place*, espaço auxiliar **`O(1)`**.
  - **Halstead (Q82):** métrica baseada em contagem de operadores e operandos.
  - **MVC/ASP.NET Core (Q76) & CSS (Q77):** em CSS, `red` é palavra-chave; **`#f00`** é notação **hexadecimal** (não funcional — funcional é `rgb()`).
  - **Garbage Collector (Q75):** gerencia objetos no heap gerenciado da VM/runtime (não no heap nativo do SO).
- **Requisitos & UX (Q58–64):** Histórias de usuário **não** visam especificação detalhada e retenção longa (são convites à conversa); *storytelling* não deve impor sequenciamento rígido que engesse a navegação.

### Infraestrutura, Redes, Sistemas e Governança (Enf. 5)
- **Redes & Protocolos (Q51–54, Q111 Enf.4):**
  - **DNS:** porta **53/UDP** para consultas padrão; **53/TCP** para transferências de zona e respostas truncadas **> 512 bytes**.
  - **RSVP** reserva recursos no modelo **IntServ** (não **DiffServ**, que marca pacotes via DSCP).
  - **HTTPS** (Q111 Enf.4): HTTP + **TLS** (ou SSL legado).
  - Topologia em **barramento** *exige* controle de colisão (CSMA/CD no Ethernet clássico).
  - **SNMP:** monitora objetos/variáveis definidos na **MIB** (*Management Information Base*, no agente gerenciado).
- **Servidores & SO (Q55–60):**
  - **Apache:** `SSLEngine on|off` (não caminho da chave — isso é `SSLCertificateKeyFile`); `DirectoryIndex index.html` define arquivo padrão de diretório.
  - **Windows 10:** `ipconfig /flushdns` limpa o cache DNS; Área de Trabalho Remota (servidor RDP) não é exclusiva do Pro (também existe em Enterprise/Education).
- **Gerência de Projetos — Rede PERT/CPM (Q63–66):**
  - Caminhos do projeto na tabela Enf. 5: `A(1)→D(10)→G(3) = 14`; `B(2)→E(1)→H(9) = 12`; **`C(6)→E(1)→H(9) = 16`**; `C(6)→F(2)→I(1) = 9`.
  - **Caminho crítico:** **`CEH`**, duração estimada = **16 meses**. (`F` e `G` são paralelas, não sequenciais).
- **Armazenamento, Virtualização & Nuvem (Q72–93, Q94–99 Enf.4, Q117 Enf.7):**
  - **NAS:** servidor de arquivos em rede (SMB/NFS); **SAN:** rede dedicada a armazenamento em bloco (Fibre Channel/iSCSI) — não combina processamento/compute em um único sistema (isso é HCI).
  - **Hypervisor Tipo 1 (bare-metal):** executa direto sobre o hardware, gerenciando VMs guest sem SO host subjacente.
  - **VLAN** segmenta LAN física em redes lógicas distintas.
  - **Nuvem:** reduz CapEx/TCO (não *aumenta* TCO!), IaC *reduz* custos e *acelera* implantação; em editor de texto colaborativo na nuvem (Q117 Enf.7) trata-se de **SaaS** (não PaaS).
  - **Microsserviços:** **fracamente** acoplados (não fortemente!).
- **Segurança, Resposta a Incidentes & Governança (Q67–71, Q94–106, Q112–120 Enf.4):**
  - **Vírus stealth** (não polimórfico!) oculta modificações interceptando chamadas de leitura. *Polimórfico* muda sua assinatura/código a cada infecção.
  - **Pentest caixa-branca:** testadores **recebem** informações prévias (código, arquitetura, rede).
  - **SIEM:** é amplamente **eficaz** para coleta/verificação de conformidade (logs correlacionados).
  - **NIST SP 800-61:** política da própria organização deve definir autoridade/limites para monitoramento/confisco; pode incluir especialistas externos sob NDA/controle quando necessário.
  - **ISO 27002:** **recomenda** criptografar backups sensíveis conforme risco (não evitar!); política de SI deve ser revisada e acompanhar mudanças.
  - **ISO 31000:** planos de tratamento incluem justificativas e medidas de desempenho; monitoramento e análise crítica integram a implementação.
  - **ITIL v3 (Enf. 5):** 4 funções de Operação (Central de Serviço, Ger. Técnico, Ger. de Aplicações, Ger. de Operações de TI); **SACM** controla CIs/ativos (implantar componentes em produção é **Ger. de Liberação e Implantação**).
  - **COBIT 4.1 (Enf. 5):** continuidade é **DS4** (Gerenciar a Continuidade dos Serviços), não Gerenciar Desempenho (**DS3**); segurança é **DS5** (dentro de DS!).
  - **Java Servlet (Q113–115):** `request.getParameter()` lê parâmetros de requisição HTTP (formulário/query string); `getAttribute()` lê atributos internos setados no servidor (não substituíveis!). CSS dentro de `<STYLE>` sem seletor (`body { ... }`) é inválido.

### Ciência de Dados, ML, Estatística e Matemática (Enf. 7)
- **Métricas & Viés-Variância (Q51–57):**
  - **Variáveis dummy:** evitam ponderação ordinal arbitrária ao codificar categorias qualitativas.
  - **Matriz de confusão:** diagonal principal = acertos (quanto **maiores**, melhor!).
  - **Curva ROC:** eixo Y = **sensibilidade / TPR** (verdadeiros positivos); eixo X = **1 − especificidade / FPR** (falsos positivos).
  - **Treino × Validação:** Treino ajusta o modelo; Validação avalia/seleciona hiperparâmetros (Q55 inverteu!).
  - **Underfitting:** alto **viés** (*bias*), erro alto tanto no treino quanto na validação. **Overfitting:** alta **variância** (não baixa!), grande distância entre erro de treino e validação.
- **Modelos & Ensembles (Q58–69):**
  - **Regressão linear simples:** `β = Σ(xᵢ−x̄)(yᵢ−ȳ) / Σ(xᵢ−x̄)² = 85/70 = 17/14`; `α = ȳ − βx̄`. Regressão **logística** é para alvo **categórico/binário**, não quantitativo contínuo!
  - **SVM margem rígida:** **maximiza** (não minimiza!) a margem de separação entre classes.
  - **Bagging** (ex.: Random Forest com bootstrap): modelos em **paralelo**, foca em reduzir **variância**. **Boosting:** modelos em **sequência**, foca em reduzir **viés**.
  - **scikit-learn `fit(X, Y)`:** `X` = matriz de atributos/amostras; `Y` = vetor de rótulos/alvo (Q64 inverteu!).
  - **PCA (Q67):** traço da matriz `Σ = 4 + 4 + 2 = 10` (variância total). Com menor autovalor `1,84`, as 2 primeiras componentes explicam `(10 − 1,84)/10 = 81,6%`.
  - **GMM (Mistura de Gaussianas):** atribuição probabilística (*soft clustering*), não apenas menor distância euclidiana rígida à média (isso é K-Means).
- **RNAs, NLP & Séries Temporais (Q70–85):**
  - **Backpropagation:** *forward* (previsão) + *backward* (cálculo de gradientes e atualização de pesos).
  - **Early stopping:** **previne overfitting** interrompendo o treino quando a perda de validação piora.
  - **CBOW (Word2Vec):** prevê a **palavra-alvo** a partir do **contexto** (*Skip-gram* faz o inverso!).
  - **TF-IDF (Q83):** se uma palavra ocorre em *todos* os `N = 10` livros, `IDF = log(N/df) = log(10/10) = 0 ⇒ TF-IDF = 0` (não `1/1000`).
  - **FACP (Q84):** corte após lag 1 indica modelo **AR(1)** — cuja função de autocorrelação (FAC) decai exponencialmente (não zera abruptamente em `lag 4`).
- **Imputação, Pandas, SQL & NoSQL (Q86–99):**
  - **MICE** é amplamente aplicável para dados **MAR** (*Missing at Random*).
  - **Pandas `read_csv`:** `usecols=[1,2]` seleciona 2ª e 3ª colunas (índice começa em 0!).
  - **NoSQL:** **Chave-valor** usa chave simples → valor opaco; chave multidimensional `(linha, coluna, timestamp)` é típica de bancos **orientados a famílias de colunas** (BigTable/Cassandra/HBase).
  - **HDFS:** escrito em Java, arquitetura mestre/escravo (NameNode / DataNodes).
- **Cálculo, Álgebra Linear, NumPy & Estatística (Q100–116):**
  - **Q100–102:** `f(t) = α(300 − 12t² + t³) ⇒ f'(t) = 3αt(t − 8)`. Em `t = 10`, `f'(10) = 60α > 0` (aumentando); mínimo em `t = 8 > 6`; `∫₀¹⁰ f(t)dt = α(3000 − 4000 + 2500) = 1500α < 1500` (pois `0 < α < 1`).
  - **Q103:** `P(x, y) = x³/y² ⇒ ∂P/∂y = −2x³/y³` (não `x³/2y`).
  - **Q107 (Normas):** `u1 − u2 = (−1, 2, 2)`. `‖·‖₂ = √9 = 3`, `‖·‖₁ = 5`. Logo `2×3 = 6 > 5`.
  - **Q108–109 (NumPy):** `A[3:7,0] = [0,−5,6,7]`, `reshape(2,2) ⇒ det = 0·7 − (−5)·6 = 30 > 20`. `a1=[1,3,5,7,9]`, `a2=[3,4,5,6,7]`, `b[-4]=3`, `b[1]=4`, soma `= 7 ≤ 10`.
  - **Q114 (Chebyshev):** `[0,6; 19,4] = μ ± 2s` (`10 ± 9,4`). Pela desigualdade de Chebyshev, ao menos `1 − 1/2² = 75%` das observações estão nesse intervalo.
  - **Big-O (Q116):** `O(n^{-1/2})` significa `|resto| ≤ C·n^{-1/2}`, não `n^{1/2}`.
- **Banco de Dados (Enf. 4 e Enf. 5):**
  - `TRUNCATE` remove todas as linhas (mantém estrutura); `DELETE alunos` sem `FROM`/com sintaxe errada não *apaga a tabela* (quem apaga tabela é `DROP TABLE`). `INSERT INTO tabela VALUES (...)` (`INTO` vem antes de `VALUES`, Q93).
  - **2FN:** estar na 1FN e não ter dependência funcional parcial da chave primária.
  - **FK** garante **integridade referencial** (não unicidade — unicidade é PK/UNIQUE).
  - **OLAP `roll-up`:** agrega de maior detalhamento para **menor detalhamento** (*drill-down* faz o oposto).
  - **RLM (Q116–120 Enf. 5):** *"Como A e B, C"* equivale logicamente a conjunção/causa (ou condicional conforme análise textual): 3 proposições simples ⇒ `2³ = 8 < 10` linhas na tabela-verdade.

## Prova Discursiva / Prática

Não consta prova discursiva ou prática nos arquivos extraídos deste concurso (acervo contém apenas provas objetivas C/E: Básicos + Ênfases 4, 5 e 7).

## Pegadinhas e Pontos de Atenção

- **Inversões diretas de definição (assinatura Cebraspe nesta prova):**
  - `push` ↔ `pop` (Q85 Enf. 4); `SOAP` ↔ `REST` (Q66 Enf. 4); `HTML` no lugar de `HTTP` (Q66 Enf. 4);
  - `X` ↔ `Y` no `scikit-learn` (Q64 Enf. 7); `Treino` ↔ `Validação` (Q55 Enf. 7); `CBOW` ↔ `Skip-gram` (Q82 Enf. 7);
  - `minimizar` ↔ `maximizar` margem em SVM (Q62 Enf. 7); `bagging` ↔ `boosting` (Q63 Enf. 7);
  - `polimórfico` ↔ `stealth` (Q70 Enf. 5); `DiffServ/DSCP` ↔ `IntServ/RSVP` (Q53 Enf. 5); `DS3` ↔ `DS4` no COBIT 4.1 (Q98 Enf. 5);
  - `Chave-valor` ↔ `Colunar` (Q98 Enf. 7); `PaaS` ↔ `SaaS` (Q117 Enf. 7).
- **Erros sutis de sintaxe SQL/HTML/Java:** `INSERT VALUES (...) INTO alunos` (ordem invertida); `delete alunos` para dropar tabela; `andcodPesquisadorResponsavel` / falta de qualificação de tabela em autojunção (Q97 Enf. 7); `getParameter()` ≠ `getAttribute()`.
- **Gráficos/Tabelas exigem cálculo completo:** sempre somar todas as trajetórias do diagrama PERT/CPM (Q64–66 Enf. 5), calcular `traço − menor autovalor` em PCA (Q67 Enf. 7) e lembrar que `0 < α < 1` altera a desigualdade na integral (Q101 Enf. 7).
- **Normas clássicas com versões antigas:** Enf. 5 cobrou **ITIL v3** e **COBIT 4.1**, enquanto Enf. 4 cobrou **ITIL v4** — atenção à versão citada no comando!

## Checklist de Revisão

- [ ] Revisar colocação pronominal com partícula atrativa, crase por regência, particípio de *escrever* e pontuação de adjetivas.
- [ ] Dominar diferenças entre Scrum, RUP e SAFe; SOAP (`POST`/XML/WSDL) vs. REST (verbos HTTP/JSON); GoF e bloaters vs. dispensables.
- [ ] Memorizar `push`/`pop`, Selection Sort `O(1)`, 2FN, `TRUNCATE` vs. `DELETE` vs. `DROP`, `INNER`/autojunção SQL e operações OLAP (`roll-up`/`drill-down`).
- [ ] Revisar DNS (53/UDP vs. TCP >512B), SNMP/MIB, RSVP (IntServ) vs. DiffServ, Apache (`SSLEngine`, `DirectoryIndex`) e `ipconfig /flushdns`.
- [ ] Treinar montagem de rede PERT/CPM e identificação do caminho crítico e folgas.
- [ ] Distinguir NAS vs. SAN, hypervisor Tipo 1 vs. Tipo 2, VLAN, microsserviços (fraco acoplamento) e modelos IaaS/PaaS/SaaS.
- [ ] Revisar vírus polimórfico vs. stealth, pentest caixa-branca, SIEM, NIST SP 800-61, ISO 27002 (backup criptografado), ISO 31000, ITIL v3/v4 e COBIT 4.1 (DS3/DS4/DS5).
- [ ] Revisar ROC (TPR × FPR), bias-variância (under/overfitting), SVM margem máxima, Bagging vs. Boosting e PCA (variância explicada pelo traço).
- [ ] Revisar `sklearn` `fit(X, y)`, CBOW vs. Skip-gram, TF-IDF (termo presente em todos os documentos = 0), FACP em AR(1), MICE/MAR e Pandas `usecols`.
- [ ] Praticar derivadas/integrais, normas L1/L2, determinante/slicing NumPy, desigualdade de Chebyshev e notação Big-O.
