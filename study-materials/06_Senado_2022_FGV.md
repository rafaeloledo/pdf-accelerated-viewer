# Material de Estudo — Senado Federal (2022 • FGV)

> **Cargo/Áreas:** Analista Legislativo — Informática Legislativa: Análise de Sistemas (E1CNS09) e Análise de Suporte de Sistemas (E1CNS10)  
> **Banca:** FGV  
> **Ano:** 2022 (Edital 1)  
> **Base de análise:** `02_prova_analise_sistemas_tipo1.pdf` (70 objetivas + 2 discursivas) e `03_prova_suporte_sistemas_tipo1.pdf` (70 objetivas + 2 discursivas)

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões | Prioridade |
|---|---|---|
| Língua Portuguesa (comum) | Tipologia textual (narrativa, descritiva, expositiva, argumentativa, injuntiva), nominalização/coesão, argumentação e contra-argumento, objetividade, processos explicativos (perífrase, exemplificação, etimologia), função fática, Naturalismo | Média |
| Raciocínio Lógico-Matemático (comum) | Matrizes/equilíbrio de fluxos, probabilidade/valor esperado (jogo honesto), probabilidade condicional/caminhos em tabuleiro, porcentagem/votos válidos, negação lógica de quantificadores, geometria (área/composição), princípio da inclusão-exclusão (múltiplos de 3 ou 7) | Média |
| Língua Inglesa (comum) | Interpretação textual e vocabulário em contexto (`tackling`, `skills mismatch`, `stunting`, `despite`/`notwithstanding`, `harbor`), tirinha (humor/ironia) | Baixa |
| Direito Constitucional (comum) | Controle concentrado (ADI, ADC, ADPF), Ação Popular e cidadania, intervenção estadual em municípios, acumulação de vereança com cargo efetivo, sabatina do Senado (rol não exaustivo), acreditação de embaixador, proposta orçamentária do Judiciário | Alta |
| Direito Administrativo (comum) | Responsabilidade civil objetiva e culpa concorrente, controle externo (CN + TCU), atributos do ato (exigibilidade × autoexecutoriedade), improbidade administrativa (Lei nº 8.429/1992 alterada), supervisão ministerial (IPHAN), conversão de suspensão em multa (Lei nº 8.112/1990), LAI (Lei nº 12.527/2011), inexigibilidade (Lei nº 14.133/2021), reclamação por súmula vinculante (Lei nº 9.784/1999) | Alta |
| Governança e Gestão de TI (comum) | PMBOK (valor tangível de negócio, liderança × gerenciamento), ITIL v3 (Planejamento e Suporte da Transição, Gerenciamento de Problemas, entradas da Melhoria Contínua), nuvem (PaaS), TDD | Alta |
| Banco de Dados (comum + Análise + Discursivas) | Normalização (1FN→2FN→3FN, tabela `PUBSTREAM`), Álgebra Relacional (`Π`, `∪`, `∩`, `×`, `⋈`), Oracle (`GRANT ... WITH GRANT OPTION`, views, hint `DRIVING_SITE`, particionamento), SQL Server (particionamento `RANGE LEFT`/`RANGE RIGHT`, `CXPACKET`, `MaxDOP`, `Cost Threshold for Parallelism`), concorrência (`Strict 2PL`, *deadlock*) | Muito Alta |
| Engenharia e Arquitetura de Software (Análise) | Scrum (burndown/burnup), SOLID (SRP), balanceamento de carga (resposta ponderada), UML (diagramas estruturais), GitFlow, REST (idempotência: `PUT`, `DELETE`), Angular (`ng-untouched`, `ng-dirty`, `ng-pristine`, `ng-touched`), Kubernetes (`Node affinity`) | Alta |
| Redes, Infraestrutura e Linux (Suporte + Análise) | Proxy reverso × balanceador L4, IPv4/IPv6 e VPN sem NAT, DNS `SRV`, OSPF (grafo/menor caminho), VLANs (IEEE 802.1q), QoS (latência × *jitter*), Wi-Fi 6 (`802.11ax`, OFDMA, TWT, BSS Color, MU-MIMO), SNMPv3 (`msgFlags`), Nginx (CORS), Shell script Linux | Muito Alta |
| Segurança da Informação e Legislação Digital (comum + Análise + Suporte) | SAML v2 (declarações de autenticação), CIS Controls v8 (3.1 — Dados/Identificar/IG1-IG3), NIST CSF v1.1 (`PR.AC-4`, `PR.PT-2/4`, `RS.CO-1`, `PR.AT-1`), CASB + PAM + SSO/MFA, análise de log FortiGate/IPS, ataques à criptografia (*ciphertext-only*, *known-plaintext*, *chosen-plaintext*, *chosen-ciphertext*), Marco Civil (neutralidade), LGPD (qualidade dos dados), direito ao esquecimento, direito de resposta | Muito Alta |

## Resumo Direcionado

### Banco de Dados — Modelagem, SQL Server e Oracle

| Tema | Ponto-chave cobrado na prova |
|---|---|
| Normalização (`PUBSTREAM`, PK `UsrID + FilmeID`) | **1FN → 2FN:** remover dependências parciais (`UsrID → UsrNome`, `FilmeID → FilmeNome`), mantendo `(UsrID, FilmeID) → DTFavorito`. **2FN → 3FN:** remover dependência transitiva (`GenID → GenNome`). |
| Álgebra Relacional (`ALUNO` e `PROFESSOR`) | `Π_AlunNome(ALUNO) ∪ Π_ProfNome(PROFESSOR)` retorna atributo único **sem homônimos duplicados** (semântica de conjunto). `∩` = interseção; `×` = produto cartesiano; `⋈` = junção natural. |
| Oracle — View em outro esquema | DBA (`Caue`) cria `VIEW` sobre `owner.arvore`, `owner.mata` e `owner.identificado`. Para conceder `SELECT` a `Kadu`, `owner` **deve** executar `GRANT SELECT ... WITH GRANT OPTION` sobre **todas as 3 tabelas base** para `Caue`; depois `Caue` concede `GRANT SELECT` na view a `Kadu` (sem obrigação de `WITH GRANT OPTION`). |
| Oracle — Hint `DRIVING_SITE` | Em join distribuído via *database link* em que a tabela remota (`tr`) é maior que a local (`tl`), `/*+ DRIVING_SITE(tr) */` desloca a execução para o servidor remoto, minimizando tráfego de rede. |
| SQL Server — Particionamento | Componentes: *partition function*, *partition scheme*, *filegroup*/arquivos e índice contendo a coluna de particionamento. **`RANGE LEFT` (padrão):** limite pertence à partição à esquerda (`≤`). **`RANGE RIGHT`:** limite inicia a partição seguinte (`≥`), útil para `datetime`/`datetime2` com hora `00:00:00`. *Aceita* `varchar`/`nvarchar`. |
| SQL Server — Espera `CXPACKET` | Ligada ao paralelismo do plano de execução. Ajustar na **instância**: `Cost Threshold for Parallelism` e `MaxDOP` (e também `MaxDOP` no nível do **banco de dados**). |

**Strict 2PL e Deadlock (Discursiva de Suporte — Q1):**
- **Regras do 2PL básico:**
  1. *Fase de crescimento:* a transação adquire bloqueios, mas não pode liberar nenhum.
  2. *Fase de encolhimento:* após liberar o primeiro bloqueio, não pode adquirir novos.
- **Extensão *Strict 2PL*:** mantém todos os bloqueios exclusivos (ou todos, na variante rigorosa) até o `COMMIT` ou `ABORT`, garantindo planos recuperáveis/estritos.
- **Políticas de *deadlock*:**
  - *Prevenção:* ex. *wait-die* / *wound-wait* ou aquisição prévia; *desvantagem:* abortos desnecessários e menor concorrência.
  - *Detecção:* grafo de espera (*waits-for*), detectando ciclos e abortando uma vítima; *desvantagem:* *overhead* periódico do detector e risco de *starvation*.

**Particionamento Oracle (Discursiva de Suporte — Q2):**
- **Horizontal:** divide a tabela em subconjuntos de **linhas (tuplas)**.
- **Vertical:** divide a tabela em subconjuntos de **colunas (atributos)**.
- **Vantagens:** poda de partições (*partition pruning*), manutenção/backup granular e maior disponibilidade/paralelismo.
- **Desvantagens:** complexidade administrativa, sobrecarga em consultas que cruzam partições e restrições de índices/chaves.
- **4 métodos no Oracle:**
  - **Range:** intervalos contínuos (ex.: datas/anos).
  - **List:** listas de valores discretos (ex.: regiões/UFs).
  - **Hash:** função de espalhamento para distribuir volume uniformemente.
  - **Composite:** combinação de dois níveis (ex.: *Range-Hash*, *Range-List*).

### Redes, Infraestrutura e Serviços Web

- **Proxy Reverso × Balanceador L4:**
  - Múltiplos sites sob **único IP público**, HTTP/HTTPS e ocultação dos servidores internos exigem **proxy reverso** (L7 — roteia por cabeçalhos HTTP como `Host`).
  - Balanceador de camada 4 (TCP) **não** lê cabeçalhos HTTP.
- **IPv4 × IPv6 em VPN sem NAT:**
  - Redes exclusivas IPv4 e IPv6 não se comunicam diretamente sem **tunelamento** (IPv6 sobre IPv4) ou tradução (`IPv4-embedded IPv6`).
  - Rede LAN do Firewall B: `0064:ff9b:0001::/48` → endereços válidos mantêm os 3 primeiros hextetos (ex.: `0064:ff9b:0001:0000:0000:0000:0000:0002`).
- **DNS `SRV`:** indica host e **porta TCP** de um serviço quando a aplicação não conhece a porta previamente.
- **OSPF (*Open Shortest Path First*):** protocolo *link-state*; cada roteador calcula o menor caminho (Dijkstra) sobre um **grafo compartilhado** do sistema autônomo/área.
- **VLANs (IEEE 802.1Q):**
  - Funcionam em switches **Camada 2** (não exigem switch L3 para existir/operar).
  - Permitem agrupar portas de switches distintos na mesma VLAN e autenticação por dispositivo/usuário.
- **QoS:** *latência* = tempo de transmissão de um pacote; ***jitter*** = **variação da latência** (crítico para VoIP).
- **Wi-Fi 6 (`802.11ax`):**
  - Introduz **OFDMA**, **TWT** (*Target Wake Time*, economia de energia) e **BSS Color** (redução de interferência).
  - Retrocompatível com padrões `802.11` anteriores.
  - **Não** foi o primeiro a implementar **MU-MIMO** (já presente no `802.11ac` / Wi-Fi 5).
- **SNMPv3:** campo `msgFlags` (1 octeto) define o processamento da mensagem, com bit específico para **encriptação/privacidade** (`privFlag`), autenticação (`authFlag`) e relatório (`reportableFlag`).
- **Nginx — diretivas de cabeçalho HTTP cobradas:**
  - CORS: `add_header Access-Control-Allow-Origin *;`
  - HSTS: `Strict-Transport-Security` | CSP: `Content-Security-Policy` | Cache: `Cache-Control` | Clickjacking: `X-Frame-Options`
- **Cloud & Kubernetes:**
  - **PaaS:** provedor gerencia servidores, SO e patches; equipes colaboram em codificação, integração, teste, entrega e implantação.
  - **Kubernetes `Node affinity`:** restringe/isola pods em um pool exclusivo de nodes.

### Engenharia de Software, DevOps e Governança

- **SOLID — SRP (*Single Responsibility Principle*):** trata da falta de coesão e alto acoplamento (uma única responsabilidade/motivo de mudança).
- **TDD (*Test-Driven Development*):** ciclo **Escrever caso de teste → Escrever código funcional → Refatorar**.
- **UML — Diagramas Estruturais:** **Pacote**, **Componente**, **Implantação** e **Classe** (não confundir com Sequência, Atividades, Caso de Uso, Estados ou Colaboração, que são comportamentais).
- **GitFlow:**
  - Branches contínuos: `master`/`main` e `develop`.
  - Branches de suporte: **`feature`**, **`hotfix`** e **`release`**.
- **REST — Idempotência:** **`PUT`** (atualização/substituição completa) e `DELETE` são idempotentes (`POST` não é).
- **Angular — classes CSS de estado de formulário:**
  - `ng-untouched` (ainda não visitado) × `ng-touched` (visitado)
  - `ng-pristine` (não modificado) × `ng-dirty` (modificado)
  - `ng-invalid` (inválido)
- **Balanceamento de carga:** método **resposta ponderada** calcula o peso de cada servidor usando seu tempo de resposta.
- **Scrum:** *burndown* e *burnup* **não substituem** o conhecimento prático do processo (empirismo) em ambientes complexos.
- **PMBOK (6ª ed.):**
  - *Valor tangível de negócio:* ativos físicos, monetários e marcas registradas (aumento de *market share* é classificado como valor *intangível* ou estratégico conforme referência).
  - *Liderança × Gerenciamento:* líder influencia pelo relacionamento (não só cargo), foca em pessoas e **longo prazo**, alinha/motiva/inspira e **inova** (não apenas administra sistemas/estrutura).
- **ITIL v3 (ciclo de vida):**
  - *Planejamento e Suporte da Transição:* realizar na Operação o planejado em Estratégia/Desenho, melhorar qualidade e coordenar projetos/fornecedores.
  - *Gerenciamento de Problemas:* **eliminar incidentes recorrentes** e **minimizar impacto** dos que não podem ser prevenidos.
  - *Saídas que alimentam a Melhoria Contínua (CSI):*
    - Operação do Serviço → relatório de erros conhecidos
    - Estratégia do Serviço → plano estratégico, visão e missão
    - Desenho do Serviço → catálogo de serviços
    - Transição do Serviço → relatório de mudanças emergenciais

### Segurança da Informação, Criptografia e Legislação Digital

- **SAML v2 (3 tipos de declarações/*assertions*):**
  - **Autenticação:** descreve método usado e instante em que ocorreu.
  - **Atributo:** dados do sujeito.
  - **Decisão de autorização:** o que o sujeito está autorizado a fazer.
- **CIS Controls v8 — Medida 3.1 (Gestão de dados):** Ativo = **Dados** | Função = **Identificar** | Perfis = **IG1, IG2 e IG3**.
- **NIST CSF v1.1 (funções/controles cobrados):** `PR.AC-4` (menor privilégio/segregação), `PR.PT-2` (mídias removíveis), `PR.PT-4` (redes protegidas), `PR.AT-1` (treinamento) e `RS.CO-1` (papéis na resposta a incidentes — função *Responder*).
- **Nuvem + Home-Office:** visibilidade + conformidade + proteção de identidades = **CASB** + **PAM** (contas privilegiadas) + **SSO com 2FA/MFA**.
- **Análise de log FortiGate/IPS (Q60 Suporte):**
  - `subtype=ips`, `action=dropped` → ataque **bloqueado**.
  - `srcip=85.31.46.204` (`srccountry=Netherlands`), `dstip=200.212.123.2` (WAN do firewall), `dstport=80` (com NAT para o Servidor 1; firewall não tem HTTP/HTTPS).
  - Conclusão: atacante de `85.31.46.204` executou ataque **bloqueado** ao **Servidor 1**.
- **Métodos de Criptoanálise:**
  - *Ciphertext-only:* só textos cifrados; busca deduzir texto claro/chave.
  - *Known-plaintext:* pares de texto claro e cifrado correspondentes.
  - *Adaptive chosen-plaintext:* escolhe textos claros dinamicamente (**não** é tentativa e erro por força bruta).
  - *Chosen-ciphertext:* submete texto cifrado a uma "caixa-preta" de decifragem.
- **Legislação Digital:**
  - **Marco Civil (Lei nº 12.965/2014):** degradar banda de apps concorrentes (voz/vídeo) viola a **neutralidade da rede**.
  - **LGPD (Lei nº 13.709/2018):** usar dados de homônimo (inexatos) em decisão automatizada viola o princípio da **qualidade dos dados**.
  - **Direito ao esquecimento (STF):** **incompatível** com a Constituição (prevalece liberdade de expressão sobre fatos verídicos/lícitos, ressalvados excessos pontuais).
  - **Direito de resposta (Lei nº 13.188/2015):** retificação espontânea **não afasta** o direito de resposta do ofendido; prazo de **60 dias**.

### Direito Constitucional e Administrativo

- **Controle Concentrado:**
  - **ADPF:** cabe contra lei **municipal** (inclusive `1992`).
  - **ADC:** **não** cabe contra lei **estadual** (apenas federal).
  - **ADI:** **não** cabe contra norma pré-CF/88 (`1987` — apenas ADPF).
- **Ação Popular:** exige **cidadania** (título de eleitor / alistamento eleitoral).
- **Intervenção:** Município que recusa executar **lei federal** → cabe **intervenção estadual** (provocada por representação do **TJ**); União não intervém em Município de Estado.
- **Vereador + cargo efetivo:** havendo **compatibilidade de horários**, acumula funções e remunerações.
- **Senado Federal & Presidente:** aprovação prévia de nomeações é privativa do **Senado** (rol **não exaustivo**, ampliável por lei ordinária). **Acreditação** de embaixador é privativa do Presidente e **indelegável**.
- **Orçamento do Judiciário:** encaminha proposta ao **Executivo**; se fora dos limites da LDO, o Executivo procede aos ajustes necessários.
- **Direito Administrativo:**
  - *Responsabilidade objetiva (art. 37, § 6º):* **culpa concorrente** **reduz** a indenização (não exclui).
  - *Controle externo:* exercido pelo **Congresso Nacional**, com auxílio do **TCU**.
  - *Atributos do ato:* multa = **exigibilidade** (coação indireta); necessidade de execução judicial afasta **autoexecutoriedade**.
  - *Improbidade (Lei nº 8.429/92 c/c 14.230/21):* art. 10 (lesão ao erário) → perda da função pública atinge, **em regra**, apenas o vínculo ocupado à época (com extensão excepcional aos demais vínculos pelo magistrado).
  - *Administração indireta (IPHAN):* União exerce **controle finalístico** (supervisão ministerial), sem poder hierárquico.
  - *Lei nº 8.112/90:* suspensão pode ser convertida em multa de **50%/dia** por **conveniência para o serviço** (servidor permanece trabalhando).
  - *LAI (Lei nº 12.527/11):* informações sobre violação de direitos humanos **não** podem ser restringidas; sigilo ultrassecreto = **25 anos**.
  - *Lei nº 14.133/21:* serviço técnico especializado com notória especialização = **inexigibilidade**.
  - *Lei nº 9.784/99:* reclamação ao STF por violação de súmula vinculante em processo administrativo → adequar **futuras** decisões sob pena de responsabilização cível, administrativa e penal.

## Prova Discursiva / Prática

- **Análise de Sistemas — Questão 1 (20 linhas):** Projeto de implementação de SGBD (Jukic et al.): (1) listar **etapas centrais** e objetivos (levantamento de requisitos, modelagem conceitual/ER, projeto lógico/relacional e normalização, projeto físico/indexação/particionamento, implementação, testes, operação e manutenção); (2) descrever **falha que causa retrabalho** (ex.: requisitos incompletos/ambíguos, modelagem ER sem validar regras de negócio ou ausência de normalização gerando anomalias).
- **Análise de Sistemas — Questão 2 (20 linhas):** Modelagem ER (**notação de Peter Chen**) para rede social (Twitter): entidades `CONTA`, `TWITTER`/`POST` e `LOCALIDADE` (ou `CIDADE`/`ESTADO`/`PAÍS` normalizadas à **3FN**), autorrelacionamento **N:N** (`SEGUE` — 0..N / 0..N), relacionamento **1:N** (`ENVIA` — conta 0..N, tweet 1..1), participação opcional em localidade (**0..1**), chaves primárias sublinhadas e separação de `UF`/`nome_estado` e `sigla`/`nome_pais` para eliminar dependências transitivas.
- **Suporte de Sistemas — Questão 1 (20 linhas):** Transações com **Strict 2PL**: (1) citar as duas regras do 2PL (crescimento/enclausuramento e encolhimento + liberação apenas após término); (2) explicar ***deadlock*** e citar política (prevenção *wait-die*/*wound-wait* ou detecção via grafo de espera); (3) apontar **ponto negativo** (ex.: abortos desnecessários, *overhead* do detector, risco de inanição).
- **Suporte de Sistemas — Questão 2 (20 linhas):** Particionamento de tabelas em SGBD relacional: (1) definir particionamento **horizontal** (divide tuplas/linhas) e **vertical** (divide colunas/atributos); (2) citar **3 vantagens** (poda de partições/*pruning*, manutenção/backup granular, disponibilidade/paralelismo) e **3 desvantagens** (complexidade de gestão, sobrecarga em consultas cross-partição, limitação de chaves/índices); (3) citar e explicar **4 métodos do Oracle**: **Range** (faixas), **List** (valores discretos), **Hash** (função de espalhamento) e **Composite** (combinação, ex.: Range-Hash / Range-List).

## Pegadinhas e Pontos de Atenção

- **Provas E1CNS09 e E1CNS10 compartilham bloco comum de TI:** questões de Banco de Dados (`PUBSTREAM`, álgebra relacional, SQL Server `CXPACKET` e particionamento), nuvem/PaaS, Kubernetes (`Node affinity`), proxy reverso, TDD, PMBOK, ITIL e legislação digital (Marco Civil, LGPD, esquecimento, resposta) caíram nas **duas** provas.
- **FGV exige diferenciação literal de termos:** no `Wi-Fi 6 (802.11ax)`, marcar **MU-MIMO** como novidade é erro (já existia no `802.11ac`). Em `SQL Server`, `RANGE LEFT` é o padrão e `varchar`/`nvarchar` são aceitos.
- **Constitucional/Administrativo em casos narrativos:** `ADC` não cabe contra lei **estadual**; `União` não intervém diretamente em **Município** de Estado; `retificação espontânea` não extingue direito de resposta; `culpa concorrente` **diminui** a indenização, não rompe nexo.
- **Direito da Segurança Digital:** a FGV mistura **LGPD** (qualidade dos dados), **Marco Civil** (neutralidade da rede), **STF** (direito ao esquecimento) e **direito de resposta** em casos concretos com IA/deepfake.
- **Na questão de criptoanálise:** *chosen-plaintext* **não** é tentativa e erro por força bruta — é escolha estratégica de textos claros para cifrar e analisar o cifrado resultante.

## Checklist de Revisão

- [ ] Diferenciar 1FN, 2FN e 3FN com decomposição de dependências parciais e transitivas
- [ ] Revisar privilégios `GRANT ... WITH GRANT OPTION` em views no Oracle e hint `DRIVING_SITE`
- [ ] Dominar `RANGE LEFT` × `RANGE RIGHT`, `CXPACKET`, `MaxDOP` e `Cost Threshold for Parallelism` no SQL Server
- [ ] Revisar Strict 2PL, políticas de *deadlock* (*wait-die*, *wound-wait*, detecção) e 4 tipos de particionamento Oracle
- [ ] Memorizar modelagem ER em notação de Peter Chen (cardinalidades mín/máx, autorrelacionamento, 3FN)
- [ ] Revisar diferenças entre Proxy Reverso (L7) e Load Balancer L4, DNS `SRV`, OSPF, VLAN `802.1Q` e QoS (latência × jitter)
- [ ] Confirmar recursos do `802.11ax` (OFDMA, TWT, BSS Color) × `802.11ac` (MU-MIMO) e campo `msgFlags` no SNMPv3
- [ ] Revisar SAML v2, CIS v8 (3.1), NIST CSF v1.1 (`PR.AC-4`, `PR.PT-2/4`, `RS.CO-1`, `PR.AT-1`) e CASB/PAM/SSO
- [ ] Revisar os 4 ataques de criptoanálise e leitura de logs IPS/FortiGate (NAT WAN→LAN)
- [ ] Consolidar SOLID (SRP), TDD, UML (estruturais × comportamentais), GitFlow, REST (idempotência) e Kubernetes (`Node affinity`)
- [ ] Revisar classes de estado de formulário no Angular (`ng-untouched`, `ng-touched`, `ng-pristine`, `ng-dirty`)
- [ ] Revisar PMBOK (tangíveis × intangíveis; liderança × gestão) e ITIL v3 (Transição, Problemas, CSI)
- [ ] Revisar Controle Concentrado (ADI/ADC/ADPF), Ação Popular, Intervenção e Lei nº 8.429/92 (alterada pela 14.230/21)
- [ ] Revisar LGPD (qualidade dos dados), Marco Civil (neutralidade), direito ao esquecimento (STF) e direito de resposta
