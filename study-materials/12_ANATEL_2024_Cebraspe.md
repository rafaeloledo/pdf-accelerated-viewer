# Material de Estudo — ANATEL (2024 • Cebraspe)

> **Órgão:** Agência Nacional de Telecomunicações (ANATEL)  
> **Cargo / Especialidade:** Especialista em Regulação de Serviços Públicos de Telecomunicações — **Cargo 2: Ciências de Dados**  
> **Banca:** Cebraspe (Certo/Errado; 120 itens — 50 Básicos + 70 Específicos)  
> **Ano:** 2024 (aplicação: 15/09/2024)  
> **Base de análise:** Provas objetivas (Básicos + Específicos Cargo 2), Prova Discursiva (Q1 e Q2) e Padrão de Resposta Definitivo.

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
| --- | --- | --- |
| Língua Portuguesa & Língua Inglesa | Textos sobre plataformas digitais (DSA/DMA, MCI, LGPD, PL 2.768/2022) e economia da atenção; reescrita, pontuação, coesão, crase; inglês (*digital divide*, conectividade rural, vocabulário: *leveraged*, *makeshift*) | Média |
| Regulação, Telecomunicações & Dir. Admin./Const. | Teoria econômica da regulação, agências reguladoras (autonomia, atos normativos, Conselho Consultivo/Diretor), regulação responsiva, AIR vs. ARR, proporcionalidade, LGT (Lei 9.472/1997 — SVA), Lei 9.784/1999, concessões (reversão, reajuste), LAI, CF/88 (nacionalidade, sigilo, tratados DH, estado de defesa, ordem econômica/social) | Alta |
| Probabilidade & Inferência Estatística | Densidade condicional, exponencial, esperança condicional, independência, MLE (distribuição geométrica/discreta), propriedades de estimadores (vício, consistência, erro-padrão, EQM, normal padrão) | Alta |
| Bancos de Dados, SQL & Data Warehouse | NoSQL (documentos vs. chave-valor, orientado a colunas), SQL (`EXISTS`, `GROUP BY`, `ORDER BY`, *triggers* DML), índices físicos vs. lógicos, DW/modelagem dimensional (fato, dimensão, *surrogate key*, grão, *star* vs. *snowflake*, índices de junção) | Alta |
| Visualização, Qualidade, Governança & LGPD | Dashboards (seções implícitas, equilíbrio assimétrico), mapas temáticos, hierarquia de atributos, dados de referência (*master/reference data*), LGPD (retenção, responsabilização/prestação de contas, dados sensíveis — convicção religiosa) | Alta |
| Machine Learning & Avaliação de Modelos | Naive Bayes, Random Forest (hiperparâmetros), KNN, Deep Learning, SVM (hiperplano/margem máxima), agrupamento hierárquico, acurácia vs. desbalanceamento, matriz de confusão multiclasse, revocação (*recall*), curva ROC | Alta |
| Redução de Dimensionalidade & PLN | Autoencoder (espaço latente), PCA (normalização prévia), Word2Vec (*embeddings*), similaridade de cosseno, lematização (*POS tagging*), *under-stemming* vs. *over-stemming* | Alta |
| Big Data, Arquitetura & Fluxo de Dados | Pipelines, ruído vs. *overfitting*, coleta explícita/implícita, Hadoop/YARN vs. HDFS, SaaS, escalabilidade horizontal/vertical, *data lake*, *data mart*, ETL vs. ELT, ROLAP/MOLAP/HOLAP, *streaming*, Elasticsearch (*shards*), MapReduce | Alta |

## Resumo Direcionado

### Regulação, LGT e Direito Público (Conhecimentos Básicos)
- **Economia e Boas Práticas Regulatórias:** Monopólio → regulação (ex.: preço) busca evitar lucros extraordinários. **Regulação responsiva** combina persuasão e sanção proporcional (pirâmide regulatória), não sendo puramente punitiva. **AIR** (*ex-ante*) avalia impactos **antes** da intervenção; **ARR** (*ex-post*) avalia se a intervenção **adotada/alterada** atingiu os objetivos. **Proporcionalidade na ARR** = calibrar recursos, esforços e tempo à relevância/complexidade da norma.
- **Agências Reguladoras:** Autarquias sob regime especial com independência administrativa, autonomia financeira, ausência de subordinação hierárquica, mandato fixo e estabilidade de dirigentes. **Não** se subordinam aos ministérios em matéria regulatória (apenas vinculação/supervisão). Podem editar **resoluções** e regimento interno — **não** *decreto regulamentar* (privativo do Chefe do Executivo).
- **LGT (Lei 9.472/1997):** **Serviço de Valor Adicionado (SVA)** **não** constitui serviço de telecomunicações (art. 61); seu provedor é usuário do serviço de suporte. Usuário tem direito à livre escolha e inviolabilidade/segredo da comunicação. **Conselho Consultivo** = participação institucionalizada da sociedade (com representantes das prestadoras, usuários, Executivo/Legislativo etc.). Órgão diretivo é o **Conselho Diretor** (presidente + 4 conselheiros, decisões por maioria absoluta).
- **Direito Administrativo e Constitucional:** Lei 9.784/1999: ônus da prova cabe ao interessado, podendo ser recusadas provas ilícitas/impertinentes/desnecessárias. **LAI:** aplica-se a entidades privadas recebedoras de recursos públicos, restrita à parcela recebida. **Reversão de bens** visa garantir a continuidade do serviço público (não indenizar a Administração). **CF/88:** tratado de DH equivalente a emenda exige votação **em cada Casa do Congresso** em 2 turnos por 3/5 (não sessão unicameral / 2/3). Perda de nacionalidade por pedido expresso admite **reaquisição** (EC 131/2023). Estado de defesa admite restrição a sigilo de correspondência e comunicação telegráfica/telefônica. Ordem **econômica** (não social) funda-se na valorização do trabalho e livre iniciativa (art. 170).
- **Inglês técnico (pontos-chave dos textos):** *digital divide* = desigualdades socioeconômicas de acesso/uso/impacto das TICs; *leveraged* ≈ *took advantage of*; *makeshift* = improvisado (não obsoleto).

### Probabilidade, Máxima Verossimilhança e Inferência
- **Distribuição condicional & Independência:** Se $f_{X|Y}(x|y)$ depende de $y$, $X$ e $Y$ **não são independentes**. Para variáveis contínuas, $P(X = 1) = P(Y = 10) = 0$ (verdadeiro!). Se $X|Y=y \sim \text{Exp}(\text{taxa}=y)$, então $E[X|Y=5] = 1/5$ (não $5$).
- **Máxima Verossimilhança (MLE) — propriedade da invariância:** Se $\hat{\theta}$ é o EMV de $\theta$, então $g(\hat{\theta})$ é o EMV de $g(\theta)$. Para amostra geométrica/discreta $P(X=k)=p(1-p)^k$ ($k \ge 0$), o EMV da probabilidade é $\hat{p} = \frac{1}{1+\bar{x}}$ e o da variância é função de $\hat{p}$ (não necessariamente a variância amostral $S^2$). Atenção à amostra $\{2,3,1,0,2\}$ ($\sum x = 8$, $n=5$, $\bar{x}=1{,}6$): $\hat{p} = 1/(1+1{,}6) \approx 0{,}385$ (ou $p(1-p)^{x-1}$ conforme parametrização do enunciado — sempre derive a log-verossimilhança!).
- **Estimadores:**
  - **Assintoticamente não viciado:** $\lim_{n\to\infty} E[\hat{\theta}_n] = \theta$.
  - **Consistente:** viés $\to 0$ e $\text{Var}(\hat{\theta}_n) \to 0$ quando $n\to\infty$.
  - **Erro-padrão:** $\text{EP}(\hat{\theta}) = \sqrt{\text{Var}(\hat{\theta})}$.
  - **EQM:** $\text{EQM}(\hat{\theta}) = \text{Var}(\hat{\theta}) + [\text{Viés}(\hat{\theta})]^2$.

### Banco de Dados, SQL e Data Warehouse
- **NoSQL:** JSON aninhado (`{nome_orgao: "ANATEL", endereco: {...}}`) exemplifica banco orientado a **documentos** (não relacional chave-valor). Bancos **orientados a colunas** agrupam dados em famílias de colunas (*column families*).
- **SQL & Triggers:** `EXISTS` em subconsulta correlacionada testa existência sem duplicar linhas do cliente:
  ```sql
  SELECT COUNT(c.id), c.idade
  FROM cliente c
  WHERE c.idade > 18
    AND EXISTS (
      SELECT 1 FROM transacao t
      WHERE t.cliente_id = c.id AND t.valor > 1000
    )
  GROUP BY c.idade ORDER BY c.idade DESC;
  ```
  *Triggers* podem ser disparados por DML (`INSERT/UPDATE/DELETE`) e, em vários SGBDs, também por eventos **DDL** ou *logon* (não *exclusivamente* DML). Índices **não** são obrigatoriamente armazenados fisicamente na ordem lógica (exceto *clustered index*).
- **Data Warehouse / Modelagem Dimensional:**
  - **Tabela de fatos** contém métricas numéricas + **chaves estrangeiras** para dimensões; **tabela de dimensões** descreve entidades de negócio com atributos textuais e **chave substituta (*surrogate key*)** como PK.
  - **Granularidade** é definida pelo nível de detalhe das dimensões representadas na linha da fato.
  - Desnormalizar *snowflake* → tabela única/*star* gera redundância e maior armazenamento, mas reduz *joins*.
  - **Índices de junção (*join indexes*)** aceleram consultas pré-associando linhas de fato a dimensões.

### Governança, Visualização e LGPD
- **LGPD (Lei 13.709/2018):**
  - Princípio da **responsabilização e prestação de contas (*accountability*)**: demonstrar medidas eficazes e sua eficácia.
  - **Retenção:** não existe prazo fixo universal de "5 anos" — dados devem ser eliminados após término do tratamento, salvo hipóteses legais do art. 16.
  - **Dados sensíveis** (ex.: convicção religiosa): consentimento específico e destacado **é apenas uma** das bases legais do art. 11 (existem hipóteses *sem* consentimento: obrigação legal, tutela da saúde, políticas públicas etc.).
- **Visualização & Dados Mestres:** Equilíbrio **assimétrico** usa pesos visuais diferentes (tamanhos/posições) que se compensam (não "uniformes"). Mapas temáticos (polígonos) e hierarquias de atributos otimizam *drill-down/roll-up*. **Dado de referência** vs. **dado mestre**: clientes são tipicamente **dados mestres (*master data*)**; códigos/domínios padronizados (UF, moeda, CEP) são **dados de referência**.

### Machine Learning, PLN e Avaliação de Modelos
- **Algoritmos:**
  - **Naive Bayes:** supervisionado, baseado no Teorema de Bayes (não é aprendizagem por reforço!); amplamente usado em **classificação textual** (*spam*, sentimento).
  - **Random Forest:** *ensemble* de **múltiplas árvores** (não única árvore!); hiperparâmetros incluem número de árvores, tamanho do nó/folha e número de preditores amostrados.
  - **KNN:** supervisionado não paramétrico, usado para **classificação e regressão**.
  - **Deep Learning:** redes neurais profundas — atua em dados não estruturados, supervisionados ou não.
  - **SVM:** supervisionado (classificação e regressão), busca hiperplano que **maximiza a margem** entre vetores de suporte das classes (não apenas "dois pontos mais próximos").
  - **Agrupamento hierárquico:** gera estrutura em árvore binária (**dendrograma**) baseada em proximidade.
- **Métricas de Avaliação:**
  - **Acurácia** é adequada quando classes são **balanceadas**.
  - **Matriz de confusão multiclasse:** dimensão **$k \times k$** (não fixa $2 \times 2$!); diagonal principal = acertos.
  - **Revocação (*recall*/sensibilidade):** alta revocação maximiza detecção de positivos (reduz FN), aceitando mais FP.
  - **Curva ROC:** quanto mais próxima do canto superior **ESQUERDO** (TPR=1, FPR=0), melhor (não direito!).
- **Redução de Dimensionalidade & PLN:**
  - **Autoencoder:** tamanho do **espaço latente** define a compressão.
  - **PCA:** requer **padronização/normalização** prévia para evitar viés por escala/variância.
  - **Word2Vec:** vetores densos de baixa dimensão; **similaridade de cosseno** cresce quando o ângulo diminui (vetores mais próximos → valor mais perto de 1).
  - **Lematização** costuma usar ***POS tagging*** para diferenciar classe gramatical e chegar ao *lemma* correto.
  - **Over-stemming** = palavras distintas reduzidas ao mesmo radical (perda semântica); **under-stemming** = palavras correlatas que não chegam ao mesmo radical.

### Big Data e Arquitetura de Dados
- **Hadoop:** **YARN** é gerenciador de recursos/agendador; sistema de arquivos distribuído é o **HDFS**.
- **Cloud & Escala:** **SaaS** = provedor gerencia aplicação e dados. **Escala horizontal** = adicionar nós; **vertical** = mais CPU/memória no nó.
- **Armazenamento & OLAP:** **Data lake** armazena dados brutos (deve ter **governança** para não virar *data swamp*). **Data mart** = subconjunto departamental do DW. **ROLAP** = relacional; **MOLAP** = multidimensional; **HOLAP** = **híbrido** (não puramente multidimensional).
- **Fluxos & Ferramentas:** **Streaming processing** atende eventos contínuos em tempo real (IoT, logs, fraudes — **não** só áudio/vídeo). **Elasticsearch** divide índices em *shards* (fragmentos) distribuídos entre nós. **MapReduce** reduz/agrega dados na saída (*Reduce* não mantém necessariamente o mesmo volume da entrada).

## Prova Discursiva / Prática

### Questão 1 — ETL vs. ELT (20,00 pts: 19,00 conteúdo + 1,00 apresentação; máx. 30 linhas)
- **Itens exigidos:** (1) etapas de ambas (7 pts); (2) 1 exemplo da letra **T** (1 pt); (3) 3 diferenças (6 pts); (4) 3 situações em que ETL é mais indicado que ELT (5 pts).
- **Padrão de Resposta Definitivo:**
  - *Etapas:* **Extração** (dados estruturados, semi ou não estruturados de BD, SaaS, IoT, arquivos); **Transformação** (2ª no ETL / 3ª no ELT — ex.: mudar tipos/formatos, remover inconsistências ou duplicatas); **Carga** (destino final pronto para BI no ETL; carga bruta e transformação no destino no ELT).
  - *Diferenças (cite 3):* local de transformação (servidor secundário vs. DW/nuvem de destino), compatibilidade (estruturados vs. todos os formatos), velocidade (ELT paraleliza em nuvem), custos (ETL exige modelagem/infra prévia), segurança/PII (mascaramento customizado no ETL vs. controle granular/MFA nativo no ELT).
  - *Quando ETL é melhor (cite 3):* bancos legados/terceiros com formato fixo; experimentação de fontes ocultas; análises complexas híbridas (ETL + ELT); aplicações de **IoT** (fluxos de sensores).

### Questão 2 — IMT-2030 (6G) e Conectividade Significativa (10,00 pts: 9,50 conteúdo + 0,50 apresentação; máx. 15 linhas)
- **Itens exigidos:** (1) o que garantir além do acesso às redes para conectividade universal e significativa (4 pts); (2) uma capacidade IMT que contribui para conectividade ubíqua e como (3 pts); (3) uma tecnologia emergente/habilitadora IMT-2030 (ITU-R M.2516-0) e como contribui (2,5 pts).
- **Padrão de Resposta Definitivo:**
  - *Conectividade significativa (NIC.br/ITU — citar ≥4 para nota máxima):* qualidade de conexão, disponibilidade de dispositivos adequados, habilidades digitais, segurança online e custo acessível.
  - *Capacidade:* conectividade ubíqua — banda larga acessível e cobertura ampliada (áreas pouco povoadas/rurais).
  - *Tecnologias (exemplos aceitos):* *AI-native air interface/RAN*, *integrated sensing and communication*, redes não terrestres (NTN), comunicações THz, *RAN slicing*, *digital twin network*, *in-band full duplex*, eficiência energética, compartilhamento de infraestrutura RAN.

## Pegadinhas e Pontos de Atenção

- **Inversões geométricas/visuais:** Curva ROC próxima do canto superior **direito** (errado — é **esquerdo**!); matriz de confusão multiclasse $2\times2$ (errado — é $k\times k$).
- **Troca de conceitos irmãos:** **YARN** vs. **HDFS**; **AIR** (*ex-ante*) vs. **ARR** (*ex-post*); **Over-stemming** vs. **Under-stemming**; **Dado de referência** vs. **Dado mestre**; **PK/FK invertidas** entre fato e dimensão; **Naive Bayes** descrito como reforço; **HOLAP** como só multidimensional.
- **Erros sutis em SQL/NoSQL:** Exemplo JSON classificado como "banco relacional chave-valor"; *trigger* como "exclusivamente DML"; índice sempre ordenado fisicamente.
- **Armadilhas da LGPD:** "Retenção obrigatória de 5 anos" e "sensível só pode com consentimento" — ambos errados (arts. 11 e 16).
- **Direito e LGT:** Dizer que SVA é serviço de telecom (não é!), que agência edita decreto regulamentar (não pode!), que conselho administrativo existe na ANATEL (é Conselho **Diretor**) ou que tratado de DH é votado em sessão unicameral.
- **Cálculo de estimadores:** Cebraspe cobra *fórmula + definição exata* (viés assintótico, consistência, EQM, MLE e densidade condicional). Não pule as contas de $\text{Var}$ e $E$.

## Checklist de Revisão

- [ ] Revisar diferença entre AIR e ARR, regulação responsiva e LGT (SVA, Conselho Diretor vs. Consultivo)
- [ ] Memorizar regras de tratados de DH, sigilo, estado de defesa e EC 131/2023 (nacionalidade) na CF/88
- [ ] Praticar MLE em distribuições discretas/contínuas, invariância e propriedades (assintoticamente não viciado, consistente, EP, EQM)
- [ ] Revisar modelagem dimensional (fato, dimensão, *surrogate key*, grão, *star* vs. *snowflake*, *join indexes*)
- [ ] Revisar SQL (`EXISTS`, `GROUP BY`, *triggers*) e tipos de NoSQL (documentos vs. colunas vs. chave-valor)
- [ ] Distinguir dado mestre vs. dado de referência e revisar arts. 6º (accountability), 11 (sensíveis) e 16 (eliminação) da LGPD
- [ ] Revisar algoritmos: Naive Bayes, Random Forest, KNN, SVM, clustering hierárquico, Autoencoder, PCA (normalização)
- [ ] Fixar métricas: acurácia, matriz $k\times k$, revocação (*recall*), curva ROC (canto superior esquerdo)
- [ ] Revisar PLN: Word2Vec, similaridade de cosseno, lematização (*POS tagging*), *over-stemming* vs. *under-stemming*
- [ ] Revisar Big Data: HDFS vs. YARN, ROLAP/MOLAP/HOLAP, *data lake/mart*, Elasticsearch, MapReduce, *streaming*
- [ ] Treinar discursiva comparando ETL vs. ELT (etapas, 3 diferenças, 3 usos de ETL) e IMT-2030/conectividade significativa
