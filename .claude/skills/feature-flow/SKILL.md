---
name: feature-flow
description: Fluxo padrão para desenvolver uma nova funcionalidade neste projeto — discovery/exploração, plano em markdown com confirmação do usuário, implementação, e verificação (lint/build/testes/self-review). Use sempre que o usuário trouxer uma tarefa, card, ou descrição de funcionalidade nova para implementar, ou pedir explicitamente para seguir o fluxo de feature.
---

# Feature Flow

Receita de 4 fases para implementar uma funcionalidade nova. O input desta skill é o texto/contexto que o usuário colar logo em seguida (descrição da tarefa, card do Jira, ideia solta, etc.) — pode estar incompleto ou ambíguo, isso é esperado e faz parte da fase 1.

Nunca pule fases. Nunca avance de fase sem o checkpoint indicado.

## Fase 1 — Discovery / Exploração

Objetivo: entender o problema antes de propor solução.

- Leia o contexto que o usuário trouxe (descrição, card, texto solto).
- Explore a codebase atual para entender o estado presente relacionado à tarefa (arquivos, padrões, convenções do [AGENTS.md](../../../AGENTS.md)).
- Debata com o usuário: levante ambiguidades do card, hipóteses de abordagem, casos de borda, exceções, possíveis problemas, restrições e situações adjacentes que a feature pode tocar.
- Não escreva código nesta fase. O objetivo é convergir em conjunto com o usuário sobre o que precisa ser feito e como.
- Continue a discussão até o escopo e a abordagem estarem claros o suficiente para virar um plano.
- **Checkpoint**: resuma o escopo (o que entra e o que fica de fora), a situação atual da codebase e a abordagem escolhida, e só avance para o plano quando o usuário concordar.

## Fase 2 — Plano

Objetivo: gerar um plano executável e revisável.

- Grave o plano em `docs/plans/<nome-da-funcionalidade>.md` (ex.: `editar-titulo-task.md`): um arquivo markdown por plano e um plano por funcionalidade. Se já houver um plano da mesma funcionalidade (ex.: servidor primeiro, tela depois), atualize-o em vez de criar outro.
- Escreva para uma IA executar sem depender da conversa, com estas seções:
  - **Status**: `Aguardando aprovação`, `Aprovado` ou `Implementado`.
  - **Contexto e objetivo**: descrição da tarefa e situação atual da codebase.
  - **Escopo**: o que entra e o que fica de fora.
  - **Decisões**: abordagem escolhida na fase 1 e restrições.
  - **Passos de implementação**: em ordem, cada um com os arquivos afetados.
  - **Casos de borda e testes**: o comportamento esperado em cada um.
  - **Critérios de aceite**: como conferir que está pronto.
- **Checkpoint obrigatório**: apresente o plano, peça o aval explícito e convide o usuário a sugerir mudanças. A cada mudança, atualize o arquivo e peça confirmação de novo. Não comece a implementação sem essa confirmação.
- Se a sessão estiver em plan mode, peça o aval via `ExitPlanMode` e grave o arquivo logo após a aprovação.

## Fase 3 — Implementação

Objetivo: executar o plano confirmado.

Siga TDD no backend e no frontend: os testes são escritos antes da implementação.

- **Testes primeiro**: antes de escrever qualquer código de produção, acione o subagent [write-test](../../agents/write-test.md) (via `Agent`, `subagent_type: "write-test"`) e aguarde o resultado. Ele não vê esta conversa, então informe o caminho do plano em `docs/plans/` e os casos combinados que não estejam nele. Ele considera o [PRD.md](../../../PRD.md) e o plano.
  - Confira no relatório se os testes falham pelo motivo certo e cobrem os casos do plano. Se ele apontar divergência entre o plano e o PRD, leve ao usuário antes de seguir.
  - Mudança sem comportamento próprio (configuração, estilo, documentação) dispensa essa etapa.
- **Implementação**: implemente exatamente o que foi combinado no plano, usando também o contexto da fase 1 como referência, até os testes passarem. Não altere um teste só para fazê-lo passar: se ele estiver errado, explique ao usuário o que vai mudar.
- Siga as convenções do [AGENTS.md](../../../AGENTS.md) (sem lógica de negócio em `src/app/`, TypeScript strict, etc.).
- Se durante a implementação surgir a necessidade de desviar do plano, avise o usuário antes de seguir.

## Fase 4 — Verificação

Objetivo: garantir que a implementação está correta antes de liberar para PR.

- Rode `npm run lint`.
- Rode `npm run build` (compilação).
- Se `schema.prisma` mudou, confirme que a migration foi criada em `src/backend/prisma/migrations/`.
- Toda vez que o build terminar com sucesso, acione o subagent [run-test](../../agents/run-test.md) (via `Agent`, `subagent_type: "run-test"`), que roda os testes de backend, frontend e E2E. Não finalize sem o veredito `APROVADO` dele.
- Com lint, build e `run-test` aprovados, acione o subagent [code-reviewer](../../agents/code-reviewer.md) (via `Agent`, `subagent_type: "code-reviewer"`). Ele não vê esta conversa, então informe no prompt: o caminho do plano em `docs/plans/`, os arquivos criados/alterados por esta funcionalidade (inclusive os novos) e os desvios combinados com o usuário. Não diga a ele o que você acha que está certo, para a revisão continuar independente.
- Trate o relatório do `code-reviewer`: `REPROVADO` conta como verificação falha, e todo finding bloqueante precisa ser corrigido. Se discordar de um, explique ao usuário e deixe que ele decida. Sugestões não bloqueiam: liste-as no encerramento. Depois de qualquer correção, acione o `code-reviewer` de novo.
- Faça também sua própria auto-revisão comparando a implementação com o plano da fase 2: confira se algum item do plano ficou pela metade, se algum edge case levantado na fase 1 foi esquecido.
- Se qualquer verificação falhar (lint, build, `run-test`, `code-reviewer` ou auto-revisão), volte para a fase 3 (ou até a fase 2, se o plano estava errado, ou a fase 1, se o entendimento estava errado), corrija e **repita todas as verificações** — não finalize com pendências conhecidas.
- Se a mesma falha persistir após algumas tentativas, pare e explique o problema ao usuário em vez de contorná-lo (ex.: desativando testes ou checks).

### Encerramento

- Só quando lint, build, testes e revisões estiverem OK: atualize o status do plano para `Implementado` e avise o usuário que a funcionalidade está pronta para revisão, resumindo o que foi feito, o resultado de cada verificação e eventuais desvios do plano.
- Se o usuário pedir ajustes na revisão, volte à fase correspondente e repita a verificação.
- **Não crie o pull request.** O usuário revisa e abre o PR manualmente — isso é intencional, apenas informe que está pronto para revisão.
