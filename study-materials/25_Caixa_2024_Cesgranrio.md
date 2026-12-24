# Material de Estudo — Caixa Econômica Federal (2024 • Cesgranrio)

> **Cargo/Área:** Técnico Bancário Novo — **Tecnologia da Informação** (Edital nº 01/2024/NM e 07/2024/NM)  
> **Banca:** Fundação Cesgranrio (múltipla escolha A–E, 60 questões + Redação dissertativo-argumentativa)  
> **Ano:** 2024  
> **Base de análise:** Prova 2 / Gabarito 1 completa — Básicos (25 pts: PT 1–5, EN 6–10, Mat. Financeira 11–15, Prob/Estat 16–20, Ética/Compliance 21–25), Específicos (35 pts: TI 26–55, Conhecimentos Digitais 56–60) e proposta de Redação (100 pts).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões/edital | Prioridade |
|---|---|---|
| **Língua Portuguesa (1–5 • 5 pts)** | Interpretação (*cidadania financeira* — BCB), ordenação das ideias, Novo Acordo Ortográfico (acentuação: `pôr`, `têm`, `frequência`, `papéis`, `heroico`), referenciação, conectivos (`dessa forma`, `no entanto`). | Baixa-Média |
| **Língua Inglesa (6–10 • 5 pts)** | Interpretação (carta de acionistas sobre trabalho infantil em franquias), sinônimos (`urgent`, `both`), referenciação (`their`), conectivo (`so` = conclusão). | Baixa |
| **Matemática Financeira (11–15 • 5 pts)** | Juros simples, sequência recursiva, juros compostos + tabela regressiva de IR, desconto racional composto (Price / quitação antecipada), taxa interna / comparação de taxas compostas (2 parcelas). | Média |
| **Probabilidade e Estatística (16–20 • 5 pts)** | Tipo de variável (qualitativa ordinal: risco AA–H), distribuição Binomial, medidas de dispersão (efeito de soma constante → CV), tabela conjunta / probabilidade condicional, média × mediana (FGTS). | Média |
| **Comportamentos Éticos e Compliance (21–25 • 5 pts)** | Código de Ética CEF × subsidiárias, LC nº 105/2001 (exceções ao sigilo), Carta Circular Bacen nº 4.001/2020 (PLD/FT), Circular Bacen nº 3.978/2020 (comunicação ao COAF ≥ R$ 50 mil), princípios constitucionais (impessoalidade). | Média-Alta |
| **TI — Engenharia, Arquitetura e Web (27–31, 33–34, 36, 38, 42, 44–45, 47)** | Angular (SPA/TS/DI), JEE8 (**Front Controller**), REST, testes (regressão, unidade, análise estática, alfa/beta, TDD), Kanban (WIP), HTML 4.01 (largura de coluna), microsserviços, CMMI vs. MPS.BR, OOP (polimorfismo), arquitetura de referência vs. solução, gerência de configuração, Processo Unificado (4 fases). | Alta |
| **TI — Dados, Python e IA (26, 32, 35, 39–41, 43)** | Modelo físico SGBD (junções/índices), ecossistema Python 3.9 (PyTorch dinâmico vs. TensorFlow estático, NumPy `matrix`), DW (normalização, dimensão **Tempo**), domínio relacional, otimizador de consultas. | Alta |
| **TI — Algoritmos, SO e Arquitetura (37, 46, 48–55)** | Selection Sort (Swift), Bubble Sort (contagem de trocas), Insertion Sort (quase ordenado), pilha `POP` `O(1)`, complemento de dois (8 bits: `11111111 = -1`), sistemas de arquivos (NTFS × FAT32 > 4 GB), modo de endereçamento por registrador, mutex (0/1), MMU, SUSE Linux (`zypper`). | Alta |
| **Conhecimentos Digitais (56–60 • 5 pts)** | Experiência do Consumidor (CX — personalização por dados), ODS/Pacto Global da ONU (economia circular: ODS 12 e 9), OKRs (Key Results: `baseline`, `health`, `milestone`, `negative`, `positive`/`threshold`), Pensamento Computacional, Design de Serviço. | Média |
| **Redação (100 pts)** | Texto dissertativo-argumentativo (25 a 30 linhas): *De que forma a sociedade pode respeitar e valorizar os saberes e os direitos dos idosos?* | Crítica |

## Resumo Direcionado

### Língua Portuguesa e Língua Inglesa
- **Novo Acordo Ortográfico (Q3):** Ditongos abertos **`ei`/`oi` em paroxítonas perderam acento** → **`heroico`** está correto! Atenção aos erros das outras opções: *pôr* (verbo exige diferencial), *não têm* (plural exige circunflexo), *frequência* (paroxítona terminada em ditongo crescente), *papéis* (oxítona aberta em `-eis`).
- **Inglês (Q8, Q10):** `both` = `the two`; `So` (início de frase) indica **conclusão**.

### Matemática Financeira, Probabilidade e Estatística
- **Juros simples (Q11):** `M − C = C·i·n ⇒ 720 = 1200·0,03·n ⇒ n = 20 meses`.
- **Recorrência (Q12):** `a₁=3, a₂=−2, aₙ = aₙ₋₂ − aₙ₋₁ ⇒ 5, −7, 12, −19, a₇ = 31`.
- **Juros compostos + IR regressivo (Q13):** 4 anos = 1460 dias (> 720 dias ⇒ **alíquota 15%**). `0,15·J = 18.900 ⇒ J = 126.000`. Como `1,13⁴ = 1,63`, `J = 0,63·C = 126.000 ⇒ C = R$ 200.000,00`.
- **Desconto racional composto / Price (Q14):** Na data da 9ª parcela (mar/2024), quita-se a 9ª (t=0) + 10ª (t=1) + 11ª (t=2) + 12ª (t=3):
  `VP = 46.305 · (1 + 1/1,05 + 1/1,05² + 1/1,05³)`. Usando `1,05 = 21/20` e `46.305 = 5·21³`: `5·(9261 + 8820 + 8400 + 8000) = R$ 172.405,00`.
- **Equivalência de taxas (Q15):** `50k/(1+i) + 50k/(1+i)² = VP`. Banco W (`90k`): `i ≈ 7,22%`; Banco Y (`95k`): `i ≈ 3,68%` ⇒ diferença `= 3,54%`.
- **Variável ordinal (Q16):** Classificação de risco `AA, B, C, ..., H` é qualitativa **ordinal** (há ordem natural).
- **Binomial (Q17):** `n = 4, p = 0,2`; maioria = 3 ou 4 contas: `C(4,3)(0,2)³(0,8) + (0,2)⁴ = 0,0256 + 0,0016 = 2,72%`.
- **Invariância de dispersão (Q18):** Somar constante (`+k`) a todos os dados **não altera** amplitude, IQR nem desvio padrão; **aumenta a média**, logo **reduz o coeficiente de variação** (`CV = s/x̄`).
- **Tabela conjunta (Q19):** Soma de `< 10 SM` (colunas 1–5 e 5–10) para Solteiro + Divorciado + Viúvo = `(0,04+0,03) + (0,14+0,105) + (0,02+0,015) = 0,35`.
- **FGTS (Q20):** Média do distribuído `= 67,2/7 = 9,6`; mediana do total `[8,5; 11,3; 12,2; 12,5; 12,8; 13,3; 14,6]` = `12,5` ⇒ `9,6/12,5 ≈ 77%`.

### Ética, Compliance e Legislação Bancária
- **Conflito de Códigos (Q21):** Entre o Código de Ética das Subsidiárias e o da CEF, **prevalece o Código da CEF**.
- **LC nº 105/2001 (Q22):** **Não violam sigilo**: troca cadastral entre IFs/centrais de risco, comunicação de ilícitos às autoridades, envio a cadastros de inadimplentes/cheques sem fundo e cadastro positivo. **Viola sigilo**: revelar informações sem consentimento expresso quando legalmente exigido.
- **Carta Circular Bacen nº 4.001/2020 — PLD/FT (Q23):** Hipótese de monitoramento/alerta: carga e recarga de cartões pré-pagos **seguidas imediatamente por saques em caixas eletrônicos** (comportamento atípico/suspeito).
- **Circular Bacen nº 3.978/2020 — COAF (Q24):** Comunicar automaticamente (independentemente de análise de suspeita) depósito, aporte ou saque em **espécie ≥ R$ 50.000,00** (e provisionamento de saque em espécie ≥ R$ 50 mil).
- **Administração Pública (Q25):** Usar porta giratória por vingança/desafeto pessoal fere o princípio da **impessoalidade**.

### TI — Engenharia, Arquitetura, Web e Java
- **Front-end & HTML (Q27, Q33):** **Angular** = plataforma front-end baseada em **TypeScript** para SPAs (two-way data binding, modularidade, injeção de dependência). Em HTML 4.01, largura de coluna aceita **fixa (pixels)**, **percentual** (`%`) e **proporcional** (`*` — relativa ao espaço *horizontal*, não vertical!).
  > *Nota:* na Q33 do caderno, tanto `(B)` fixa quanto `(C)` percentual são descritas corretamente segundo W3C HTML 4.01 (possível questão passível de recurso na época).
- **JEE8 & Arquitetura (Q28–29, Q36, Q44):**
  - **Front Controller:** ponto único de entrada que centraliza segurança, logging, erros e roteamento para handlers (DAO isola persistência; Service Locator busca serviços via JNDI).
  - **REST:** *estilo arquitetural* que define restrições para sistemas distribuídos (não protocolo, nem framework).
  - **Microsserviços:** desenvolvimento, deploy e escala independentes.
  - **Arquitetura de Referência** (genérica/padrões/diretrizes — **inclui** interoperabilidade!) vs. **Arquitetura de Solução** (instância concreta para um problema de negócio).
- **Processos, Testes & Qualidade (Q30–31, Q34, Q38, Q45, Q47):**
  - **Kanban:** seu diferencial central é limitar **WIP** (*Work In Progress*).
  - **Teste de regressão (Q34):** verifica se alterações não quebraram funcionalidades existentes. *(Q30 descreve validação cíclica por usuários em campo → beta/aceitação ou regressão conforme correções mensais.)*
  - **CMMI vs. MPS.BR (Q38):** ambos visam melhoria contínua de *processos* (não certificação de *produtos*). MPS.BR tem **7 níveis** (G a A), CMMI tem **5 níveis** (1 a 5).
  - **Processo Unificado (UP — Q47):** **Concepção, Elaboração, Construção e Transição**.
  - **Gerência de Configuração (Q45):** registra mudanças com justificativa, rastreabilidade e controle de versões.
  - **OOP (Q42):** `JogadorFutebol.rating()` e `JogadorVolei.rating()` com comportamentos distintos = **polimorfismo** (sobrescrita/*override*).

### TI — Banco de Dados, Data Warehouse e Python
- **SGBD & Modelagem (Q26, Q35, Q39–41):**
  - Modelo físico eficiente: reduzir junções em consultas frequentes (sem normalização/desnormalização extrema cega nem índice em *todas* as colunas).
  - **Normalização** elimina redundâncias e anomalias gerando tabelas menores inter-relacionadas.
  - **Domínio:** conjunto de valores permitidos para um atributo.
  - **Otimizador de consultas:** escolhe o plano de execução mais eficiente.
  - **Dimensão sempre presente em qualquer DW:** **`Tempo`**.
- **Python 3.9 — Data Science (Q32, Q43):**
  - **PyTorch:** grafo computacional **dinâmico** (*define-by-run*). **TensorFlow:** historicamente **estático** (*define-and-run*).
  - **NumPy `matrix`:** `m = np.matrix('1 2 3; 4 5 6; 7 8 9')` cria matriz 3×3 (`;` separa linhas); `m.mean()` retorna a média (`5.0`).

### TI — Algoritmos, Estruturas, SO e Arquitetura de Computadores
- **Ordenação (Q37, Q48–49):**
  - **Selection Sort (Q37):** busca `minIndex` no subvetor restante e faz `swapAt(i, minIndex)` uma vez por passada.
  - **Insertion Sort (Q49):** algoritmo mais eficiente (dentre os quadráticos) para listas pequenas ou **quase ordenadas** (`O(n)` no melhor caso).
  - **Bubble Sort (Q48):** `[54, 26, 93, 17, 77, 31, 44, 55, 20]`:
    - Iter 1 (7 trocas): `[26, 54, 17, 77, 31, 44, 55, 20, 93]`
    - Iter 2 (5 trocas): `[26, 17, 54, 31, 44, 55, 20, 77, 93]`
    - Iter 3 (**4 trocas**): `[17, 26, 31, 44, 54, 20, 55, 77, 93]`
- **Pilha (Q46):** `POP` executa em tempo constante **`O(1)`**.
- **Complemento de dois (Q50):** `11111111₂` em 8 bits com sinal = inverte bits (`00000000`) + 1 (`00000001`) ⇒ **`−1`**.
- **Sistemas de arquivos (Q51):** Arquivo de **8 GB** no Windows 10 → **`NTFS`** (**FAT32** tem limite de **4 GB** por arquivo! EXT2/EXT4 não são nativos no Windows 10).
- **Arquitetura & SO (Q52–55):**
  - **Endereçamento por registrador:** campo da instrução indica o registrador que **contém o operando** (≠ *indireto por registrador*, que contém o *endereço* do operando!).
  - **Mutex:** semáforo binário — assume apenas **2 valores** (`0` e `1`).
  - **MMU** (*Memory Management Unit*): hardware que traduz endereço **virtual → físico**.
  - **SUSE Linux (SLES 15 SP2):** gerenciador de pacotes CLI = **`zypper`** (`rsync` sincroniza, `systemd` init, `journalctl` logs, `chronyc` NTP).

### Conhecimentos e Comportamentos Digitais
- **CX (Q56):** Personalizar experiência com base em comportamento/histórico de uso (sem sacrificar usabilidade nem forçar apenas bot).
- **ODS / Pacto Global (Q57):** Economia circular / reciclagem de eletrônicos → **ODS 12** (*Consumo e Produção Responsáveis*) e **ODS 9** (*Indústria, Inovação e Infraestrutura*).
- **OKRs — tipos de Key Results (Q58):**
  - **`milestone`** (marcos): progresso quantitativo/realizações significativas ao longo da jornada.
  - **`baseline`** (referência): ponto de partida / medição inicial (não aspiracional!).
  - **`positive`/`negative`:** direção desejada (aumentar × reduzir). **`threshold`:** limite mínimo/máximo aceitável.
- **Pensamento Computacional (Q59):** Decomposição, reconhecimento de padrões, abstração, algoritmos, raciocínio heurístico e recursivo. *(Nota: questão de Wing — alternativa A traz recursivo/mitigação/heurístico.)*
- **Design de Serviço (Q60):** Equilibrar de forma sustentável e holística as necessidades de **todos os stakeholders** e interações do negócio (cocriação, visão ponta a ponta).

## Prova Discursiva / Prática

- **Modalidade:** Redação dissertativo-argumentativa, valor **100,0 pontos**.
- **Tema exato:** *"De que forma a sociedade pode respeitar e valorizar os saberes e os direitos dos idosos?"*
- **Texto motivador:** Etarismo (*velhofobia*) e marginalização dos idosos na era tecnológica — preconceito velado, estereótipos, acessibilidade tecnológica como inclusão (não só para deficiência, mas para não familiarizados), autonomia, respeito e envelhecimento ativo.
- **Regras obrigatórias:** **25 a 30 linhas**, caneta **preta** de material transparente, vedada identificação/assinatura.
- **Critérios:** domínio da norma-padrão, fidelidade ao tema, tipologia dissertativo-argumentativa e articulação de argumentos/fatos/opiniões.

## Pegadinhas e Pontos de Atenção

- **Limite de arquivo FAT32 (Q51):** 4 GB! Sempre que o arquivo for > 4 GB e o SO for Windows, a resposta é **NTFS** (ou exFAT, se presente).
- **Diferenciar 4 valores de Q50–Q52:** Complemento de dois de todos `1`s é sempre **`−1`** (independente do número de bits). Endereçamento *por registrador* vs. *indireto por registrador*.
- **Circular Bacen 3.978/2020 (Q24):** Não confundir R$ 50 mil (operação em **espécie** comunicada automaticamente ao COAF) com R$ 10 mil / R$ 20 mil / R$ 30 mil.
- **Código de Ética em grupo econômico (Q21):** Prevalece sempre o código da **matriz (CEF)** sobre o das subsidiárias em caso de conflito.
- **Desconto racional composto (Q14):** A primeira parcela (mar/2024) vence *na própria data da quitação* (`t = 0`, sem desconto!), só abril (`t=1`), maio (`t=2`) e junho (`t=3`) sofrem desconto!
- **Juros compostos + IR (Q13):** O imposto incide **apenas sobre os juros (`M − C`)**, nunca sobre o montante total!

## Checklist de Revisão

- [ ] Revisar regras de acentuação do Acordo Ortográfico (ditongos abertos em paroxítonas vs. oxítonas, diferenciais `pôr`/`têm`).
- [ ] Treinar juros simples, compostos + IR regressivo (15% > 720 dias), desconto racional composto (Price) e comparação de taxas.
- [ ] Revisar variável ordinal, Binomial, invariância de dispersão ao somar constante (efeito no CV) e probabilidade em tabela conjunta.
- [ ] Memorizar Circular Bacen 3.978/2020 (R$ 50.000 em espécie → COAF), Carta Circular 4.001/2020, LC 105/2001 e prevalência do Código CEF.
- [ ] Revisar Angular, Front Controller (JEE8), REST, Kanban (WIP), Processo Unificado (4 fases), CMMI (5) vs. MPS.BR (7) e polimorfismo OOP.
- [ ] Revisar normalização, dimensão Tempo no DW, domínio relacional, otimizador SGBD, PyTorch (dinâmico) vs. TensorFlow (estático) e `np.matrix`.
- [ ] Praticar traços de Selection Sort, Insertion Sort (quase ordenado) e contagem de trocas no Bubble Sort; `POP` `O(1)`.
- [ ] Revisar complemento de dois, NTFS vs. FAT32 (4 GB), modo de endereçamento, mutex (2 valores), MMU e `zypper` (SUSE).
- [ ] Revisar CX, ODS (9 e 12 — economia circular), tipos de Key Results em OKR, Pensamento Computacional e Design de Serviço.
- [ ] Redigir 1 redação dissertativo-argumentativa (25–30 linhas) sobre etarismo, inclusão digital e valorização dos idosos.
