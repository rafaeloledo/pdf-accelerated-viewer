# Material de Estudo — SERPRO (2023 • Cebraspe)

> **Cargo/Área:** Analista — Especialização: Tecnologia  
> **Banca:** Cebraspe (Certo/Errado — item errado anula ponto; sem penalidade para branco)  
> **Ano:** 2023 (aplicação da prática: 27/08/2023)  
> **Base de análise:** Provas Objetivas (Básicos: 50 itens; Específicos Tecnologia: 70 itens) + Prova de Conhecimentos Aplicados (Q1 Python, Q2 JavaScript, Q3 Java) e respectivos Padrões de Resposta oficiais.

## Mapa de Temas Cobrados

| Eixo / Disciplina | Tópicos cobrados nas questões/edital | Prioridade |
|---|---|---|
| **Língua Portuguesa (1–11)** | Interpretação, coesão/referenciação, crase, reescrita, regência/pronomes (`-lhe`), pontuação (vírgula), semântica, aspas, modos verbais (subjuntivo). | Média |
| **Língua Inglesa (12–30)** | Interpretação de textos (curiosidade científica em PT 12–18 e textos em EN: Data Art 19–24, mulheres na computação 25–30), conectivos (`nonetheless`), vocabulário (`dull`/`boring`, `street cred`), coesão (`que`/`onde`, travessão). | Média |
| **Estatística e Probabilidade (31–35)** | Distribuição Binomial (média/desvio padrão), distribuição amostral da média (`Ȳ`), propriedade média = mediana na Normal. | Baixa-Média |
| **Raciocínio Lógico (36–45)** | Equivalências, contrarrecíproca, tautologia, tabela-verdade (`2ⁿ`), negação (De Morgan e condicional), validade de argumentos, fórmula de números `s`-gonais. | Média |
| **Legislação — Privacidade/Acesso/Seg. (46–50)** | LAI (Lei nº 12.527/2011), Lei de Delitos Informáticos (Lei nº 12.737/2012), PNSI (Decreto nº 9.637/2018). | Alta |
| **Segurança da Informação (51–60)** | ISO/IEC 27000 (integridade, confidencialidade), controle de acesso/MFA/PAM, ISO/IEC 27001:2013 (política), OpenID Connect (ID Token, delegação), OWASP Top 10 (componentes vulneráveis, broken access control). | Alta |
| **Ágil, ITIL v4 e Engenharia de Software (61–65, 86–91, 95, 104–105)** | Scrum vs. XP, ITIL v4 (princípios orientadores, Lean), épicos, MVP, Pontos de Função vs. Story Points, dívida técnica, pair programming, mocks, low-code/no-code, SOLID (ISP), Clean Code. | Alta |
| **Bancos de Dados e NoSQL (66–69, 79–80)** | SQL (`LEFT JOIN` vs. `INNER JOIN`), NoSQL orientado a documentos (referências), modelagem lógica vs. física, particionamento, SQLite 3 (serverless, tipagem dinâmica). | Alta |
| **Desenvolvimento Web, Backend e Mobile (70–78, 83, 101–103)** | WildFly (`standalone.xml`), Nginx (`Nginx Full`), Python, React + AngularJS (`ReactDOM.render`), SPA, SUS (escala Likert 1–5), Spring Boot (layered JARs/Docker), Hibernate 6.2 (locking), Flutter (widgets), WebSockets sobre HTTP/2 (`CONNECT`), CORBA, REST, SOAP (XML). | Alta |
| **DevOps, Nuvem, Arquitetura e Padrões (81–85, 92–94, 96–100, 106–110)** | Git (`add`, `commit`, `push`, `checkout -b`), Kubernetes/LXC/kubelet, Apache Kafka 3.4, database migration, Terraform (HCL), site ativo-ativo, GoF (Decorator, Factory Method, Observer), DDD (ubiquitous language), SAGA/CQRS, 12-Factor App (Codebase, Build/Release/Run), IaaS vs. PaaS. | Alta |
| **Ciência de Dados, Big Data e Distribuídos (111–120)** | Matriz de confusão, regressão logística, confiança em regras de associação, atributos previsores vs. alvo, clustering, DFS (heterogeneidade), MapReduce, Big Data (Vs), speedup paralelo, data lake. | Média-Alta |
| **Prova Prática (Q1, Q2, Q3)** | Debugging Python (Bubble Sort), função recursiva + validação em JavaScript (Node + `prompt-sync`), manipulação de `ArrayList` em Java (`remove`, `sort`, `set`). | Crítica |

## Resumo Direcionado

### Língua Portuguesa e Língua Inglesa
- **Crase (Q4):** Em *"à hora da passagem do ano"*, diante de locução adverbial feminina de tempo determinada, a crase é **obrigatória** (retirá-la altera/prejudica a correção).
- **Pronomes/Regência (Q6):** Em *"rogou-lhe"*, `-lhe` é objeto indireto (rogar algo *a* alguém); substituir por *"o menino"* sem preposição causa erro gramatical.
- **Vírgula em oração adjetiva (Q7):** Retirar a vírgula após *"mãe"* em *"Até mesmo sua mãe, que lhe pede..."* transforma explicativa em restritiva (erro semântico/coerência quando há mãe única).
- **Semântica (Q8, Q10):** *"devassar"* = descobrir/desvendar; *"decerto"* = certamente (não equivale a *"talvez"*, que expressa dúvida).
- **Coesão (Q17):** *"que"* retomando *"Feira Electrical Exhibition"* (evento, não espaço físico fixo estrito) — Cebraspe cobra rigor sobre uso de **`onde`** (apenas lugar físico).
- **Inglês (Q19–30):** `nonetheless` = contudo/todavia (ideia adversativa); `dull` = `boring` (entediante); `street cred` = expressão coloquial; Data Art é *subconjunto* de digital art (termos não são intercambiáveis).

### Estatística, Probabilidade e Raciocínio Lógico
- **Binomial (Q31–32):** `μ = n·p = 80` e `σ = √(n·p·q) = 4 ⇒ n·p·q = 16 ⇒ q = 0,2`, `p = 0,8`, `n = 100`. Logo `P(X ≥ 115) = 0` (máximo é 100) e `P(X = 0) = 0,2¹⁰⁰ ≠ 0,20`.
- **Média amostral (Q33–35):** Para `n = 16`, `σ = 32` e `μ = 10`: `σ(Ȳ) = σ/√n = 32/4 = 8`; em população Normal, `E[Ȳ] = μ = mediana`; soma de normais `Ȳ·16` segue distribuição **Normal**, não Binomial.
- **Lógica proposicional (Q36–43):**
  - `Se (g ∨ ¬g), então (r ∧ d)`: como `g ∨ ¬g` é **tautologia**, o valor lógico de `P` coincide sempre com o consequente `r ∧ d`. Contrarrecíproca `¬(r ∧ d) → ¬(g ∨ ¬g)` é contingência (não contradição).
  - Tabela-verdade: `2ⁿ` linhas (`n` = proposições simples distintas). P2 tem 4 proposições (`2⁴ = 16` linhas, não 32).
  - Negação da disjunção (De Morgan): `¬(A ∨ B ∨ C) ≡ ¬A ∧ ¬B ∧ ¬C`.
  - Negação da condicional: `¬(P → Q) ≡ P ∧ ¬Q` (**MANÉ**: mantém a primeira E nega a segunda).
  - **Equivalência da condicional:** `P → Q ≡ ¬Q → ¬P` (contrarrecíproca), **não** `Q → P` (recíproca).
- **Números s-gonais (Q44–45):** `P(s, n) = (s/2 − 1)n² − (s/2 − 2)n`. Para `s = 4`: `P(4, n) = n²` (quadrados perfeitos). Para `n = 1`: `P(s, 1) = (s/2 − 1) − (s/2 − 2) = 1`, ∀ `s ≥ 2`.

### Legislação (LAI, Delitos Informáticos e PNSI)
- **Lei nº 12.527/2011 (LAI — Q46–48):**
  - Classificação **ultrassecreta** (art. 27, I) **não é exclusiva** do Presidente: cabe também a Vice-Presidente, Ministros de Estado, Comandantes das Forças Armadas e chefes de missões diplomáticas/consulares permanentes no exterior.
  - Condutas ilícitas (art. 32) responsabilizam o agente público **inclusive militar** (regido pelo Regulamento Disciplinar/estatuto próprio).
  - Autarquias e fundações públicas **subordinam-se** à LAI (art. 1º, II).
- **Lei nº 12.737/2012 (art. 154-A CP — Q49):** Redação original de 2012 previa detenção de **3 meses a 1 ano e multa** (atenção: a Lei nº 14.155/2021 elevou a pena para **reclusão de 1 a 4 anos e multa**, mas a questão cobrou a letra expressa da Lei 12.737/2012!).
- **Decreto nº 9.637/2018 (PNSI — Q50):** Verificar princípios (art. 3º): soberania nacional, respeito aos direitos humanos, visão abrangente, responsabilidade compartilhada, prevenção/tratamento de incidentes, educação/cultura, cooperação internacional, segurança cibernética — preservação do acervo histórico nacional **não** é princípio listado.

### Segurança da Informação
- **ISO/IEC 27000 (Q51–52):** **Confidencialidade** = não disponibilizar/divulgar a indivíduos, entidades ou processos não autorizados. **Integridade** = exatidão e completeza (não "garantir assinatura digital").
- **Controle de acesso (Q53–54):** MFA e PAM não se restringem a administradores — aplicam-se conforme criticidade/risco; gestão do ciclo de vida de credenciais (criar, atribuir, gerenciar, revogar) é boa prática essencial.
- **ISO/IEC 27001:2013 (Q55–56):** A política de SI deve ser comunicada dentro da organização e **disponibilizada às partes interessadas, conforme apropriado** (não "aberta para consulta fora da organização" irrestritamente).
- **OpenID Connect (Q57–58):** Construído sobre **OAuth 2.0**, logo **suporta autorização delegada**. O **ID Token** é um **JWT** com *claims* (informações) sobre a autenticação/identidade do usuário final.
- **OWASP Top 10 (Q59–60):** *Vulnerable and Outdated Components* inclui falta de testes de compatibilidade em bibliotecas atualizadas/corrigidas; *Broken Access Control* viola o princípio do menor privilégio.

### Ágil, ITIL v4, Engenharia de Software e Arquitetura
- **Scrum vs. XP (Q61–63):** Scrum foca em gestão/processo (papéis reais: **Scrum Master, Product Owner e Developers** — *Product Backlog* é artefato, não papel!). XP foca em práticas técnicas (TDD/testes unitários obrigatórios antes da entrega, programação em pares, refatoração).
- **ITIL v4 (Q64–65):** Princípio orientador **"Comece onde você está"** (*Start where you are*): analisar o que já existe antes de recriar. ITIL v4 **incorpora e recomenda** Lean, Agile e DevOps.
- **Requisitos & Qualidade (Q86–91, Q95, Q104–105):**
  - **Épicos** *podem e devem* constar no Product Backlog (no topo/fundo conforme granularidade, sendo fatiados antes de entrar na Sprint).
  - **MVP** valida hipóteses de negócio com aprendizado/feedback.
  - **Pontos de Função** medem tamanho funcional; **Story Points** fazem estimativa relativa de esforço/complexidade.
  - **Dívida técnica** pode ser contraída *deliberadamente* e gerenciada (não é sempre "erro proibido").
  - **Mocks** simulam dependências reais em testes unitários.
  - **Low-code/No-code** reduzem esforço, mas **oferecem riscos** (segurança, *shadow IT*, *vendor lock-in*).
  - **SOLID — ISP:** clientes não devem ser forçados a depender de interfaces que não utilizam (nada a ver com responsividade de tela!).
  - **Clean Code:** funções pequenas e com responsabilidade única.
- **Padrões GoF, DDD e Microsserviços (Q96–100):**
  - **Decorator** (estrutural): adiciona responsabilidades dinamicamente em tempo de execução.
  - **Factory Method** (criacional): não "contém" Builder, Prototype, Composite e Iterator (Composite é estrutural; Iterator é comportamental).
  - **Observer** (comportamental): notifica dependentes quando o estado do sujeito muda.
  - **DDD — Ubiquitous Language:** vocabulário comum entre especialistas de domínio e time de desenvolvimento.
  - **SAGA** mantém consistência transacional eventual em microsserviços; **CQRS** separa leitura (Query) de escrita (Command) — não é para consistência transacional em si.
- **12-Factor App (Q106–107):** Separação estrita **Build / Release / Run** (Release recebe ID único; vedado alterar código em execução). Regra **Codebase**: **um repositório por aplicação**, múltiplos deploys — **não** compartilhar o mesmo código entre vários aplicativos.
- **Nuvem (Q108–110):**
  - **IaaS:** cliente gerencia Applications, Data, Runtime, Middleware e **O/S**; provedor gerencia Virtualization, Servers, Storage, Networking.
  - **PaaS:** cliente gerencia **apenas Applications e Data**; provedor gerencia Runtime, Middleware, O/S e abaixo.

### Bancos de Dados, Web, Backend, Mobile e DevOps
- **SQL & NoSQL (Q66–69, Q79–80):**
  - Para listar *apenas clientes que fizeram pedidos*, usa-se **`INNER JOIN`** (`LEFT JOIN` traz também quem *não* fez pedido).
  - Bancos orientados a documentos permitem referências entre documentos (`DBRef` / ID).
  - Modelagem **lógica** independe de SGBD (desempenho/particionamento são da modelagem **física**). Particionamento visa escalabilidade/desempenho/manutenibilidade, mas por si só não "garante disponibilidade" (exige replicação/failover).
  - **SQLite 3:** *serverless* (acesso direto ao arquivo em disco) e tipagem dinâmica/flexível (*type affinity*).
- **Servidores & Web (Q70–75, Q83, Q101–103):**
  - **WildFly:** credenciais de administração vão em `mgmt-users.properties` (criadas via `add-user.sh`), não em `standalone.xml`.
  - **Nginx (Ubuntu/UFW):** perfil `Nginx Full` libera portas 80 (HTTP) e 443 (HTTPS).
  - **SPA:** atualiza conteúdo *dinamicamente* sem recarregar página inteira.
  - **SUS (System Usability Scale):** 10 afirmações em escala Likert de 1 a 5 (após teste de usabilidade).
  - **Spring Boot:** *layered JARs* (e índice de camadas) otimizam camadas de imagem Docker isolando código da aplicação (mais volátil) das dependências.
  - **Hibernate 6.2:** suporta locking **otimista e pessimista** (não prescinde do pessimista).
  - **Flutter (Q78):** `Center` e `Text` são dois widgets no código mostrado (`runApp(const Center(child: Text(...)))`).
  - **WebSockets sobre HTTP/2 (Q83 — RFC 8441):** suporta multiplexação e usa método **`CONNECT`** estendido em vez de `GET` com `Upgrade`.
  - **CORBA** é arquitetura/especificação de middleware (não linguagem de programação); **SOAP** trafega **XML** (não HTML); **REST** desacopla cliente-servidor permitindo trocar linguagem de backend.
- **Git, Contêineres, Kafka e IaC (Q81–85, Q92–94):**
  - **Git:** `git add` (staging) → `git commit` (local) → `git push` (remoto). Criar e mudar para nova branch: **`git checkout -b systemmobile`** (ou `git switch -c`), nunca `git add -b`.
  - **Kubernetes:** agrupa *nós* (não "hosts executados em LXC"); **kubelet** é o agente no nó (um grupo de contêineres é um **Pod**!).
  - **Apache Kafka 3.4:** armazena fluxos de eventos de forma **durável** em disco (log distribuído/particionado).
  - **Terraform:** usa **HCL** (HashiCorp Configuration Language) / JSON — não ShellScript.

### Aprendizado de Máquina, Big Data e Sistemas Distribuídos
- **ML (Q111–115):** Matriz de confusão avalia classificação; regressão logística aceita variáveis independentes **contínuas e/ou categóricas** para prever probabilidade/classe binária; **confiança** de `A → B` é `P(B|A) = suporte(A∪B)/suporte(A)` (frequência da regra na base toda é o **suporte**!); atributos de entrada = previsores, saída = alvo/meta; *clustering* é **não supervisionado** (não prevê atributo alvo rotulado).
- **Big Data & Paralelismo (Q116–120):** Big Data não se define *exclusivamente* por volume (inclui velocidade, variedade, veracidade, valor); Data Lake armazena dados brutos e heterogêneos; speedup real com `P` processadores raramente é linear `P` (Lei de Amdahl / overhead); DFS exige heterogeneidade de SOs; MapReduce distribui processamento entre nós.

## Prova Discursiva / Prática

Prova de Conhecimentos Aplicados (100 pontos no total: Q1 = 30 pts, Q2 = 40 pts, Q3 = 30 pts), executada em máquina Windows com Notepad++ e Prompt de Comando, salvando cada arquivo com o CPF do candidato.

### Questão 1 — Python: Correção de Bubble Sort (30,00 pts)
- **Requisitos:** Corrigir apenas linhas com erro (sem adicionar/excluir/comentar). Sintaxe: 18,00 pts | Lógica: 12,00 pts.
- **Saída esperada:** `Lista Desordenada:\n[5, 1, 4, 2, 8]` e `Lista Ordenada:\n[1, 2, 4, 5, 8]`.
- **Erros cobrados no padrão de resposta:**

| Linha | Com erro | Sem erro | Tipo |
|---|---|---|---|
| 1 | `function ordenacao(numeros):` | `def ordenacao(numeros):` | Sintaxe |
| 5 | `temp = numeros[y+1]` | `temp = numeros[y]` | Lógica |
| 7 | `numeros[y] = temp` | `numeros[y+1] = temp` | Lógica |
| 8 | `return {numeros}` | `return numeros` | Sintaxe |
| 9 | `numeros = (5, 1, 4, 2, 8)` | `numeros = [5, 1, 4, 2, 8]` | Sintaxe (lista, não tupla) |
| 12 | `print("Lista Ordenada:\n" + ordenacao(numeros))` | `print("Lista Ordenada:\n" , ordenacao(numeros))` (ou `str(...)`) | Sintaxe (`TypeError`) |

- **Quesitos:** Q1 (4 erros de sintaxe: conceitos 0–4); Q2 (2 erros de lógica: conceitos 0–2). Exige execução correta.

### Questão 2 — JavaScript (Node.js): Fatorial Recursivo (40,00 pts)
- **Requisitos:** Primeira linha obrigatória: `const prompt = require('prompt-sync')({sigint: true});`. Execução via `node`.
  - Função recursiva **`calculaFatorial(numero)`** (24,00 pts).
  - Validação e I/O exato (16,00 pts):
    1. Prompt: `"Digite um número entre 0 e 100."`
    2. Erro (fora do limite ou não numérico): `"Erro. O número digitado deverá ser maior que 0 e menor que 100."`
    3. Sucesso: `"O fatorial do número x é y."` (ex.: `0→1`, `1→1`, `5→120`).
- **Atenção:** No *padrão de resposta* o código exemplificado usou `calculafatorial` (minúsculo), mas o **Quesito 1** exige explicitamente o nome `calculaFatorial(numero)` — sempre siga exatamente o enunciado.
- **Quesito 1 (lógica/recursão):** conceitos 0–3. **Quesito 2 (3 mensagens/validação):** conceitos 0–3.

### Questão 3 — Java: Manipulação de `ArrayList<String>` (30,00 pts)
- **Base:** `lista = ["VERDE", "AZUL", "VERMELHO", "AMARELO", "CINZA"]`. Não modificar/excluir linhas existentes nem comentários.
- **Requisitos e padrão de resposta:**
  1. *(7,50 pts)* Remover índice 2 em **uma linha**: `lista.remove(2);` → `[VERDE, AZUL, AMARELO, CINZA]`.
  2. *(7,50 pts)* Ordenar alfabeticamente crescente em **uma linha**: `Collections.sort(lista);` → `[AMARELO, AZUL, CINZA, VERDE]`.
  3. *(15,00 pts)* Criar método fora de `main`:
     ```java
     public static void alterar(ArrayList<String> lista, int indice, String novaCor) {
         lista.set(indice, novaCor);
         System.out.println("Lista após a atualização: " + lista);
     }
     ```
     Saída final: `Lista após a atualização: [AMARELO, AZUL, BRANCO, VERDE]`.

## Pegadinhas e Pontos de Atenção

- **Exclusões e restrições absolutas ("exclusivamente", "apenas", "prescinde-se"):** Cebraspe usa esses termos em massa (Q46 ultrassecreto só do presidente; Q53 MFA só admin; Q77 Hibernate prescinde do pessimista; Q85 Kafka prescinde de armazenamento durável; Q118 Big Data *exclusivamente* volume). Quase sempre indicam erro.
- **Troca de conceito vizinho:** Confundir *Suporte* com *Confiança* em regras de associação (Q113); *Pod* com *kubelet* (Q84); *Product Backlog* com papel do Scrum (Q62); *CQRS* com consistência transacional (Q100); *LEFT JOIN* com *INNER JOIN* (Q66).
- **Letra fria da lei desatualizada:** Q49 citou literalmente a pena da Lei 12.737/2012 (3 meses a 1 ano), sem mencionar a reforma da Lei 14.155/2021. Sempre verifique *qual norma* o comando cita.
- **Erro de digitação/comando falso em código:** `git add -b` (Q82), `function` e `return {numeros}` em Python (Q1 prática), `lista = (5,1,4,2,8)` (tupla imutável em Python não aceita atribuição `numeros[y] = ...`!).
- **Cuidado na prova prática Q3 (Java):** O texto do enunciado contém typo *"cd javascript"*, mas o diretório correto da Q3 é `SERPRO_23_PROVA\java` e a execução `java <CPF>.java`. Também exige *exatamente uma linha* nos requisitos 1 e 2.

## Checklist de Revisão

- [ ] Diferenciar regras de crase obrigatória, uso de `onde`, vírgula em adjetivas e negações/equivalências lógicas (`MANÉ`, contrarrecíproca, De Morgan).
- [ ] Revisar fórmulas de Binomial (`np`, `npq`), desvio padrão da média amostral (`σ/√n`) e números `s`-gonais.
- [ ] Revisar competências de classificação sigilosa na LAI (art. 27), ilícitos (art. 32), art. 154-A do CP (Lei 12.737/2012) e princípios da PNSI (Dec. 9.637/2018).
- [ ] Revisar tríade CIA na ISO/IEC 27000, política de SI na ISO/IEC 27001, fluxo OpenID Connect (`ID Token` JWT) e OWASP Top 10.
- [ ] Dominar Scrum (3 papéis × artefatos × eventos), XP (práticas técnicas) e princípios orientadores do ITIL v4.
- [ ] Praticar `INNER JOIN` vs. `LEFT JOIN`, modelagem conceitual/lógica/física, particionamento, NoSQL documentos e SQLite 3.
- [ ] Revisar WildFly (`standalone.xml` vs. `add-user`), Nginx (`Nginx Full`), Spring Boot layered JARs, Hibernate locking, Flutter widgets e WebSockets sobre HTTP/2 (`CONNECT`).
- [ ] Revisar comandos Git (`add`, `commit`, `push`, `checkout -b`), arquitetura Kubernetes (Node, Pod, kubelet), Kafka (log durável) e Terraform (HCL).
- [ ] Revisar GoF (Decorator, Factory Method, Observer), DDD (ubiquitous language), SAGA vs. CQRS, SOLID (ISP), 12-Factor App e responsabilidade IaaS vs. PaaS.
- [ ] Revisar métricas ML (matriz de confusão, suporte × confiança), regressão logística, clustering, MapReduce e Data Lake.
- [ ] Treinar execução de Bubble Sort em Python, fatorial recursivo em Node.js (`prompt-sync`) com validação exata e `ArrayList` em Java (`remove`, `Collections.sort`, `set`).
