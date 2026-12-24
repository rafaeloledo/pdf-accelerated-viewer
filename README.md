# provas-gpu-viewer

Visualizador de PDFs acelerado por WebGL2/GPU para Linux (Bun).

## Instalação

```bash
bun install
```

## Execução (Linux)

```bash
# Inicia o servidor e abre no navegador padrão via xdg-open
bun run start

# Ou usando o script executável:
./iniciar-visualizador.sh

# Apenas servidor (sem abrir o navegador)
bun run serve
```

Por padrão, o acervo é buscado em `~/provas_concursos_ti` (com fallback para `../provas_concursos_ti`). Para usar outro diretório ou porta:

```bash
PDF_ROOT=/caminho/para/pdfs PORT=3737 bun run start
```

## Verificação e formatação

```bash
bun run typecheck
bun fmt
```
