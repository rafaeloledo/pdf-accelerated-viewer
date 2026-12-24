# Material de Estudo — Banco do Brasil (2023 • Cesgranrio)

> **Cargo/Área:** Escriturário — **Agente de Tecnologia (TI)** (Edital nº 01 - 2022/001 BB)  
> **Banca:** Fundação Cesgranrio (múltipla escolha A–E, 70 questões + Redação dissertativo-argumentativa)  
> **Ano:** 2023 (Edital dez/2022)  
> **Base de análise:** Prova completa Gabarito 1 — Básicos (32,5 pts: PT 1–10, EN 11–15, MAT 16–20, Atualidades MF 21–25), Específicos (67,5 pts: Prob/Estat 26–30, Bancários 31–35, TI 36–70) e proposta de Redação (100 pts).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões/edital | Prioridade |
|---|---|---|
| **Língua Portuguesa (1–10 • 15 pts)** | Interpretação (empreendedorismo social vs. negócio social), sinônimos (`alavancar`, `concepção`), conectivos (`Ainda que`/`Mesmo que`), vírgula, concordância nominal/verbal, referenciação (`seu`), crase, colocação pronominal. | Média |
| **Língua Inglesa (11–15 • 5 pts)** | Leitura de texto (*From Bartering to Bitcoin*): ideia central, referenciação (`who`, `which`), informação factual (China), conectivo (`though`), inferência (IA). | Baixa |
| **Matemática (16–20 • 7,5 pts)** | Lógica de associação/condicionais, equação do 1º grau (frações/tempo), Progressão Aritmética (`Sₙ`), sistema linear (cédulas), função quadrática (receita). | Média |
| **Atualidades Mercado Financeiro (21–25 • 5 pts)** | Bancos exclusivamente digitais, *shadow banks*, funções da moeda (reserva de valor), *marketplace*, *blockchain*. | Baixa |
| **Probabilidade e Estatística (26–30 • 7,5 pts)** | Distribuição Normal (escore Z), variância da média amostral com reposição (`σ²/n`), probabilidade/desarranjo (caótico), Teorema de Bayes, média ponderada. | Média-Alta |
| **Conhecimentos Bancários (31–35 • 7,5 pts)** | Taxa real *ex-ante* (SELIC − inflação esperada), mercado cambial, paridade descoberta de juros, déficit fiscal primário vs. nominal, sigilo bancário (LC nº 105/2001). | Média |
| **TI — Dados, ML e Big Data (36, 39, 41–45, 51, 61–62)** | Python `scikit-learn` (`LinearRegression`), hierarquia dado→informação→conhecimento, NLP (tokenização), não supervisionado, Big Data (3 Vs originais), redução de dimensionalidade (PCA), Pandas (máscaras/colunas), NumPy (`dot`, `sum`, `where`), detecção de outliers. | Alta |
| **TI — Programação, Mobile e DevOps (37–38, 40, 46–50, 59, 63–67, 70)** | Swift (interpolação `\()`), Java (`implements`, busca binária, herança/shadowing/`static`/bloco inicializador, `try/catch/finally`, strings), TypeScript (`map`, inferência de tipo estática), Android API 30 (`activity`, `TextView.setText`, Kotlin↔Java), React Native Hooks (`useState`), Ansible (playbook → plays → tasks → modules), pilhas (LIFO), árvore binária (pré-ordem). | Alta |
| **TI — Bancos de Dados e SQL (52–60, 68–69)** | NoSQL (esquema flexível, orientado a grafos), SQL (`NOT IN` com subconsulta, produto cartesiano, `COUNT(*)`), índices, funções de SGBD (controle de acesso), mapeamento ER → relacional (cardinalidade e PK composta). | Alta |
| **Redação (100 pts)** | Texto dissertativo-argumentativo (25 a 30 linhas): *A importância de um bom atendimento aos clientes nas instituições financeiras*. | Crítica |

## Resumo Direcionado

### Língua Portuguesa e Língua Inglesa
- **Conectivo concessivo (Q4):** `Ainda que` = **`Mesmo que`** (≠ *À medida que* proporcional, *Contanto que* condicional, *De modo que* consecutivo).
- **Vírgula (Q5):** **Proibida** entre sujeito e verbo (errado A, C) ou entre verbo e complemento/adjunto colado (errado D, E). Correta após oração adverbial anteposta: *"Ao consultar os fornecedores..., os responsáveis devem..."* (B).
- **Concordância (Q6):** Sujeito composto de núcleos masculino + feminino (*administração e marketing*) → particípio/adjetivo no **masculino plural** (*envolvidos*, A).
- **Crase (Q8):** Obrigatória em *"se candidatarem **à** vaga"* (regência *candidatar-se a* + artigo *a*). Não ocorre antes de verbo (*a ser*), masculino (*a todo custo*, *a gestores*) ou artigo indefinido (*a uma*).
- **Colocação pronominal (Q10):** Negação (*não*), subordinativa (*porque*), advérbio (*sempre*) e conjunção (*Quando*) exigem **próclise**. Infinitivo não flexionado admite ênclise: ***"tornar-se"*** (D).
- **Inglês (Q14):** `though` no meio/fim de oração expressa **oposição/contraste** (≈ *however*).

### Matemática, Probabilidade e Estatística
- **Q16 (Lógica de restrições):** Teste direto das opções. `(A)` Alice=gerente, Beatriz=coordenadora, Carla=presidente satisfaz todas as 4 condicionais (I, II, III e IV têm antecedentes falsos, logo verdadeiras!).
- **Q17–20 (Álgebra rápida):**
  - Tempo decorrido `t`: `(3/7)t = 24 − t ⇒ (10/7)t = 24 ⇒ t = 16,8h = 16h48min ⇒ H+M = 64`.
  - PA (agosto = 31 dias): `a₃₁ = 180 + 30·4 = 300 ⇒ S₃₁ = (180+300)·31/2 = 7.440`.
  - Receita com aumentos de R$10: `y = (300 + 10x)(200 − 20x) = −200x² − 4000x + 60000`.
- **Normal (Q26):** `P(Z > 1,64) = 5%` e `P(Z < −1,96) = 2,5%`. Logo `200 − 192,8 = (1,64 + 1,96)σ ⇒ 7,2 = 3,6σ ⇒ σ = 2 cm`.
- **Amostragem com reposição (Q27):** `Var(Ȳ) = σ²/n = 24,5 / 2 = 12,25`.
- **Desarranjo / Permutação caótica (Q28):** Apenas 1 acerta o próprio envelope: `C(4,1) × D₃ = 4 × 2 = 8` (para 3 itens, `D₃ = 2`). Total `4! = 24 ⇒ 8/24 = 1/3`.
- **Teorema de Bayes (Q29):** `P(A | CE) = (0,3·0,8) / (0,3·0,8 + 0,7·0,1) = 0,24/0,31 ≈ 77%`.
- **Média ponderada (Q30):** `(2700·8,5 + 1350·5,5) / 4050 = (2·8,5 + 5,5)/3 = 7,5 min = 7min30s`.

### Atualidades do Mercado Financeiro e Conhecimentos Bancários
- **Funções da moeda (Q23):** Em crises (preferência por liquidez/entesouramento), prevalece a função **reserva de valor**.
- **Shadow banks (Q22):** Atuam **à margem** da regulação/supervisão bancária tradicional do BCB.
- **Blockchain (Q25):** Livro-razão distribuído, criptografado e **sem intermediação centralizada**.
- **Taxa real *ex-ante* (Q31):** `SELIC nominal esperada (próx. 12m)` descontada a **inflação esperada (próx. 12m)**. (*Ex-post* usa valores acumulados passados.)
- **Paridade descoberta de juros (Q33):** `j_int − j_ext = depr. esperada + risco-país`. Se risco-país sobe, para reequilibrar e estancar fuga de capitais é preciso **aumentar a taxa de juros interna**.
- **Resultado fiscal (Q34):** Despesas primárias > receitas (excluindo juros da dívida) = **déficit fiscal primário**. (*Nominal* inclui juros.)
- **LC nº 105/2001 (Sigilo Bancário — Q35):** Estão obrigadas ao sigilo, entre outras, **administradoras de mercado de balcão organizado** (além de bancos, distribuidoras, corretoras, bolsas, administradoras de consórcio/cartão etc.).

### TI — Ciência de Dados, Python, Big Data e NoSQL
- **Scikit-learn (Q36):** `model = skl.LinearRegression().fit(x, y)` (instancia e ajusta em cadeia; `coef_[0]` = `a`, `intercept_` = `b`).
- **Hierarquia DIK (Q39):** **Dado** (bruto) → **Informação** (processado/contextualizado) → **Conhecimento** (padrões/relações).
- **Big Data (Q43):** 3 Vs originais (Laney): **Volume, Variedade e Velocidade**.
- **Redução de dimensionalidade (Q44):** **PCA** reduz número de colunas/atributos (amostragem reduz *linhas*).
- **NLP (Q41):** **Tokenização** = dividir texto em unidades/palavras isoladas (*tokens*).
- **Pandas & NumPy (Q45, Q51, Q61):**
  - Selecionar múltiplas colunas exige lista dupla: `ef[['x', 'y']]` (`ef['x','y']` gera `KeyError`).
  - `b = np.array([[1,2,3,5]])` (shape `1×4`), `c = b.transpose()` (`4×1`). `b.dot(c) = [[39]]`; built-in Python `sum(b)` soma **linhas** (`[1 2 3 5]`); `sum(c)` = `[11]`.
  - `np.where(cond, 'bom', 'ruim')`: vetor condicional ternário (para `stars >= 4` → `'bom'`, isto é, 4 e 5).
- **NoSQL (Q52, Q60):** Dados pouco estruturados/sem esquema rígido justificam NoSQL. Relacionamentos ricos entre pessoas (amigo, irmão, primo) pedem banco **orientado a grafos** (ex.: Neo4j).

### TI — Linguagens, Mobile, DevOps e Estruturas de Dados
- **Swift (Q37):** Interpolação de string é **`"\(expressão)"`** com `=` (não `:=` nem `\{}`!).
- **TypeScript (Q40, Q59):** Tipagem **estática com inferência**: `let fraseLegal = 'Bom dia!'` infere `string`; atribuir `9.5` gera **erro de compilação**. `a.map(x => x*2)` em `[1,2,3]` retorna `[2, 4, 6]`.
- **Java (Q38, Q63–65, Q70):**
  - Classe → interface: **`implements`** (classe → classe: `extends`).
  - **Busca binária (Q63):** vetor de 14 posições (`0..13`), alvo `78`: `meio=6 (54)` → `meio=10 (79)` → `meio=8 (69)` → `meio=9 (72)`. Saída: `54 79 69 72`.
  - **Herança + `static` + shadowing (Q64):** Em `CAx o = new CBy();`
    1. Bloco de instância `CAx`: `a=1, b=2` → Construtor `CAx()`: `a=2, b=6` → Construtor `CBy()`: `CBy.a=3` (sombreado!), `b=9`.
    2. `o.op1(2) = op2(2) + op3(2) + b`: `op2` é **instância (polimórfico)** → `CBy.op2(2) = 2 − CBy.a = 2 − 3 = −1`; `op3` é **`static` (ligação estática ao tipo da referência `CAx`)** → `CAx.op3(2) = 4`; `b = 9` ⇒ **`−1 + 4 + 9 = 12`**.
  - **Exceções `try/catch/finally` (Q65):** `finally` executa sempre antes da propagação do `throw e`. Atenção ao tipo `String` em Java (método `charAt(i)`, não `str[i]`, nem `for(char x : str)` — exige `str.toCharArray()`!).
- **Android & React Native (Q46, Q48–50):**
  - **`Activity`** = tela/módulo único autônomo; `TextView.setText("Sucesso!")`.
  - **Kotlin ↔ Java:** interoperabilidade **bidirecional** completa.
  - **React Native `useState`:** mantém estado local em componentes **funcionais**.
- **Ansible (Q47):** hierarquia YAML: **Playbook → Plays → Tasks → Modules**.
- **Estruturas de dados (Q66–67):**
  - Duas transferências entre pilhas (A1 → A2) **invertem duas vezes**, preservando a ordem relativa de retirada em relação à entrada em A1.
  - **Pré-ordem em árvore binária:** **Raiz → Esquerda → Direita** (primeiro elemento `80` é sempre a raiz!).

### TI — SQL e Modelagem ER
- **Subconsulta de exclusão (Q53):** `NOT IN (SELECT T.CNPJ FROM Tem T JOIN Caracteristica C ON (T.cod = C.cod) WHERE C.sigla = 'ESG')`. *Armadilha da opção C:* `WHERE C.nome <> 'ESG'` ainda retorna empresas que têm *outra* característica além de ESG (e omite empresas sem nenhuma característica!).
- **Produto cartesiano (Q57):** `SELECT CNPJ, sigla FROM Empresa, UF` sem cláusula `WHERE`/`JOIN` retorna **todos os pares possíveis** (`M × N`).
- **Desempenho (Q54):** **Índices** aceleram consultas (views *não materializadas* apenas salvam a query).
- **Mapeamento ER (Q68–69):** Observar cardinalidade (participação total vs. parcial) e atributos discriminantes/chaves do relacionamento (em N:M com atributo identificador/parcial `R1`, incluir na PK composta se necessário).

## Prova Discursiva / Prática

- **Modalidade:** Redação dissertativo-argumentativa (verso do cartão-resposta), valor **100,0 pontos**.
- **Tema exato:** *"A importância de um bom atendimento aos clientes nas instituições financeiras."*
- **Texto motivador:** Qualidade no atendimento como fator de crescimento empresarial (atrair, reter, satisfazer e fidelizar clientes; compreender necessidades para gerar confiança e relacionamento duradouro).
- **Regras obrigatórias:**
  - Extensão: **25 a 30 linhas**.
  - Gênero: **dissertativo-argumentativo** (veda narração/poema).
  - Caneta esferográfica **preta** de corpo transparente; **sem identificação/assinatura**.
- **Critérios de avaliação:** (a) domínio da escrita-padrão; (b) manutenção nos limites do tema; (c) adequação ao tipo textual; (d) seleção, organização e articulação de argumentos, fatos e opiniões.

## Pegadinhas e Pontos de Atenção

- **SQL `<>` vs. `NOT IN` (Q53):** Em relacionamento N:M (*Empresa–Tem–Caracteristica*), filtrar `sigla <> 'ESG'` falha duplamente (traz empresas com ESG + outra tag, e exclui empresas sem tags). Use `NOT IN` / `NOT EXISTS`.
- **Java `static` não sofre polimorfismo dinâmico (Q64):** Métodos `static` usam o tipo *declarado* da referência (`CAx`), não o tipo *real* do objeto (`CBy`). E atributos de subclasse fazem *shadowing*, não sobrescrita!
- **Python `sum(array2d)` (Q51):** A função embutida `sum()` itera sobre o eixo 0 (linhas), devolvendo um vetor `[1 2 3 5]` para matriz `1×4` — diferente de `b.sum()` do NumPy (`11`).
- **Java `String` não é iterável por `for-each` nem indexada por `[]` (Q70):** Na Q70, elimine rapidamente alternativas com `r = null` (`NullPointerException`), `str[i]` e `for(char x : str)`. *(Obs.: no texto extraído, `r=" "` aparece com espaço — conferir original caso refaça a questão.)*
- **Busca binária em vetor de tamanho par (Q63):** Índices `0..13` usam divisão inteira `(0+13)/2 = 6` (`lista[6] = 54`), não `7`!
- **Q58 SQL:** Quando a FK (`atividade`) já guarda exatamente o código buscado (`'4120-4/00'`), não é necessário fazer `JOIN` com a tabela `CNAE`.

## Checklist de Revisão

- [ ] Revisar conectivos concessivos (`Ainda que` / `Mesmo que`), vírgula sujeito-verbo, crase obrigatória e próclise/ênclise.
- [ ] Treinar problemas de PA, função quadrática (receita) e equações de fração/tempo.
- [ ] Dominar escore Z na Normal, `Var(Ȳ) = σ²/n`, permutação caótica (`D₃ = 2`, `D₄ = 9`) e Teorema de Bayes.
- [ ] Diferenciar taxa real *ex-ante* × *ex-post*, déficit primário × nominal, paridade descoberta de juros e entidades da LC 105/2001.
- [ ] Revisar `sklearn.linear_model.LinearRegression`, `ef[['col1','col2']]`, `np.where`, `dot` e `sum(b)` vs. `b.sum()`.
- [ ] Revisar sintaxe Swift (`\(var)`), TypeScript (inferência estática + `.map`), Android (`Activity`, `setText`), Kotlin↔Java e React `useState`.
- [ ] Memorizar hierarquia Ansible: Playbook → Plays → Tasks → Modules.
- [ ] Resolver à mão traços de busca binária, pré-ordem em árvore binária, pilhas duplas e Java com bloco inicializador + shadowing + `static` + `try/catch/finally`.
- [ ] Praticar SQL com `NOT IN`/`NOT EXISTS`, produto cartesiano, índices e mapeamento ER → relacional (N:M e PK composta).
- [ ] Revisar NoSQL (grafos para redes de indicação) e 3 Vs do Big Data + PCA + tokenização.
- [ ] Redigir 1 redação dissertativo-argumentativa (25–30 linhas) sobre atendimento em instituições financeiras (conectando tecnologia/UX, confiança e fidelização).
