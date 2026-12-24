# Material de Estudo — BNDES (2024 • Fundação Cesgranrio)

> **Cargo/Área:** Analista — Ciência de Dados *(Prova 8, Manhã — Edital nº 01/2024, de 22/07/2024)*  
> **Banca:** Fundação Cesgranrio  
> **Ano:** 2024  
> **Base de análise:** **Caderno integral da Prova Objetiva (70 questões, múltipla escolha A–E)** — *sem gabarito oficial e sem prova discursiva neste arquivo extraído.*

## Distribuição da Prova Objetiva (4h • 70 pontos)

- **Conhecimentos Transversais:** Q1–Q20 (20 pts, 1,0 cada)
- **Conhecimentos Básicos — Língua Portuguesa:** Q21–Q30 (10 pts, 1,0 cada)
- **Conhecimentos Básicos — Língua Inglesa:** Q31–Q35 (5 pts, 1,0 cada)
- **Conhecimentos Específicos — Ciência de Dados:** Q36–Q70 (35 pts, 1,0 cada)

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões/edital | Prioridade |
| :--- | :--- | :---: |
| **Conhecimentos Transversais** *(Q1–Q20)* | GEE/SEEG 2023 e Amazônia, gestão de resíduos/sustentabilidade, SNUC (Lei 9.985/2000, art. 41 — Reserva da Biosfera), ciclo de políticas públicas (implementação e efetividade), ONU-Habitat 2022, política fiscal vs monetária, NDC/Acordo de Paris, subsídios TCU, BNDES (MPME, Exim Pós-embarque, Recursos Não Reembolsáveis, BDs), gráficos/tabelas, variáveis estatísticas, coeficiente de variação, BPC, **CRISP-DM**, Censo 2022/Data Favela. | Alta |
| **Língua Portuguesa** *(Q21–Q30)* | Interpretação (cultura de consumo / grandes magazines / redes sociais), relações temporais, futuro do pretérito (`seria`), progressão temática, vírgulas, concordância verbal, analogia (`vitrinização`), função dos dois-pontos (detalhamento), referenciação/anáfora. | Média |
| **Língua Inglesa** *(Q31–Q35)* | Leitura de artigo sobre negócios regenerativos (WEF), coesão (`for instance`), sufixo comparativo (`-er`), vocabulário (`simultaneously`), referência pronominal (`its`), propósito principal. | Média |
| **Matemática, Probabilidade e Econometria** *(Q36–Q44, Q46–Q48)* | Matriz/norma de vetores em $\mathbb{R}^3$, distância entre retas reversas, área entre curvas (integral), quartis/CV, **Teorema de Bayes**, correlação vs causalidade, regressão log-log (Cobb-Douglas), endogeneidade e Variáveis Instrumentais, swap cambial DI/câmbio, juros compostos equivalentes, séries temporais (raiz unitária, Dickey-Fuller, cointegração), modelos **VAR**. | Alta |
| **Bancos de Dados e Repositórios** *(Q45, Q49–Q51)* | Metadados/integridade, **Data Warehouse vs Data Lake**, modelo relacional (PK, FK, nulos, atomicidade), índices em SGBDs. | Alta |
| **Metodologia, Pré-processamento e ML** *(Q52–Q56, Q60, Q64, Q66–Q68, Q70)* | **TDSP** (Microsoft), discretização (*binning*, histogramas, entropia), normalização **z-score**, *feature engineering* / divisão treino-validação-teste / CV, otimização de hiperparâmetros (Bayesian Optimization, TPE vs Grid/Random), métricas (RMSE, MAE, R², Precision, Recall, F1, viés-variância), matriz de confusão, **SHAP**, **PyTorch**, IA responsável (fairness, robustness, differential privacy), **NLP** e **RAG**. | Máxima |
| **Governança, Visualização e Storytelling** *(Q58–Q59, Q61, Q63)* | **DMBOK** + **LGPD** (DPO, *data cleansing*), escolha de gráficos (histograma, linhas, pizza, dispersão), dashboards interativos (filtros, *drill-down*, responsividade), **lógica horizontal** em storytelling. | Alta |
| **Código Python, Pandas e Git** *(Q62, Q65, Q69)* | `multiprocessing.Pool` (fusão de resultados parciais), **Git** (`checkout`/`merge`/`push`), **Pandas** (filtro booleano + seleção de colunas). | Alta |

## Resumo Direcionado

### Conhecimentos Transversais (Sustentabilidade, Políticas Públicas e BNDES)
- **Emissões e clima:** relatório SEEG 2023 mostra **mudança de uso do solo** como maior fonte brasileira de GEE (52% em 2021 → 48% em 2022, queda ligada principalmente à redução do desmatamento na Amazônia); **NDC 2023** (1,32 GtCO₂e em 2025, −48,4% vs 2005) vinculada ao **Acordo de Paris**.
- **SNUC (Lei nº 9.985/2000, art. 41):** Reserva da Biosfera pode abranger áreas de domínio **público ou privado**, com **zonas de transição** e manejo participativo dos recursos naturais.
- **Ciclo e avaliação de políticas públicas:**
  - *Implementação:* execução com instrumentos (regulamentação, desregulamentação, legalização).
  - *Efetividade:* resultados sociais obtidos na redução do problema e melhoria do bem-estar (vs *eficiência* = relação custo/produto e *economicidade* = menor custo).
  - **Política fiscal:** alterações nos **gastos governamentais** e **incentivos fiscais** (juros/crédito = monetária).
  - **Subsídios (TCU):** equalização de juros/preços e assunção de dívidas constantes do orçamento = **benefícios financeiros**.
  - **Garantia de renda:** **BPC** (Benefício de Prestação Continuada).
- **BNDES e Bancos de Desenvolvimento:** foco em bem-estar social e desenvolvimento sustentável de longo prazo; desconcentração de crédito para **MPMEs**; **BNDES Exim Pós-embarque** (antecipação ao exportador brasileiro pelo pagamento do importador); **Recursos Não Reembolsáveis** (diferem de financiamento/empréstimo/debêntures/fiança).
- **Variáveis e dispersão (Q15–Q16):**
  - *Qualitativa nominal:* estado civil, região. *Ordinal:* grau de instrução.
  - *Quantitativa discreta:* número de filhos. *Contínua:* salário, idade.
  - **Comparação de variabilidade entre escalas distintas:** use o **Coeficiente de Variação** ($\text{CV} = \frac{\sigma}{\bar{x}}$), nunca o DP isolado! Na Q16: Salário ($\bar{x}=500, s=50 \Rightarrow \text{CV}=10\%$) vs Hora extra ($\bar{x}=20, s=14 \Rightarrow \text{CV}=70\%$) → **hora extra variou mais**.
- **CRISP-DM (6 fases):** (i) Compreensão do negócio; (ii) **Compreensão dos dados** (análise/entendimento das características e relação com negócio); (iii) Preparação dos dados (limpeza/transformação); (iv) Modelagem; (v) Avaliação; (vi) Desenvolvimento/Implantação.

### Língua Portuguesa e Língua Inglesa
- **Português:** destaque para **vírgulas** (nunca separar sujeito do verbo nem sujeito composto do verbo!), **concordância verbal** (`haver` existencial = impessoal singular; sujeito composto posposto permite concordância plural; `ter` concorda com núcleo no singular mesmo com adjuntos distantes) e **função textual** (dois-pontos introduzindo detalhamento; futuro do pretérito indicando hipótese/possibilidade).
- **Inglês:** artigo sobre transição de *sustainability* ("fazer menos mal") para *regeneration* ("fazer mais bem": renovar, restaurar e crescer). Cobrou *for instance* (exemplo), sufixo `-er` em adjetivo comparativo (*deeper/wider/stronger*), *simultaneously* (*at the same time*) e referente de *its* (*palm tree*).

### Matemática, Estatística e Econometria *(com cálculos-chave)*
- **Teorema de Bayes (Q39):** $P(Q) = 0{,}10$, $P(J|Q) = 0{,}20$, $P(J|\neg Q) = 0{,}05$.
  $$P(Q|J) = \frac{0{,}20 \cdot 0{,}10}{0{,}20 \cdot 0{,}10 + 0{,}05 \cdot 0{,}90} = \frac{0{,}02}{0{,}065} \approx 30{,}77\% \rightarrow \mathbf{31\%}$$
- **Cálculo (Q41):** região $x \ge 0$ e $4x^3 - 3x \le y \le x \Rightarrow 0 \le x \le 1$.
  $$\text{Área} = \int_0^1 \big(x - (4x^3 - 3x)\big)\,dx = \int_0^1 (4x - 4x^3)\,dx = \big[2x^2 - x^4\big]_0^1 = \mathbf{1}$$
- **Desvio padrão via CV (Q38):** $\text{Média}=9$, $\text{CV}=20\% \Rightarrow s = 0{,}20 \times 9 = \mathbf{1{,}8}$ *(atenção: entre Q1 e Q3 ficam **50%** = 300 funcionários; acima de Q3 ficam **25%** = 150)*.
- **Juros compostos equivalentes (Q47):** opção P (9,9% a.s.) em 1 ano = $(1{,}099)^2 - 1 = 0{,}207801 \approx \mathbf{20{,}78\%\text{ a.a.}}$ → **indiferentes**!
- **Correlação vs Causalidade (Q40):** na correlação há **simetria** entre variáveis (não se define explicativa vs explicada nem causalidade).
- **Regressão log-log Cobb-Douglas (Q42):** coeficientes são **elasticidades**! `LnCAPITAL = 0,468332` ($p=0$) → +1% em capital eleva o produto em **~0,47%**, *ceteris paribus*.
- **Endogeneidade (Q43):** em equações simultâneas, MQO é viesado → usar **Variáveis Instrumentais (VI)**.
- **Séries temporais e VAR (Q46, Q48):** séries podem ser *diferença-estacionária* ou *tendência-estacionária*; raiz unitária = não estacionária; rejeitar $H_0$ de Dickey-Fuller = estacionária; **cointegração** se aplica a séries não estacionárias. Em **VAR**, aumentar variáveis e defasagens aumenta o número de parâmetros estimados.
- **Swap cambial BCB (Q44):** venda = paga variação cambial, recebe taxa DI; compra = paga DI, recebe variação cambial.

### Resumo de Fórmulas e Contas-Chave da Prova (Q16, Q38, Q39, Q41, Q47, Q64, Q67)
| Questão | Tópico | Fórmula / Cálculo direto | Resultado |
| :---: | :--- | :--- | :---: |
| **Q16** | Coeficiente de Variação | $\text{CV}_{\text{sal}} = 50/500 = 10\%$ vs $\text{CV}_{\text{he}} = 14/20 = 70\%$ | Hora extra variou mais |
| **Q38** | Desvio padrão via CV | $s = \text{CV} \times \bar{x} = 0{,}20 \times 9$ | **1,8** |
| **Q39** | Teorema de Bayes | $\frac{0{,}20 \cdot 0{,}10}{0{,}20 \cdot 0{,}10 + 0{,}05 \cdot 0{,}90} = \frac{0{,}02}{0{,}065}$ | **≈ 31%** |
| **Q41** | Área entre curvas | $\int_0^1 (x - (4x^3 - 3x))\,dx = [2x^2 - x^4]_0^1$ | **1** |
| **Q47** | Juros compostos eq. | $(1{,}099)^2 - 1 = 0{,}207801$ vs $20{,}78\%$ a.a. | **Indiferentes** |
| **Q64** | Matriz de confusão | Prec. $= 45/(45+10)$ • Rec. $= 45/(45+5)$ | **0,82 e 0,90** |
| **Q67** | SHAP aditivo | $0{,}30 + 0{,}05 + 0{,}20 + 0{,}15$ | **0,70** |

### Banco de Dados, DW vs Data Lake e Governança
| Aspecto | Banco Relacional (OLTP) | Data Warehouse (DW) | Data Lake (DL) |
| :--- | :--- | :--- | :--- |
| **Esquema** | Rígido (*schema-on-write*), PK/FK | Definido antes de gravar (*schema-on-write*) | Flexível (*schema-on-read*) |
| **Dados** | Estruturados/operacionais | Estruturados, históricos e integrados | Brutos, estruturados e não estruturados |
| **Público / Uso** | Sistemas transacionais | Gestores / BI / relatórios | Cientistas de dados / ML / exploração |

- **Modelo relacional (Q50–Q51):** **FK admite NULL**, **PK não admite NULL**, não há tuplas duplicadas nem tipos mistos em um atributo nem colunas de mesmo nome. **Índices** podem ser criados **após** a tabela existir (e não apenas para PK).
- **DMBOK + LGPD (Q58):** *data cleansing*, monitoramento contínuo da qualidade, controles de acesso e designação de **DPO** (*Encarregado*).

### Ciência de Dados, Machine Learning, NLP e IA Responsável
- **TDSP (Microsoft, Q52):** 5 estágios — *Noções básicas sobre negócios* (define KPIs/metas), *Aquisição e entendimento de dados*, *Modelagem*, *Implantação*, *Aceitação do cliente*.
- **Discretização e Normalização (Q53–Q54):** histogramas são **não supervisionados** (não usam rótulos); *largura igual* gera bins de mesmo intervalo (não mesma contagem). **Z-score** clássico ($z = \frac{x-\mu}{\sigma}$) é útil quando **mín/máx são desconhecidos** *(subtrair mediana / IQR é RobustScaler)*.
- **Validação e Hiperparâmetros (Q55–Q56):** **divisão 80/20 + *cross-validation*** + seleção de features por correlação; **Bayesian Optimization / TPE** exploram o espaço de hiperparâmetros com mais eficiência que Grid/Random Search.
- **Métricas e Matriz de Confusão (Q60, Q64):**
  - Regressão: **RMSE** (penaliza mais erros grandes que MAE) e **R²**. Classificação: **Precision, Recall, F1** via matriz de confusão.
  - **Q64:** Real Positivo = `[VP=45, FN=5]`, Real Negativo = `[FP=10, VN=40]`:
    $$\text{Precision} = \frac{45}{45+10} = \frac{45}{55} \approx \mathbf{0{,}82} \qquad \text{Recall} = \frac{45}{45+5} = \frac{45}{50} = \mathbf{0{,}90}$$
- **SHAP (Q67):** aditivo! Base $0{,}30 + 0{,}05 + 0{,}20 + 0{,}15 = \mathbf{0{,}70}$.
- **NLP e RAG (Q57, Q70):** **Extração de informação** identifica relações entre entidades + **sumarização** gera resumos. **RAG** (*Retrieval-Augmented Generation*) recupera trechos relevantes de documentos externos/privados para injetar no **contexto** da LLM sem precisar retreiná-la.
- **IA responsável (Q66):** *fairness-aware learning* (vieses), *robustness testing* (ataques adversariais), *data augmentation* + monitoramento contínuo, *differential privacy* (privacidade de dados sensíveis no treino).

### Visualização, Storytelling e Código Prático
| Necessidade analítica (Q59) | Gráfico recomendado |
| :--- | :--- |
| Distribuição de idades (grande amostra) | **Histograma** |
| Comparação de receitas mensais ao longo de 1 ano | **Gráfico de linhas** |
| Proporção de vendas por produto no trimestre | **Gráfico de pizza** *(poucas categorias)* |
| Correlação entre "horas de estudo" e "nota final" | **Gráfico de dispersão** |

- **Storytelling (Q63):** **lógica horizontal** = ler apenas os **títulos dos slides** em sequência já comunica a narrativa principal.
- **Dashboards interativos (Q61):** organizar em seções, usar barras empilhadas para produto/período, layout responsivo e filtros para *drill-down* regional.
- **Python `multiprocessing.Pool` (Q62):** `p.map(process_data, data)` passa **cada string individual** (iterando letras se não houver ajuste) e retorna uma **lista** de dicionários — é preciso **fundir/somar as contagens parciais** para obter o dicionário agregado final.
- **Git (Q65):** integrar branch `solvebugio` em `main`:
  ```bash
  git checkout main && git merge solvebugio && git push origin main
  ```
- **PyTorch (Q68):** camada oculta de 5 nós com ReLU:
  ```python
  oculta = nn.Sequential(nn.Linear(5, 5), nn.ReLU())
  ```
- **Pandas (Q69):** filtrar dívida > 10.000 e selecionar colunas `Nome` e `Dívida`:
  ```python
  clientes_df[clientes_df['Dívida'] > 10000][['Nome', 'Dívida']]
  ```

## Prova Discursiva / Prática

- **Não consta** prova discursiva nem prova prática no arquivo extraído (apenas o caderno da Prova Objetiva — Prova 8, Manhã).

## Pegadinhas e Pontos de Atenção

- **Transversais valem 20 pts (28,6% da prova!):** Cesgranrio mistura economia brasileira, meio ambiente, políticas públicas e BNDES — não é "atualidade genérica".
- **Q16 (DP vs CV) e Q38 (quartis):** clássicos de estatística Cesgranrio. Lembre: entre Q1 e Q3 estão **50%** dos dados (nunca 60%!), e para comparar dispersão entre variáveis em escalas diferentes use **CV**.
- **Q47 (juros compostos):** `9,9% × 2 = 19,8%` é a pegadinha de juros simples; no composto, `1,099² − 1 = 20,7801%` → equivalentes!
- **Q54 (z-score vs RobustScaler):** alternativa (E) descreve o *RobustScaler* (mediana/IQR); alternativa (A) descreve *decimal scaling*.
- **Q64 (leitura da matriz de confusão):** verifique sempre qual eixo é **Valor Real** e qual é **Resultado do Modelo** para não trocar Precision (0,82) por Recall (0,90)!
- **Q62 (Python Pool):** erro duplo comum — `Pool.map` retorna uma *lista* de resultados parciais que precisam de agregação (redução/fusão).
- **Q69 (Pandas):** atenção à sintaxe de aspas nos nomes das colunas (`['Nome', 'Dívida']`) e parênteses/colchetes no filtro booleano.
- **Lógica horizontal vs vertical:** horizontal = narrativa através dos **títulos** dos slides; não confunda com revisão por pares.

## Checklist de Revisão

- [ ] Revisar relatórios de GEE/SEEG, NDC/Acordo de Paris, SNUC (art. 41) e ONU-Habitat
- [ ] Revisar ciclo de políticas públicas, critérios de avaliação (efetividade vs eficiência), fiscal vs monetária e subsídios TCU
- [ ] Revisar produtos e atuação do BNDES (MPME, Exim Pós-embarque, Recursos Não Reembolsáveis)
- [ ] Revisar as 6 fases do CRISP-DM e os 5 estágios do TDSP
- [ ] Dominar Teorema de Bayes, CV, quartis, equivalência de juros compostos e integrais de área
- [ ] Revisar regressão log-log (elasticidades), endogeneidade (VI), séries temporais (Dickey-Fuller, cointegração) e VAR
- [ ] Revisar DW vs Data Lake, modelo relacional (PK/FK/NULL/metadados) e índices
- [ ] Revisar discretização, normalização z-score, feature engineering, CV e otimização Bayesiana/TPE
- [ ] Revisar métricas de regressão/classificação, matriz de confusão (Precision/Recall/F1) e SHAP
- [ ] Revisar DMBOK + LGPD (DPO), seleção de gráficos, dashboards e lógica horizontal
- [ ] Revisar tarefas de NLP, RAG e mitigação de riscos em IA (fairness, robustness, differential privacy)
- [ ] Treinar trechos curtos de Python (`multiprocessing`, Pandas), PyTorch (`nn.Sequential`) e Git (`checkout`/`merge`/`push`)
- [ ] Revisar concordância verbal, vírgula e coesão (Português) + conectivos/sufixos/referência (Inglês)
