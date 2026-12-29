---
name: sincronizar-respostas-dos-pdfs
description: >-
  Workflow for incrementally extracting question text (via pdftotext or
  tesseract OCR for scanned PDFs) and generating "Explicação por IA" entries
  plus useful reference links in state/explanations.json for every objective
  exam question that does not yet have one. Always activate whenever the user
  asks to sync PDF explanations, populate missing AI explanations, or run
  "sincronizar respostas dos pdfs".
---

# Sincronizar Respostas dos PDFs

**Gatilho**: deve ser acionada **a cada novo PDF adicionado** pelo chat (e para sincronizar PDFs que o usuário enviou pela UI, que aparecem marcados em vermelho como **Não sincronizado** até que gabarito e explicações sejam sincronizados por aqui).

Executa a geração incremental de **Explicação por IA** e **links úteis** apenas para as provas/questões objetivas que **ainda não possuem** explicação salva em `state/explanations.json` (preservando entradas já existentes, inclusive explicações detalhadas com `generatedBy: "llm"`).

## Procedimento

1. **Garantir que os gabaritos estejam atualizados**:
   Se houver PDFs novos em `library/`, rode primeiro:
   ```bash
   bun run extract:keys
   ```
2. **Sincronizar apenas PDFs/questões sem explicação**:
   ```bash
   bun run sync:explanations
   ```
   - O script `scripts/sync-question-explanations.ts` lê `state/answer-keys.json` e pula automaticamente toda prova/questão que já exista em `state/explanations.json`.
   - Usa `pdftotext` para PDFs digitais e faz fallback automático para `pdftoppm` + `tesseract` (OCR em `por`) em PDFs escaneados.
   - Grava atomicamente em `state/explanations.json` (que o servidor recarrega automaticamente via `mtime`).
3. **Aprofundamento opcional por LLM**:
   Se o usuário pedir explicação detalhada para questões específicas (ex.: as que ele errou no painel Desempenho), atualize a entrada correspondente em `state/explanations.json` com `"generatedBy": "llm"` — execuções futuras de `bun run sync:explanations` preservarão essas explicações.
4. **Verificar**:
   Confirme no endpoint `GET /api/explanations` a contagem de provas e questões cobertas.
