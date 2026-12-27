# Corrigir carregamento inicial do dashboard

**Status:** Implementado

## Contexto e objetivo

Se a carga inicial das tasks falha, `DashboardView` (`src/frontend/containers/DashboardView.tsx`) mantém `tasks === null`: mostra o erro junto com "Carregando..." para sempre. O objetivo é mostrar o erro com um botão "Tentar novamente".

## Escopo

- Entra: o estado de erro quando ainda não há lista carregada, o botão e os testes.
- Fica de fora: token expirado, falha no `logout()`, retentativa automática e botão nos erros que acontecem com a lista já na tela.

## Decisões

- Com `tasks === null` e `loadError` preenchido: mostrar a mensagem atual e o botão "Tentar novamente", sem "Carregando..." e sem "Nenhuma task ainda".
- O clique limpa o erro e chama `loadTasks(token)`. Com o erro limpo, "Carregando..." volta a aparecer e o botão some, o que impede clique duplo.
- O botão fica no próprio `DashboardView`, no estilo do botão "Sair". Sem componente novo.

## Passos de implementação

1. Testes em `src/frontend/containers/DashboardView.test.tsx` e em `e2e/tasks.spec.ts` (antes do código).
2. Ajustar a renderização e adicionar o handler em `DashboardView.tsx`.

## Casos de borda e testes

| Situação | Esperado |
|---|---|
| carga inicial falha | mensagem e botão; sem "Carregando..." e sem "Nenhuma task ainda" |
| clique, com a resposta pendente | "Carregando...", sem mensagem e sem botão |
| nova tentativa com sucesso | lista (ou "Nenhuma task ainda"), sem mensagem e sem botão |
| nova tentativa falha | mensagem e botão de novo |
| falha ao recarregar com a lista na tela | lista e mensagem, sem botão |

E2E: fazer a primeira chamada `GET /api/tasks` falhar com `page.route`, clicar em "Tentar novamente" e ver a lista.

## Critérios de aceite

- Os casos da tabela se comportam como descrito.
- Lint, build e os testes de backend, frontend e E2E passam.
