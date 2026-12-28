---
name: sync-provas-concursos-ti
description: >-
  Workflow for syncing exam PDFs and official answer keys from the local
  repository /home/rgnh55/provas_concursos_ti into this project's library/,
  and extracting/mapping all objective answer keys into state/answer-keys.json
  and state/answers.json. Always activate whenever the user asks to sync PDFs,
  check for missing exams/gabaritos, or update answer key mappings.
---

# Sync Provas Concursos TI

Sempre que precisar sincronizar PDFs ou verificar provas/gabaritos faltantes neste projeto, **consulte primeiro o repositório local `/home/rgnh55/provas_concursos_ti`** (incluindo `/home/rgnh55/provas_concursos_ti/INDICE_PROVAS.md`).

## Procedimento

1. **Comparar diretórios**:
   ```bash
   diff -rq --exclude='.*' --exclude='INDICE_PROVAS.md' /home/rgnh55/provas_concursos_ti library
   ```
   Se houver pastas ou PDFs novos/atualizados em `/home/rgnh55/provas_concursos_ti`, sincronize-os para `library/` (sem apagar PDFs extras adicionados manualmente pelo usuário em `library/`):
   ```bash
   rsync -av --exclude='.*' --exclude='INDICE_PROVAS.md' /home/rgnh55/provas_concursos_ti/ library/
   ```
2. **Conferir `INDICE_PROVAS.md`**:
   Verifique se a prova solicitada existe em `/home/rgnh55/provas_concursos_ti`. Se não existir lá, informe claramente o usuário em vez de supor ou inventar arquivos.
3. **Reextrair e mapear gabaritos**:
   Execute:
   ```bash
   bun run extract:keys
   ```
   - O script `scripts/extract-answer-keys.ts` usa `pdftotext -layout` para PDFs digitais e `pdftoppm` + `tesseract` OCR para PDFs escaneados.
   - Valida sequências contíguas (sem lacunas) e grava `state/answer-keys.json` além de mesclar os gabaritos em `state/answers.json` **preservando** todas as `responses`, `responseTimestamps`, `explanations` e `tags` do usuário.
   - Se uma nova prova objetiva foi adicionada, inclua a entrada correspondente em `SPECS` (ou `MERGED_SPECS`) em `scripts/extract-answer-keys.ts`.
4. **Aplicar no servidor em execução**:
   Avise o usuário para reiniciar `bun run index.ts --open` (se estiver rodando) e recarregar o navegador para carregar o estado atualizado em memória.
