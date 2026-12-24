# Material de Estudo — Câmara dos Deputados (2023 • FGV)

> **Cargo/Áreas:** Analista Legislativo — Informática Legislativa (Edital 1 Manhã / Edital 4 Tarde)  
> **Banca:** FGV  
> **Ano:** 2023  
> **Base de análise:** `02_prova_informatica_legislativa_manha_tipo1.pdf` (60 objetivas gerais + 1 discursiva), `03_prova_informatica_legislativa_tarde_tipo1.pdf` (70 objetivas específicas) e `06_espelho_discursiva.pdf`

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
|---|---|---|
| Língua Portuguesa (Manhã Q1–12) | Dêixis/enunciação em cartas e notícias, tempos verbais, verbos defectivos/conjugação, voz ativa/passiva e agente/paciente, falácia/ilogicidade argumentativa, valores de `mais` e preposição `a`, concordância nominal | Média |
| Língua Inglesa (Manhã Q13–22) | Textos sobre IA generativa (*The Economist*, direitos autorais), interpretação T/F, expressões idiomáticas (`crux of the debate`, `Boy cries Wolf`, `economic scrapheap`, `doom-mongers`, `upheaval`, `as yet`) | Baixa |
| Direito Constitucional e RICD (Manhã Q23–28) | Sucessão de bens de estrangeiro no Brasil (CF art. 5º, XXXI), RPPS (lei complementar/normas nacionais), aposentadoria e contraditório no TCU (Súmula Vinculante 3), intervenção federal (dívida consolidada/provocada), Líderes e posse virtual (licença-maternidade) no RICD | Média |
| Direito Administrativo (Manhã Q29–43) | Lei nº 14.133/2021 (PMI para startups, vigência 15 anos para sistemas estruturantes, diálogo competitivo), LGPD (exclusão para fins jornalísticos/acadêmicos), Lei nº 8.112/1990 (pedido de reconsideração), excludentes de responsabilidade estatal, OSCIP/termo de parceria, motivação (Lei nº 9.784/99), improbidade (Lei nº 14.230/21), subsídio, poder de polícia, LAI (restrição genérica), recurso/revisão (reformatio in pejus), decreto autônomo, regime jurídico único, caducidade | Alta |
| RLM e AFO (Manhã Q44–60) | Lógica proposicional, contagem/combinatória, juros compostos/valor presente, tabela de sinais, probabilidade (Bayes), movimento relativo, subtração binária, porcentagem; AFO: princípios orçamentários, emendas à LOA, ciclo orçamentário, receita corrente/capital, restos a pagar (LRF art. 42), suprimento de fundos (CPGF) | Média |
| Programação e Web (Tarde Q1–5, 9–12, 29–30, 43) | Java (sobrecarga, lambda, semáforos/concorrência), JavaScript (`length`, *bitwise*, função de 1ª classe), HTML (`<iframe>`), Angular/React, Node.js (`http.IncomingMessage`, `req.url`), AJAX (`async=true`), Kotlin (`map`/`filter`), Swift (closure capture list `[nome]`) | Muito Alta |
| Bancos de Dados e Dados (Tarde Q6–8, 13–14, 46–47, 49–50) | SQL avançado (autojunção, `EXISTS`/`NOT EXISTS`, Fibonacci e *gaps* com `log(N,2)`), NoSQL (índices secundários × hash × B-tree, consistência forte), ETL, SQL Server (*collation*), Oracle (*Index-Organized Table*) | Muito Alta |
| Arquitetura, Padrões e Testes (Tarde Q15–22, 25, 34–35) | Hibernate (`Session` × `SessionFactory`), GoF (`Memento`), GRASP (*Information Expert*), HTTP/2 (multiplexação), padrão **Saga** (orquestrada × coreografada), GraphQL, JUnit 5 (`assertEquals`), Cucumber/Gherkin (`Given`), Apache Kafka (tópicos/partições/imutabilidade), WCAG 2.1, UX (Heatmaps) | Alta |
| IA e Machine Learning (Tarde Q36–42) | K-Means/PCA/SVM/Random Forest/Regressão Logística, viés de dataset (calvície × capacete), Transformer (mecanismo de atenção), recall (`VP/(VP+FN)`), sigmoide (`1/(1+e^-x)`), NLTK (`word_tokenize`), CNN Keras/TensorFlow (`input_shape`, `Conv2D`, `softmax`) | Alta |
| Infraestrutura, DevOps e Redes (Tarde Q26–28, 31–33, 44–45, 48, 51–64) | PMBOK (3 pontos), COBIT 2019 (APO), ISO 31000:2018, ELK (Logstash/Kibana/KQL), Docker (`exec -it`), Kubernetes (`kubectl run`, node × pod), PowerShell (`Get-ComputerInfo`), Bash (`>` × `>>`), Python (`os.getcwd`/`os.listdir`), Storage (DAS/NAS/SAN), Backup (Torre de Hanói), Git (`bisect`), Nginx (`upstream`), Ansible (`state: started`), Puppet/Jenkins, IPv4 (`/29`), wireless/NFC, SDN/OpenFlow, cabeamento TIA-568A/B, AD (`RSoP`/`gpresult`) | Muito Alta |
| Segurança da Informação (Tarde Q23–24, 65–70) | OAuth 2.0 (*grant types*), criptografia assimétrica/simétrica e TLS, Firewall/IDS/IPS/SIEM, ISO/IEC 27005 × 15408 (*Common Criteria*), MITRE ATT&CK / CyBOK / NIST CSF, SQL Injection (*Prepared Statements*), MFA (saber/ter/ser) | Muito Alta |
| Discursiva / Prática (Manhã) | Algoritmo de MDC (descrição passo a passo) + codificação `MDCmulti` em Java ou JavaScript usando `MDCdue` | Muito Alta |

## Resumo Direcionado

### Programação, Web e Concorrência

- **Java:**
  - *Sobrecarga (`m1`):* assinaturas distintas (`int, int` × `double, double`) → `int: 23` e `double: 3.5956`.
  - *Lambda:* `(n) -> { System.out.println(n); }` para `ArrayList.forEach(...)`.
- **JavaScript:**
  - Tamanho de string = propriedade **`.length`** (não método).
  - *Bitwise* (Q4): `4 & 1 = 0`, `7 | 2 = 7`, `~ -5 = 4` (regra `~x = -(x+1)`), `9 >> 2 = 2`, `9 >>> 1 = 4`.
  - *Função de 1ª classe:* `let value1 = f;` armazena a definição textual da função; `f(100)` retorna `10000`; `value3(100)` retorna `10000`.
- **HTML / Node.js / AJAX / Frameworks:**
  - `<iframe>` embute página externa (`src`, `height`, `width`, `title`).
  - **Angular:** framework/plataforma baseada em **TypeScript**; **React:** biblioteca **JavaScript** (ambos *open source*).
  - **Node.js:** executa no **servidor** (não no browser); `req` é `http.IncomingMessage`; `req.url` contém path e *query string*.
  - **AJAX:** `xhttp.open("GET", "teste.txt", true)` → 3º parâmetro `true` define execução **assíncrona**.
- **Kotlin / Swift / Python:**
  - Kotlin: `listOf(1,2,3,5,8).map { it * 2 }.filter { it > 4 }` → `[2,4,6,10,16]` → **`[6, 10, 16]`**.
  - Swift: `{ [nome] in print("Olá \(nome)") }` captura `nome` **por valor** na criação da closure → `"Olá João"`.
  - Python (`os`): `os.getcwd()` + `os.listdir()`. Atenção: `os.chdir(...)` retorna **`None`**, quebrando o script II.

### Banco de Dados e SQL Avançado

- **SQL — detecção de *gaps* com `NOT EXISTS` (Q50):**
  ```sql
  SELECT log(t1.N, 2) + 1, log(t2.N, 2) - 1
  FROM TT t1, TT t2
  WHERE log(t1.N, 2) + 1 < log(t2.N, 2)
    AND NOT EXISTS (
      SELECT * FROM TT tt WHERE t1.N < tt.N AND t2.N > tt.N
    )
  ORDER BY 1;
  ```
- **SQL — reconstrução da sequência `fibo` (Q6–Q8):**
  - Inserção iterativa usando autojunção (`f1.P = f2.P - 1`) + `NOT EXISTS` restaura múltiplos termos em rodadas sucessivas (3 execuções no estado danificado de Q6).
  - Atualização de chaves `P` com subconsulta correlacionada (`sum(1)` com `f1.N <= fibo.N`, sem `GROUP BY` que retorne múltiplas linhas).
- **NoSQL — Índices e Consistência:**
  - Suporta **índices secundários** (ex.: MongoDB).
  - Índices **hash** **não** resolvem consultas por intervalo (*range*) em O(1).
  - **Consistência forte:** todo `read` retorna o valor mais recentemente gravado no cluster **ou um erro**.
- **SQL Server (`Collation`) e Oracle (`IOT`):**
  - *Collation* **pode** variar por banco (não é fixa na instância) e afeta comparações de strings **e** `ORDER BY`.
  - *Index-Organized Table* (Oracle) exige `PRIMARY KEY` e permite acesso ordenado às linhas em *full scan*.

### Arquitetura, Padrões, Testes e Mensageria

| Tecnologia / Padrão | Conceito-chave cobrado |
|---|---|
| Hibernate | `Session` = conexão/unidade de trabalho leve (instanciada por interação); `SessionFactory` = pesada/única. |
| GoF — `Memento` | Comportamental; captura e externaliza estado interno sem violar encapsulamento para restauração posterior. |
| GRASP — *Information Expert* | Atribuir responsabilidade à classe que detém a informação necessária para cumpri-la. |
| HTTP/2 | **Multiplexa** múltiplas solicitações numa única conexão TCP; mantém `http://`/`https://`, portas 80/443 e comprime cabeçalhos. |
| Padrão Saga | Transações distribuídas entre microsserviços (não é ACID global; compensação ≠ *rollback*). **Orquestrada:** coordenador centralizado define a ordem. |
| GraphQL | Consultas hierárquicas têm o mesmo formato do retorno JSON; suporta **mutations** e tipos abstratos. |
| JUnit 5 (`Jupiter`) | `assertEquals()` compara dois objetos e considera iguais se ambos forem `null`. |
| Cucumber / Gherkin | **`Given`** define contexto inicial e pré-condições do cenário. |
| Apache Kafka | Tópicos divididos em **partições**; eventos nos tópicos são **imutáveis**; ordem garantida por partição (não globalmente). |
| WCAG 2.1 & UX | WCAG 2.1 amplia o 2.0 para dispositivos móveis e deficiências cognitivas; **Heatmaps** dão insights visuais de engajamento na interface. |

### Inteligência Artificial e Machine Learning

- **Algoritmos clássicos:**
  - `K-Means`: não supervisionado (*clustering*).
  - `PCA`: redução de dimensionalidade.
  - `SVM`: classificação e regressão.
  - `Regressão Logística`: classificação binária.
  - `Random Forest`: *ensemble* de árvores (**não** é *deep learning*).
- **Viés de dados (capacete × calvície):** dataset sem exemplos balanceados de pessoas calvas **sem capacete** faz o modelo associar calvície a capacete.
- **Transformer:** sequências variáveis, treinamento paralelo e **mecanismo de atenção**.
- **Fórmulas cobradas:**
  - $\text{Recall (revocação)} = \frac{VP}{VP + FN} = \frac{80}{80 + 20} = 0{,}80$
  - $\text{Sigmoide:} \quad f(x) = \frac{1}{1 + e^{-x}}$
- **NLTK:** `word_tokenize(texto)` realiza **tokenização** (divide o texto em unidades/palavras).
- **CNN Keras/TensorFlow:** `Conv2D(32, (3,3), activation='relu', input_shape=(64,64,3))` recebe imagem 64×64×3; saída `Dense(10, activation='softmax')` classifica **10 classes** (não 2!).

### Infraestrutura, DevOps, Observabilidade e Redes

- **Docker e Kubernetes:**
  - Acessar terminal de contêiner ativo: `docker exec -it 123abc456def /bin/sh`.
  - Criar pod com reinício automático: `kubectl run web-app --image=minhaapp/web:1.0 --restart=Always`.
  - **Node** = máquina física/VM que hospeda **pods** (menor unidade implantável).
- **ELK e KQL:** Logstash (coleta/filtra/encaminha) e Kibana (visualiza/dashboard) **integram** com outras ferramentas. Sintaxe KQL de negação: **`NOT http.request.method: GET`**.
- **Automação & CI/CD:**
  - **Jenkins:** automação CI/CD.
  - **Ansible:** *agentless*, YAML; serviço ativo e no boot → `state: started`, `enabled: yes`.
  - **Puppet:** modelo declarativo para estado desejado.
- **Git / Nginx / Storage / Backup:**
  - **`git bisect`:** busca binária para encontrar commit que introduziu bug.
  - **Nginx:** diretiva **`upstream`** define pool de servidores para balanceamento HTTP.
  - **Storage:** **NAS** tem SO próprio (nível arquivo); **SAN** é bloco; **DAS** conecta direto ao host.
  - **Backup Torre de Hanói (3 conjuntos):** conjunto 1 em dias ímpares (1, 3, 5, 7...), conjunto 2 nos dias 2 e 6, conjunto 3 nos dias 4 e 8, repetindo no 9º dia.
- **PowerShell e Bash:**
  - `Get-ComputerInfo -Property WindowsProductId`
  - `>` sobrescreve, `>>` anexa — **equivalentes** apenas quando o arquivo ainda **não existe**.
- **Sub-rede `192.168.10.24/29`:**
  - Máscara: `255.255.255.248` (8 endereços no bloco).
  - Rede: `.24` | Broadcast: `.31` | **6 hosts válidos:** `.25` a `.30`.
- **Wireless, SDN, Cabeamento e AD:**
  - `NFC` **não** é exclusivo de transações financeiras (`BLE`, `Wi-Fi 6/802.11ax`, `ZigBee`, `LoRa`).
  - **SDN:** separa **plano de controle** (centralizado) do **plano de dados** (`OpenFlow`).
  - **Cabeamento:** `TIA/EIA-568A` numa ponta e `568B` na outra = cabo **crossover**.
  - **Active Directory:** `RSoP` e `gpresult` diagnosticam aplicação de **GPOs**.

### Segurança Cibernética

- **OAuth 2.0 (*grant types*):** `authorization code`, `implicit`, **`client credentials`**, `resource owner password credentials`.
- **Criptografia:** sigilo assimétrico = cifra com **chave pública** do destinatário, decifra com **chave privada**. **TLS** combina assimétrica + simétrica (simétrica é muito mais rápida para dados volumosos).
- **Defesa e Monitoramento:** Firewall filtra por regras; **SIEM** correlaciona logs; **IDS** detecta; **IPS** bloqueia **automaticamente** sem intervenção humana.
- **Normas e Frameworks:**
  - **ISO/IEC 27005:** gestão de riscos (diretrizes — não certifica produtos).
  - **ISO/IEC 15408 (*Common Criteria*):** avalia e certifica **software e hardware**.
  - **MITRE ATT&CK:** base de TTPs de atacantes | **NIST CSF:** 5 funções (*Identificar, Proteger, Detectar, Responder, Recuperar*) | **CyBOK:** práticas/conhecimento de segurança.
- **SQL Injection (OWASP):** melhor prevenção = **consultas parametrizadas / *Prepared Statements***.
- **MFA:** *saber* (senha) + *ter* (token de hardware) + *ser* (reconhecimento facial/biometria).

### Governança, Direito, AFO e RICD

- **Governança:** PMBOK = estimativa de **três pontos** (média ponderada otimista, mais provável, pessimista). COBIT 2019 = otimizar valor dos ativos de I&T é domínio **APO** (*Alinhar, Planejar e Organizar*). ISO 31000:2018 = gestão de riscos é **parte integrante** de todas as atividades organizacionais.
- **CF/88 & RICD:** sucessão de bens no Brasil de estrangeiro (art. 5º, XXXI) → lei brasileira salvo se a lei pessoal for **mais favorável**; RPPS exige **lei complementar** nacional; TCU analisa registro de aposentadoria sem contraditório prévio (exceção inicial à SV 3); intervenção por dívida **consolidada** = **provocada**. RICD: líderes podem ser de partidos ou blocos (vedado integrar a Mesa); posse **virtual** por licença-maternidade (declaração de parto < 120 dias).
- **Administrativo & LGPD:** Lei nº 14.133/21 → **PMI** pode restringir a *startups*; sistemas estruturantes de TI = até **15 anos**; debates prévios com pré-selecionados = **diálogo competitivo**. **LGPD (art. 4º):** exceção para fins jornalísticos/artísticos e acadêmicos (acadêmico observa arts. 7º e 11). **Lei nº 8.112/90:** reconsideração retroage se provida (prazo 30 dias, sem efeito suspensivo automático). **OSCIP:** cooperativa **não** pode se qualificar. **Lei nº 9.784/99:** motivação obrigatória mesmo em ato vinculado; **recurso** admite agravamento (com ciência prévia), **revisão** não tem prazo de 5 anos e nunca agrava. **Caducidade:** extinção por lei superveniente incompatível.
- **AFO:** *Exclusividade* (só receita/despesa) × *Unidade/Totalidade* (orçamento único) × *Orçamento Bruto*. Emenda à LOA **exclui** anulação de pessoal/encargos, serviço da dívida e transferências constitucionais. **LRF art. 42:** últimos **2 quadrimestres** do mandato. **Suprimento de fundos:** via **CPGF**, despesas excepcionais (não recorrentes), visível no Portal da Transparência.

## Prova Discursiva / Prática

- **Tema (Edital 1 — Informática Legislativa, 35 pontos, até 30 linhas):** **Máximo Divisor Comum (MDC)**
  - **Item 1:** descrever em português, sucinta e precisamente, o passo a passo de um algoritmo **eficiente** para o MDC de 2 inteiros positivos ≠ 0 (ex.: **Algoritmo de Euclides**: enquanto `b ≠ 0`, fazer `resto = a % b`, `a = b`, `b = resto`; retornar `a`). *Proibido comentários, justificativas ou trechos fora do escopo.*
  - **Item 2:** codificar `MDCmulti` (Java `static int MDCmulti(int[] v)` ou JavaScript `function MDCmulti(v)`) recebendo array com ≥ 2 inteiros positivos, podendo invocar `MDCdue(a, b)` sem implementá-la. Nenhuma outra biblioteca/função é permitida.
  ```java
  static int MDCmulti(int[] numeros) {
      int resultado = numeros[0];
      for (int i = 1; i < numeros.length; i++) {
          resultado = MDCdue(resultado, numeros[i]);
      }
      return resultado;
  }
  ```
- **Critérios exatos do espelho (`06_espelho_discursiva.pdf`, máx. 35,00 pts):**
  - Item 1 — Concisão e precisão do algoritmo (`0–5`), Eficiência (`0–5`), Apresentação/clareza/gramática/estrutura (`0–5`).
  - Item 2 — Concisão e precisão do código (`0–5`), Eficiência do código (`0–5`), Apresentação/estrutura/sintaxe (`0–5`), Qualidade/exatidão dos resultados (`0–5`).

## Pegadinhas e Pontos de Atenção

- **Discursiva FGV de código:** comentários no código são penalizados como **erro de sintaxe**! Siga a assinatura exata e não importe bibliotecas externas.
- **LGPD (arts. 4º e 7º/11):** jornalístico/artístico é excluído totalmente; **acadêmico** exige observância das bases legais dos arts. 7º e 11.
- **Lei nº 9.784/99 (recurso × revisão):** no **recurso** cabe agravamento (*reformatio in pejus*) com prévia cientificação; na **revisão**, é **vedado** agravar a sanção.
- **JavaScript / Kotlin / Swift:** `str.length` sem parênteses; `~x = -(x+1)`; Swift `[nome]` captura cópia na criação da closure; `os.chdir()` em Python retorna `None`.
- **SQL Server `Collation` & Oracle `IOT`:** *collation* pode ser definida por banco e afeta `ORDER BY`; `IOT` exige `PRIMARY KEY`.
- **IDS × IPS e ISO 27005 × 15408:** IDS detecta, IPS bloqueia automaticamente; 15408 avalia **hardware e software** (certificação), 27005 é diretriz de gestão de riscos.
- **CNN Keras:** cuidado com o número de neurônios na última camada (`Dense(10)` → 10 classes, não 2).
- **AFO (emenda e LRF):** art. 42 fala nos **últimos dois quadrimestres** (maio–dezembro), não "último ano".

## Checklist de Revisão

- [ ] Praticar Algoritmo de Euclides em português conciso + `MDCmulti` sem comentários em Java/JS
- [ ] Revisar SQL avançado com autojunção, `EXISTS`/`NOT EXISTS` e busca de *gaps* (`log(N, 2)`)
- [ ] Revisar semântica de consistência forte e índices em NoSQL (secundários × hash × B-tree)
- [ ] Diferenciar JavaScript (`length`, *bitwise* `~`, `>>`, `>>>`), Kotlin (`map`/`filter`) e Swift (capture list)
- [ ] Revisar Node.js (`http.IncomingMessage`), AJAX assíncrono (`true`) e tag `<iframe>`
- [ ] Revisar Hibernate (`Session` × `SessionFactory`), GoF (`Memento`), GRASP (*Information Expert*), Saga e HTTP/2
- [ ] Revisar Kafka (tópicos, partições, imutabilidade), GraphQL, JUnit 5 (`assertEquals`) e Gherkin (`Given`)
- [ ] Revisar fórmulas de Recall, Sigmoide, viés de dataset e leitura de arquitetura CNN em Keras
- [ ] Memorizar `docker exec -it`, `kubectl run --restart=Always`, `git bisect`, `nginx upstream` e `ansible service`
- [ ] Revisar KQL (`NOT campo: valor`), ELK, Torre de Hanói, DAS/NAS/SAN e máscara `/29`
- [ ] Revisar SDN/OpenFlow, TIA-568A/B (crossover), AD (`RSoP`/`gpresult`) e tecnologias wireless (BLE/Wi-Fi 6/ZigBee/LoRa/NFC)
- [ ] Revisar OAuth 2.0 (*grant types*), TLS, IDS/IPS/SIEM, ISO 27005 × 15408, MITRE ATT&CK, NIST CSF e SQLi (*Prepared Statements*)
- [ ] Revisar Lei nº 14.133/21 (PMI, 15 anos TI, diálogo competitivo), Lei nº 9.784/99 (recurso × revisão) e LGPD (art. 4º)
- [ ] Revisar AFO (princípios, emendas LOA, LRF art. 42, suprimento de fundos) e RICD (líderes, posse virtual)
