# pdf-dispatcher

Leitor e editor de PDF acelerado por WebGL2/GPU com anotações vetoriais, sincronização em tempo real (PC ↔ tablet) e app Android nativo.

## Biblioteca de PDFs

O servidor armazena os PDFs enviados (botão **+**, arrastar e soltar, ou picker do app Android) na pasta `library/` dentro do diretório do app (configurável via `--root <pasta>` ou `PDF_ROOT`).

## Execução

```bash
bun install
bun run start        # inicia servidor (0.0.0.0:3737) e abre no navegador
bun run serve        # apenas servidor
```

## Build e instalação

```bash
bun run build:all    # gera dist/pdf-viewer e dist/pdf-viewer.exe
bun run install:bin  # compila e instala no sistema com atalho
```

## Verificação

```bash
bun run typecheck
```
