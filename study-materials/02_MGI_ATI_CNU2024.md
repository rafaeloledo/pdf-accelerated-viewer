# Material de Estudo — MGI / ATI — CNU (2024 • Cesgranrio)

> **Cargo / Bloco:** Bloco 2 — Tecnologia, Dados e Informação (Analista em Tecnologia da Informação e correlatos — Edital nº 02/2024)
> **Banca:** Fundação Cesgranrio
> **Ano:** 2024 (CNU — 1ª Edição)
> **Base de análise:** `01_prova_objetiva_discursiva_bloco2_manha.pdf` (20 objetivas gerais + 1 discursiva), `02_prova_objetiva_bloco2_tarde.pdf` (50 objetivas específicas — Eixos 1 a 5) e `05_padrao_resposta_discursiva_bloco2.pdf` (padrão de resposta definitivo).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
| --- | --- | --- |
| Manhã — Conhecimentos Gerais (Q1–Q20) | CF/88 (isonomia, separação de poderes, Câmara dos Deputados, validade de concurso); presidencialismo de coalizão; LDO/PPA/LOA e orçamento público; RCL/LRF; povos indígenas; ciclo de políticas públicas; energia eólica (Nordeste); etarismo (Estatuto da Pessoa Idosa); Decreto-Lei nº 200/1967; SUS (descentralização); IA e justiça; LAI (Lei nº 12.527/2011); funções do governo; Lei nº 14.129/2021; PNDH-3 (Decreto nº 7.037/2009); execução orçamentária | Média (20 questões) |
| Tarde — Eixo 1: Gestão Governamental (Q1–Q10) | Mapa de calor / tolerância a riscos; transparência fiscal (LRF LC 101/2000); PNT vs. PES; Balanced Scorecard (BSC); programação de mídia (*flight*, *pulso*, alcance); compras públicas sustentáveis; ágil/iterativo; fatores ambientais da empresa (internos/externos); processos primários, de suporte e de gerenciamento | Alta (10 questões) |
| Tarde — Eixo 2: Políticas Públicas e Legislação Digital (Q11–Q20) | Avaliação no ciclo de políticas; burocratas de nível de rua; Decreto nº 10.332/2020 (SGD e Comitê de Governança Digital); Marco Civil da Internet (Lei nº 12.965/2014); Decreto nº 11.260/2022 (Dados Abertos); Lei nº 14.129/2021; Lei nº 13.460/2017 (manifestações); Lei nº 13.243/2016 (ICTs) | Alta (10 questões) |
| Tarde — Eixo 3: Redes, SO, Segurança e Governança de TI (Q21–Q30) | IPv6 (128 bits); autenticação/controle de acesso (biometria, RBAC, DAC); irretratabilidade; *threads*; UDP vs. TCP; HDLC (estação secundária); escalonamento não preemptivo; alocação encadeada sem FAT; handshake de 3 vias TCP (`SYN`/`SYN-ACK`/`ACK`); COBIT (cascata de objetivos / BSC de TI) | Alta (10 questões) |
| Tarde — Eixo 4: Desenvolvimento de Software e BD (Q31–Q40) | Git (`fork`, `branch`, `tag`, `push`, `pull`); testes unitários (*mock*); SQL (`ALTER TABLE ... ADD COLUMN`); SAD vs. ERP/SPT/SIG/SIE; Kotlin e Swift; NoSQL (esquemas flexíveis); Java (inversão de dígitos com `Stack` vs. `Queue`); Python (contagem em lista de listas); diagrama E-R (conjuntos A–E); árvore binária de busca balanceada | Alta (10 questões) |
| Tarde — Eixo 5: Ciência de Dados e Estatística (Q41–Q50) | Normalização *Z-score* vs. *Min-max* (outliers); função de ativação ReLU; histograma; OLAP (*drill-down* + *slice*); inclusão-exclusão (conjuntos); HDFS (blocos 64 MB, replicação 3x); supervisionado vs. não supervisionado; intervalo de confiança para $\mu$; viés de renda (desvio padrão); teste $\chi^2$ de independência | Alta (10 questões) |
| Manhã — Questão Dissertativa (100 pts) | Visualização (gráfico de linhas, eixo Y em zero), modelagem relacional (coluna derivada vs. desempenho) e `TRIGGER` SQL | Altíssima (100 pontos) |

## Resumo Direcionado

### Conhecimentos Gerais (Manhã Q1–Q20)

- **CF/88 e Organização do Estado:** intervenção judicial excepcional em políticas públicas para garantir direitos essenciais não viola separação de poderes (Q2); **Câmara dos Deputados** = sistema proporcional, mín. 8 e máx. 70 deputados por estado/DF (Q12); **validade de concurso** = até 2 anos, prorrogável uma vez por igual período (Q17).
- **Orçamento e LRF:** LOA **estima receitas** e **fixa despesas** (Q19); LDO prevê metas/prioridades e normas para avaliação de resultados (Q4); despesa de pessoal em relação à RCL reduzindo gera maior folga fiscal (Q5); limitações orçamentárias afetam **tempestividade e previsibilidade** dos recursos (Q20).
- **Administração e Legislação:**
  - **Decreto-Lei nº 200/1967 (art. 6º):** princípios fundamentais = planejamento, coordenação, descentralização, delegação de competência e controle (plano geral, programas plurianuais e orçamento-programa → **planejamento**).
  - **LAI (Lei nº 12.527/2011):** assegura proteção da informação, garantindo disponibilidade, autenticidade e integridade (além da publicidade como regra).
  - **Lei nº 14.129/2021 (Governo Digital):** prestação de contas direta + linguagem **clara e compreensível a qualquer cidadão**.
  - **PNDH-3 (Decreto nº 7.037/2009):** fortalecimento dos DH como instrumento transversal vincula-se ao eixo **Interação democrática entre Estado e sociedade civil**.
  - **Estatuto da Pessoa Idosa:** discriminação por idade = **etarismo** (crime no estatuto).
  - **SUS:** descentralização confere autonomia a cada esfera de governo, respeitando princípios gerais e participação social.
  - **Funções clássicas do governo (Musgrave):** alocativa (bens públicos, monopólios naturais), distributiva e estabilizadora — **não** inclui aumentar assimetria de informação.
  - **Políticas públicas:** ciclo *formulação* = identificação, refinamento e formalização de opções políticas (Q7). Matriz energética: maioria dos parques eólicos está no **Nordeste** (Q8).

### Eixo 1 — Gestão Governamental e Governança Pública (Q1–Q10)

- **Gestão de Riscos (Q1):** no mapa de calor (Probabilidade × Impacto), devem ser tratados os riscos **situados acima do nível de tolerância** definido pela entidade.
- **LRF — LC nº 101/2000 (Q2):** descumprir divulgação eletrônica de dados contábeis/orçamentários/fiscais impede o ente de **receber transferências voluntárias** (e contratar operações de crédito, atenção às exceções legais).
- **PNT × PES (Q3):**
  - **PNT (Planejamento Normativo Tradicional):** sujeito separado do objeto, diagnóstico supostamente objetivo, futuro determinístico, plano por setores/técnico.
  - **PES (Planejamento Estratégico Situacional):** sujeito é parte do objeto, explicação situacional por ator, aposta sob incerteza, organização por problemas políticos.
- **Balanced Scorecard — BSC (Q4):** 4 perspectivas (Financeira, Clientes, Processos Internos, Aprendizagem e Crescimento). Satisfação/retenção/produtividade de funcionários e melhorias propostas pertencem à perspectiva de **Aprendizagem e Crescimento**.
- **Comunicação/Mídia Pública (Q5, Q8):**
  - ***Flight*** = gastos concentrados em um período com pausas (zero em outros meses, ex.: jan–mar e nov–dez = R$ 0).
  - **Alcance (*reach*)** = % do público-alvo exposto pelo menos uma vez (ex.: 80%).
- **PMBOK (Q9) e BPM (Q10):** fatores ambientais **internos** incluem distribuição geográfica de instalações, sistemas compartilhados e nuvem (leis/mercado/câmbio são externos). **Processos primários** entregam valor diretamente ao cliente ponta a ponta.

### Eixo 2 — Políticas Públicas e Legislação Digital (Q11–Q20)

- **Burocratas de nível de rua (Q12):** atuam na linha de frente com o cidadão; desafio envolve julgamento moral, discricionariedade e assimetria de poder.
- **Decreto nº 10.332/2020 (EGD 2020–2022):** SGD acompanha/aprova planos de transformação digital e prevê instituição de **Comitê de Governança Digital** nos órgãos.
- **Marco Civil da Internet — Lei nº 12.965/2014 (Q14, Q16):** princípios incluem **proteção da privacidade** e preservação de estabilidade/segurança/funcionalidade compatíveis com **padrões internacionais**.
- **Decreto nº 11.260/2022 (Q15):** Estratégia Nacional de Governo Digital observa a **Política de Dados Abertos**.
- **Lei nº 14.129/2021 (Q18):** plataforma única de acesso sem prejuízo, quando indispensável, da **prestação presencial**.
- **Lei nº 13.460/2017 (Q19):** reclamações, denúncias, sugestões e elogios de usuários = **manifestações**.
- **Lei nº 13.243/2016 (Q20):** fortalece capacidades das **ICTs** (Instituições Científicas, Tecnológicas e de Inovação).

### Eixo 3 — Redes, SO, Segurança e Governança de TI (Q21–Q30)

- **IPv6 (Q21):** endereço de **128 bits** (não precisa de NAT obrigatório, não tem *broadcast* — usa *multicast* e *anycast*, suporta autoconfiguração SLAAC sem DHCP obrigatório).
- **TCP × UDP & Handshake (Q25, Q29):**
  - **UDP:** não orientado a conexão, sem vínculo lógico prévio, sem garantia de entrega/ordem (camada de transporte).
  - **TCP 3-way handshake:** 1º segmento `SYN` → 2º `SYN + ACK` → 3º `ACK`.
- **HDLC (Q26):** estação **secundária** opera sob controle da primária, respondendo a comandos sem controlar o link.
- **Segurança (Q22, Q23):** **irretratabilidade (não repúdio)** = impede negar a autoria da informação. Controle de acesso: **RBAC** aplica menor privilégio por função; **DAC** permite ao dono delegar acesso; **biometria** usa características físicas únicas.
- **Sistemas Operacionais (Q24, Q27, Q28):**
  - ***Threads***: criação/destruição eficiente e compartilhamento do mesmo espaço de endereçamento e dados do processo.
  - **Escalonamento não preemptivo:** processo só deixa a CPU quando entra em espera ou **termina** (não por fatia de tempo nem chegada de mais prioritário).
  - **Alocação encadeada sem FAT:** gera **ineficiência no acesso aleatório/aos blocos** (precisa percorrer ponteiros em disco).
- **COBIT (Q30):** cascata de objetivos traduz necessidades das *stakeholders* → objetivos corporativos → objetivos de TI no BSC de TI (*Interna* engloba compromisso executivo / governança alinhada — atenção à tabela oficial do COBIT 5).

### Eixo 4 — Desenvolvimento de Software e Bancos de Dados (Q31–Q40)

- **Git (Q31):** `fork` = cópia independente do repositório remoto para desenvolvimento paralelo (não confundir com `branch`, que isola dentro do mesmo repositório, ou `tag`, que marca um ponto).
- **Testes unitários (Q32):** isolar dependência de API externa usando **mock**.
- **SQL DDL (Q33):** `ALTER TABLE PESSOA ADD COLUMN CPF VARCHAR(11);`.
- **Sistemas de Informação (Q34):** simulação de cenários ("e se?") com gráficos/relatórios = **SAD** (*Sistema de Apoio à Decisão*).
- **Mobile nativo moderno (Q35):** Android = **Kotlin**; iOS = **Swift** (substituindo Java e Objective-C).
- **NoSQL orientado a documentos (Q36):** principal vantagem para campos variáveis por tipo de documento = **uso de esquemas flexíveis** (*schemaless*).
- **Java — Inversão de dígitos (Q37):**
  - Resto da divisão (`num % 10`) gera dígitos do menos significativo para o mais significativo (ex.: `1234` → `4, 3, 2, 1`).
  - Se empilhar em **`Stack`** (LIFO) e multiplicar por `i = 1, 10, 100...` ao desempilhar, reconstrói na ordem invertida: `1*1 + 2*10 + 3*100 + 4*1000 = 4321` (`1000` → `1`, `8` → `8`, `0` → `0` com `do..while`).
  - **Pegadinha:** usar `Queue` (FIFO) preserva a ordem original! (alternativa correta: `Stack` + `do..while` + `pilha.push(resto)`).
- **Python — Função `inclui(lista, subst)` (Q38):**
  ```python
  def inclui(lista, subst):
      for i in range(len(lista)):
          if lista[i][0] == subst:
              lista[i][1] += 1
              return
      lista.append([subst, 1])
  ```
  - **Erro nas demais:** faltar `return` (sempre faz `append`), usar `lista.index(subst)` (não encontra string dentro de sublistas `[subst, count]`), ou nome `incluiA`.
- **Modelagem E-R (Q39) e Árvore Binária de Busca (Q40):** verificar relações de subconjunto ($D \subset B \subset A$, $E \subset B$, $C \cap B = \{x_8\}$) para identificar generalização/especialização (sobreposta ou disjunta) e manter propriedade BST (esq < raiz < dir) + fator de balanceamento $|h_e - h_d| \le 1$.

### Eixo 5 — Ciência de Dados e Estatística (Q41–Q50)

- **Normalização com *outliers* (Q41):** **Z-score** ($z = \frac{x - \mu}{\sigma}$) é mais adequado que *Min-max* ($\frac{x - x_{min}}{x_{max} - x_{min}}$), pois *Min-max* comprime os dados normais por causa de extremos.
- **ReLU (Q42):** $f(x) = \max(0, x)$ — zera valores negativos e **mantém** os positivos.
- **Histograma (Q43):** gráfico adequado para frequência por **faixas salariais** (variável contínua agrupada em classes).
- **OLAP (Q44):** passar de Estado (MT) para Cidade (Sorriso): **Drill Down** em Região (Estado → Cidade) + **Slice** em Cidade = Sorriso.
- **Inclusão-Exclusão (Q45):** $|A \cup B| = 450 + 300 - 200 = 550$; nenhum = $600 - 550 = \mathbf{50}$.
- **HDFS (Q46):** tolerância a falhas via particionamento em blocos (na questão: **64 MB**, padrão Hadoop 1.x) e **replicação em 3 cópias** no modo cluster (1 no modo local) em nós distintos.
- **ML (Q47):** prever erro fiscal usando rótulos históricos = **supervisionado**; descobrir padrões de congestionamento em imagens sem rótulos = **não supervisionado**.
- **Intervalo de Confiança para $\mu$ (Q48):** $IC = \bar{x} \pm z_{\alpha/2} \cdot \frac{\sigma}{\sqrt{n}}$. A largura $L = b - a$ **diminui** ao aumentar $n$, reduzir $\sigma$ ou **reduzir o nível de confiança** (aumentar $\alpha$).
- **Viés de resposta (Q49):** alta renda declara menos e baixa renda declara mais → comprime extremos em direção ao centro → **reduz o desvio padrão**.
- **Teste $\chi^2$ de independência (Q50):**
  - Tabela observada: Capacitados = 80 emp / 20 desemp (100); Não capacitados = 100 emp / 100 desemp (200). Totais: 180 emp, 120 desemp ($N = 300$).
  - Esperados: $E_{11}=60, E_{12}=40, E_{21}=120, E_{22}=80$.
  - $\chi^2 = \frac{(80-60)^2}{60} + \frac{(20-40)^2}{40} + \frac{(100-120)^2}{120} + \frac{(100-80)^2}{80} = 6{,}67 + 10 + 3{,}33 + 5 = \mathbf{25{,}0}$.
  - Graus de liberdade: $gl = (2-1)(2-1) = 1 \Rightarrow \chi^2_{\text{crítico}}(\alpha=5\%) = \mathbf{3{,}8}$. Como $25{,}0 > 3{,}8$, rejeita-se $H_0$ → **política foi efetiva**.

## Prova Discursiva / Prática

- **Formato:** Texto dissertativo contínuo de **35 a 40 linhas** (**100,00 pontos**).
- **Tema:** Análise de gráfico do *Censo Escolar da Educação Básica 2022* (Inep/MEC) sobre evolução de matrículas na educação infantil por rede de ensino (2018–2022) e modelagem/operação em SGBD relacional.
- **Critérios do Padrão de Resposta Definitivo:**
  1. **Adequação da visualização:** o **gráfico de linhas** é adequado para comparar a evolução temporal de duas variáveis (pública e privada) e sua soma total, facilitando visualizar tendências.
  2. **Eixo vertical iniciando em zero:** fornece ponto de referência comum; iniciar em outro valor positivo **distorce visualmente** variações e diferenças, exagerando ou minimizando mudanças reais.
  3. **Não obrigatoriedade de armazenar o total no SGBD relacional:** dado derivado — pode ser calculado dinamicamente via expressão SQL (`MATRICULASPUBLICAS + MATRICULASPRIVADAS`), evitando redundância/inconsistência.
  4. **Justificativa para armazenar o total:** razões de **desempenho** em grandes volumes ou leituras muito frequentes com poucas atualizações (reduz carga computacional de recálculo).
  5. **Operação SQL automática:** **gatilho (`TRIGGER`)** disparado em `INSERT`/`UPDATE`, somando `MATRICULASPUBLICAS` e `MATRICULASPRIVADAS` e gravando o resultado em `MATRICULASTOTAIS`.

## Pegadinhas e Pontos de Atenção

| Tema | Questão | Armadilha / Distinção essencial |
| --- | --- | --- |
| Código Java | Eixo 4 Q37 | `Queue` preserva a ordem; apenas **`Stack`** + `do..while` + `push(resto)` inverte dígitos e trata `0` corretamente |
| Código Python | Eixo 4 Q38 | Exige `return` após `lista[i][1] += 1`; `lista.index(subst)` falha em lista de listas `[palavra, contagem]` |
| Intervalo de confiança | Eixo 5 Q48 | Reduzir significância ($\alpha$) **aumenta** a confiança ($1-\alpha$) e **alarga** $L$; para estreitar, reduz-se a **confiança** ou aumenta-se $n$ |
| Operações OLAP | Eixo 5 Q44 | *Drill Down* desce na hierarquia (Estado → Cidade); *Slice* fixa um valor (Sorriso); *Pivot* apenas gira eixos |
| HDFS | Eixo 5 Q46 | Usa o padrão clássico **64 MB** (Hadoop 1.x; 2.x/3.x usa 128 MB) com replicação de **3 cópias** no modo cluster |
| Escalonamento | Eixo 3 Q27 | Não preemptivo **não** usa fatia de tempo (*quantum*) nem cede CPU a processo mais prioritário — só espera ou término |
| PNT × PES | Eixo 1 Q3 | Enunciado inicia por *"Diferentemente do PES, no PNT..."* — atenção máxima à ordem das duas metodologias |
| Discursiva | Manhã | Cobrir os 5 tópicos: nomear **`TRIGGER` (gatilho)** e apresentar tanto a dispensa de coluna derivada quanto a justificativa de desempenho |

- **Reforço legal de leitura rápida (Eixo 2):**
  - `Lei nº 12.965/2014` (Marco Civil): proteção da privacidade + padrões **internacionais**.
  - `Lei nº 13.460/2017`: pronunciamentos dos usuários = **manifestações**.
  - `Lei nº 14.129/2021` (Governo Digital): linguagem clara/compreensível + plataforma única **sem prejuízo** do presencial quando indispensável.
  - `Decreto nº 10.332/2020`: **Comitê de Governança Digital**; `Decreto nº 11.260/2022`: **Política de Dados Abertos**.

## Checklist de Revisão

- [ ] Revisar LRF (LC nº 101/2000): RCL, limites de pessoal, sanção por falta de transparência fiscal.
- [ ] Dominar PNT × PES, BSC (4 perspectivas), processos primários/suporte/gerenciamento e mapa de riscos (tolerância).
- [ ] Revisar legislação digital: Lei nº 12.965/2014 (Marco Civil), Lei nº 14.129/2021, Lei nº 13.460/2017, Decretos nº 10.332/2020 e nº 11.260/2022.
- [ ] Diferenciar IPv6 (128 bits, sem NAT/broadcast), TCP (3-way handshake) × UDP, HDLC e irretratabilidade.
- [ ] Revisar SO: *threads*, escalonamento não preemptivo e alocação encadeada com/sem FAT.
- [ ] Revisar Git (`fork` vs. `branch`), *mock* em testes unitários, `ALTER TABLE`, NoSQL flexível, Kotlin/Swift.
- [ ] Treinar leitura de código Java (`Stack`/`Queue`) e Python (listas aninhadas) e SQL (`TRIGGER`, `ADD COLUMN`).
- [ ] Revisar normalização (*Z-score* vs. *Min-max*), ReLU, histograma e operações OLAP (*drill-down*, *slice*, *pivot*).
- [ ] Resolver na mão: inclusão-exclusão, largura de IC e teste $\chi^2$ de independência com tabela crítica.
- [ ] Praticar redação de 35–40 linhas com foco em visualização de dados + modelagem relacional + `TRIGGER`.
