# Material de Estudo — SEFAZ-BA (2022 • FGV)

> **Órgão:** Secretaria da Fazenda do Estado da Bahia (SEFAZ-BA)  
> **Cargo / Área:** Agente de Tributos Estaduais — **Tecnologia da Informação** *(espelho discursivo também inclui Admin./Finanças e Admin. Tributária no PDF anexo)*  
> **Banca:** FGV (Múltipla escolha A–E; 70 questões objetivas + 1 questão discursiva de 25 pts; 6h)  
> **Ano:** 2022  
> **Base de análise:** Prova objetiva e discursiva de TI (`02_prova_agente_tributos_ti.pdf`) + Espelhos das provas discursivas (`04_padrao_resposta_discursiva.pdf`).

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
| --- | --- | --- |
| Língua Portuguesa (Q1–Q7) | Argumentação subjetiva, tomada de posição do enunciador, falácias (círculo vicioso, silogismo inválido), tipos de descrição sensorial, preposição gramatical vs. nocional, inversão sintática/semântica | Média |
| Direito Constitucional (Q8–Q12) | Escusa de consciência (art. 5º, VIII), naturalização/cidadania e inelegibilidade/impedimentos (conscrito), competência privativa da União (Direito Civil/compra e venda), fiscalização de pesquisa genética, concubinato vs. união estável (pensão por morte — STF) | Média |
| Direito Administrativo (Q13–Q17) | LIA pós-14.230/2021 (benefício fiscal doloso — prazos de sanção), aposentadoria compulsória vs. cargo em comissão (STF), licitação em transporte público, precatórios em estatal exploradora de atividade econômica (STF), controle externo/Tribunal de Contas (CF art. 71) | Alta |
| Direito Tributário (Q18–Q22) | ICMS na base de CPRB, ICMS por dentro e exclusão do PIS/COFINS (STF); interpretação literal de isenção (CTN art. 111); não incidência de ICMS sobre água tratada; IPI (legalidade mitigada, exceção à anterioridade anual, sujeição à noventena); obrigação acessória autônoma, norma antielisão (CTN art. 116, p. único — STF) e *pecunia non olet* | Alta |
| Contabilidade Geral (Q23–Q27) | Ativo Imobilizado ambiental (CPC 27), aquisição a prazo vs. à vista (AVP/desconto — CPC 27), provisão vs. passivo contingente em obrigação solidária (CPC 25), AVP (CPC 12 — relevância), critérios de reconhecimento de receita (CPC 47) | Alta |
| Estatística (Q28–Q32) | Valor esperado (VA discreta), distribuição binomial (com reposição), normal padrão/mediana/$P(X>\mu)$, IC 95% para média ($\sigma$ conhecido), média e variância da média amostral ($\bar{X}$) | Alta |
| Igualdade Racial & Gênero (Q33–Q35) | Estatuto da Igualdade Racial (Lei 12.288/2010 — ações afirmativas), Lei Maria da Penha (manutenção do vínculo trabalhista por 6 meses), Lei de Tortura (Lei 9.455/1997 — perda do cargo e interdição pelo dobro da pena) | Média |
| Informática / TI Específica (Q36–Q55) | BD relacional (instância, modelo, abstração, otimizador de consultas, restrições semânticas); PMBOK 6ª ed. (portfólio, processos e métricas de qualidade); BPM e BPMN (4 categorias e símbolos); MPS.BR 2016 e CMMI (Nível 3 — Definido); engenharia de software e *pair programming*; portais B2B; COBIT 5 for Risk; *phishing*; OLAP; **Windows Server 2016 Standard (24 TB)**; **RHEL 8 (`localectl set-keymap us`)**; **SNMP** | Alta |
| Gestão Organizacional & Licitações (Q56–Q63) | Cultura organizacional (Schein — artefatos), estrutura matricial (dupla subordinação), Teoria dos Dois Fatores (Herzberg), qualidade (Seis Sigma — 3,4 DPMO), Lei 8.666 (margem de preferência), Lei 10.520 (pregão), Lei 14.133 (contratação semi-integrada — matriz de riscos), **Decreto Estadual BA 15.404/2014** (Plano de Aquisição TIC — 12 meses) | Alta |
| Raciocínio Lógico-Matemático (Q64–Q70) | Geometria (perímetro, área sombreada em retângulo), negação de quantificador universal ("todos"), invariância do desvio padrão (+4 em todos os dados), conjuntos/múltiplos (princípio da inclusão-exclusão), tabela numérica periódica, combinatória (indivíduos ou duplas) | Alta |

## Resumo Direcionado

### TI Específica — BD, Processos, Qualidade, Governança e Infra (Q36–Q55)
- **Bancos de Dados Relacionais:**
  - **Modelo de dados:** coleção de conceitos que descrevem a estrutura do BD e viabilizam abstração. *(Não confundir com **instância/estado** = dados presentes num instante; nem **abstração** = ocultação de detalhes de armazenamento.)*
  - **Otimizador de consultas:** rearranja/reordena operações, elimina redundâncias e escolhe algoritmos/índices.
  - **Restrições semânticas (de negócio):** não expressáveis diretamente no modelo relacional → impostas pela aplicação. *(Diferem das inerentes e explícitas/esquema.)*
- **PMBOK 6ª ed.:** **Portfólio** = projetos, programas, portfólios subsidiários e operações gerenciados em grupo para objetivos estratégicos. Qualidade tem 3 processos: **Planejar** o gerenciamento, **Gerenciar** a qualidade (executar atividades/políticas) e **Controlar** a qualidade (mensurar/verificar conformidade — *não existe "Padronizar" ou "Certificar" qualidade!*). Métricas incluem índice de falhas e inatividade total por mês.
- **BPM e BPMN:**
  - Ciclo de vida (4 fases): projeto & análise → configuração → execução → **avaliação** (analisa histórico e identifica problemas para remodelagem).
  - **4 categorias notacionais BPMN:** *flow objects* (eventos, atividades, gateways), *connecting objects*, *swimlanes* (*pools/lanes*) e *artifacts*.
  - Símbolos: **gateway** = losango; **evento** = círculo; **mensagem** = envelope.
- **Qualidade de Software & Ágil:**
  - **MPS.BR (Guia 2016) — 5 componentes:** `MR-MPS-SW`, `MR-MPS-SV`, `MR-MPS-RH` *(atenção: na época era MR-MPS-SW, MR-MPS-SV, MA-MPS, MN-MPS e guia de implementação — conferir sigla exata da questão: a opção correta é a que traz `MR-MPS-SW`, `MR-MPS-SV`, `MR-MPS-RH`, `MA-MPS`, `MN-MPS`!)*
  - **CMMI — 5 níveis de maturidade:** 1 Inicial → 2 Gerenciado → **3 Definido** (processos bem definidos, documentados, compreendidos e integrados em processos-padrão) → 4 Quantitativamente Gerenciado → 5 Em Otimização.
  - **Atividades fundamentais:** especificação (o quê/restrições), desenvolvimento (produzir conforme especificação), validação (atende às necessidades do cliente) e **evolução** (adaptar a mudanças — a Q47 trocou validação por evolução!).
  - ***Pair programming*:** prática ágil colaborativa (um digita/*driver*, outro revisa/*navigator*).
- **Portais B2B, Governança, Segurança & OLAP:**
  - **B2B:** parceiros/distribuidores/fornecedores (**SCM/CRM**), novas oportunidades — venda direta ao consumidor final é **B2C**.
  - **COBIT 5 for Risk — 6 etapas:** coletar dados → analisar risco → manter perfil de risco → articular risco → definir portfólio de ações → responder ao risco.
  - **Phishing:** fraude com pretextos falsos via e-mail/sites falsos para capturar dados sensíveis. *(Pharming = envenenamento DNS; IP spoofing = falsificar IP.)*
  - **OLAP:** vantagem extrema vs. SGBDr diminuiu com *appliances*, *in-memory* e colunares; oferece análise multidimensional mais rica que SQL puro; **esquema estrela em banco orientado a grafos NÃO** é padrão para cubos OLAP.
- **Infraestrutura & Sistemas:**
  - **Windows Server 2016 Standard (x64):** limite máximo de memória física = **24 TB**.
  - **Red Hat Enterprise Linux 8 (layout de teclado via CLI):**
    ```bash
    localectl set-keymap us
    ```
  - **SNMP:** protocolo de camada de aplicação para gerência (gerente → agentes) em redes heterogêneas.

### Gestão Organizacional, Contratações e Legislação Estadual (Q56–Q63)
- **Cultura Organizacional (Schein):** 3 níveis — **artefatos** (visíveis: vestuário, rituais, mobiliário), valores compartilhados e pressupostos básicos.
- **Estrutura Matricial:** desvantagem clássica = **dupla subordinação** (funcional + projeto), gerando dificuldade de coordenação.
- **Herzberg (Teoria dos Dois Fatores):** fatores **higiênicos** (salário) previnem insatisfação; fatores **motivacionais** (cursos, metas desafiadoras, responsabilidade) geram motivação.
- **Seis Sigma:** meta máxima de **3,4 defeitos por milhão** de oportunidades (DPMO).
- **Licitações & TIC na Bahia:**
  - **Lei 14.133/2021 (contratação semi-integrada):** edital prevê **matriz de alocação de riscos** obrigatória (contratado elabora projeto executivo; Administração já entrega projeto básico — diferente da integrada!).
  - **Decreto Estadual BA 15.404/2014:** **Plano de Aquisição** de TIC programa contratações e aquisições para **12 meses**.
  - **Lei 10.520/2002 (pregão):** inversão de fases (proposta antes de habilitação), sem garantia de proposta. *(Obs.: hoje substituída pela Lei 14.133/2021.)*

### Estatística e Raciocínio Lógico-Matemático (Q28–Q32, Q64–Q70)
- **Esperança discreta:** $E[X] = \sum x \cdot p(x) = 1(0{,}1)+3(0{,}2)+5(0{,}3)+10(0{,}4) = \mathbf{6{,}2}$.
- **Binomial ($n=4, p=10/20=0{,}5$):** $P(X=2) = \binom{4}{2}(0{,}5)^4 = 6/16 = \mathbf{0{,}375}$.
- **Normal:** $Z=(X-\mu)/\sigma \sim N(0,1)$; **mediana = média** ($M=\mu$, não $>$); $P(X>\mu)=0{,}5$.
- **IC 95% ($\sigma$ conhecido):** $\bar{x} \pm 1{,}96 \frac{\sigma}{\sqrt{n}}$.
- **Média amostral ($n=4$):** $E[\bar{X}]=\mu$ e $\text{Var}(\bar{X})=\sigma^2/4$.
- **RLM:**
  - **Negação de "Todos os A são B":** "Pelo menos um A não é B" (nunca "nenhum A é B").
  - **Desvio padrão por translação:** somar constante $c$ a todos os elementos **não altera** o desvio padrão ($D_2 = D_1$).
  - **4 pessoas (individual ou dupla):** 1+1+1+1 (1 modo) + dupla+1+1 ($\binom{4}{2}=6$) + 2 duplas ($\frac{1}{2}\binom{4}{2}=3$) = **10 modos**.

### Direito Público, Tributário, Contabilidade e Leis Especiais (Q8–Q27, Q33–Q35)
- **Constitucional:** Escusa de consciência por convicção filosófica/política exige **prestação alternativa fixada em lei** (art. 5º, VIII). Conscrito no serviço militar obrigatório é inalistável/inelegível. Direito Civil (contratos de compra e venda) = competência **privativa da União**. Concubinato concomitante ao casamento **não** gera divisão de pensão por morte (STF Tema 529).
- **Administrativo:** LIA pós-14.230: concessão dolosa de benefício fiscal sem formalidades legais deixou de ser art. 10-A autônomo (revogado), enquadrando-se em **art. 10, VII** (lesão ao erário — suspensão de direitos políticos e proibição de contratar/receber benefício por até **12 anos**; já no **art. 11/art. 12, III** a proibição de contratar é até **4 anos** — conferir redação vigente da Lei 14.230/2021!). Aposentadoria compulsória (75 anos) **não** se aplica a cargo exclusivamente em comissão (STF). Empresa pública exploradora de atividade econômica sem monopólio **não** goza de precatórios (STF). CF art. 71, III: TC aprecia legalidade de admissões (exceto comissão) e aposentadorias/reformas/pensões.
- **Tributário:** ICMS **compõe** base da CPRB e sua própria base ("por dentro"), mas **não compõe** base de PIS/COFINS (STF Tema 69). Isenção (CTN art. 111) = **interpretação literal**. Água tratada canalizada = **não incide ICMS** (entendimento do STF). **IPI:** decreto pode alterar alíquota (limites legais), exceção à anterioridade anual, **sujeito à noventena**. Obrigação acessória é autônoma; art. 116, p. único CTN é constitucional (ADI 2446); atividades ilícitas **podem** ser tributadas (*pecunia non olet* — CTN art. 118).
- **Contabilidade Geral:** Filtro ambiental obrigatório para continuidade = **Ativo Imobilizado** (gera condições para benefícios futuros — CPC 27). Imobilizado adquirido à vista por R$ 28.000 (preço a prazo R$ 30.000) → **D-Computadores 28.000 / C-Caixa 28.000**. Obrigação conjunta e solidária (50%/50%, perda provável total R$ 40.000) → **Provisão R$ 20.000 + Passivo contingente R$ 20.000** (CPC 25). **AVP (CPC 12):** contas de longo prazo e curto prazo **apenas se efeito relevante**. **CPC 47:** receita exige **provável recebimento** da contraprestação.
- **Leis Especiais:** **Lei 12.288/2010:** ações afirmativas visam igualdade material e admitem participação também da **iniciativa privada**. **Lei Maria da Penha:** juiz assegura manutenção do vínculo trabalhista por até **6 meses**. **Lei 9.455/1997 (Tortura):** perda do cargo + interdição pelo **dobro do prazo da pena**.

## Prova Discursiva / Prática

### Tecnologia da Informação — Questão 01 (25,00 pts; máx. 25 linhas)
- **Tema:** Arquitetura de **Data Warehouse (Kimball)**, modelagem multidimensional e processamento **OLAP**.
- **Comandos exigidos e pontuação exata do Espelho FGV:**
  1. **A1 (2,50 pts):** Identificar arquiteturas **Top-Down** (Inmon) e **Bottom-Up** (Kimball).
  2. **A2 (2,50 pts):** Caracterizar a arquitetura de Kimball como **Bottom-Up** (começa pelos *data marts* dimensionais conformados).
  3. **A3 (2,50 pts):** Explicar a necessidade de ferramentas **ETL** (*staging*, extração, limpeza/transformação e carga).
  4. **A4 (5,00 pts):** Apresentar o **modelo estrela (*star schema*)** e citar que é utilizado nessa arquitetura.
  5. **B1 (5,00 pts):** Apresentar e diferenciar os modelos **Estrela (*star schema*)** e **Floco de Neve (*snowflake schema*)**.
  6. **B2 (2,50 pts):** Descrever características dos modelos (tabelas fato/dimensão, chaves, desnormalização vs. normalização).
  7. **C (5,00 pts):** Apresentar ao menos **três características** do processamento **OLAP** (multidimensionalidade, *drill-down/roll-up/slice/dice*, consultas analíticas rápidas, suporte à decisão, *MOLAP/ROLAP/HOLAP*).

*(Nota: o PDF de espelhos contém também os baremas de Administração/Finanças — renúncia de receitas — e Administração Tributária — DIFAL ICMS Simples Nacional/CONSEF, referentes a outras especialidades do mesmo edital.)*

## Pegadinhas e Pontos de Atenção

- **FGV adora "definições trocadas" em listas I/II/III:** Trocou *instância* com *abstração* (Q36); trocou *validação* com *evolução* (Q47); inventou *"Padronizar a Qualidade"* no PMBOK (Q40/Q41); pôs *venda direta ao consumidor* (B2C) em portal B2B (Q49); pôs *grafo* como base de OLAP (Q52).
- **Decoreba pontual de infra/estadual na FGV:** Memória máxima do Windows Server 2016 Standard (**24 TB**), comando exato do RHEL 8 (`localectl set-keymap us`) e prazo do Plano de Aquisição do **Dec. BA 15.404/2014 (12 meses)**.
- **Jurisprudência STF quente em Tributário/Admin.:** ICMS em PIS/COFINS vs. CPRB vs. por dentro; precatórios em estatais competitivas; aposentadoria compulsória em cargo comissionado; concubinato simultâneo; art. 116, p. único do CTN.
- **Discursiva FGV cobra palavras-chave literais do espelho:** Não bastava explicar Kimball — o espelho pontuava separadamente citar **Top-Down vs. Bottom-Up**, **ETL**, **Estrela** e **Floco de Neve**, mais **3 características de OLAP**.
- **CPC 25 em obrigação solidária:** A metade que não é própria obrigação provável não some — vira **passivo contingente** divulgado em nota!

## Checklist de Revisão

- [ ] Diferenciar **instância**, **modelo de dados**, **abstração**, otimizador de consultas e restrições semânticas em BD
- [ ] Revisar PMBOK 6ª ed. (portfólio, 3 processos de qualidade), BPM (4 fases) e BPMN (4 categorias + símbolos)
- [ ] Revisar CMMI (5 níveis), MPS.BR, *pair programming*, COBIT 5 for Risk (6 etapas) e B2B vs. B2C
- [ ] Fixar `localectl set-keymap us` (RHEL 8), Windows Server 2016 Std (24 TB), SNMP e *phishing* vs. *pharming*
- [ ] Revisar **Decreto Estadual BA 15.404/2014** (Plano de Aquisição = 12 meses) e contratação semi-integrada (Lei 14.133)
- [ ] Revisar Schein (artefatos), estrutura matricial (dupla subordinação), Herzberg e Seis Sigma (3,4 DPMO)
- [ ] Revisar CPC 27 (imobilizado ambiental, valor à vista), CPC 25 (solidária), CPC 12 (AVP) e CPC 47 (receita)
- [ ] Revisar ICMS (STF), IPI (noventena), CTN arts. 111/116/118, LIA pós-14.230, Lei 12.288 e Lei 9.455/1997
- [ ] Praticar Estatística (esperança, binomial, normal, IC 95%, $\text{Var}(\bar{X})$) e RLM (negação de "todos", $\sigma$ invariante a translação)
- [ ] Revisar estrutura do espelho discursivo: **Inmon (Top-Down) vs. Kimball (Bottom-Up)**, ETL, Star vs. Snowflake e 3+ características OLAP
