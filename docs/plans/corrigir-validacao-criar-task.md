# Corrigir validação ao criar task

**Status:** Implementado

## Contexto e objetivo

`createTask` (`src/backend/tasks/use-cases.ts`) usa `title?.trim()` para escolher a mensagem de erro. Com um título que não é texto (ex.: `{"title":123}`) isso lança `TypeError`, e `POST /api/tasks` responde 500. A rota também usa `await request.json()` sem tratamento: corpo que não é JSON, ou `null`, também dá 500.

O objetivo é responder 400 nesses casos, como `updateTaskTitle` e `PATCH /api/tasks/:id/title` já fazem.

## Escopo

- Entra: `createTask`, a rota `POST /api/tasks` e os testes.
- Fica de fora: schema Zod, frontend, outras rotas e `auth.ts`.

## Decisões

- `createTask` passa a receber `title: unknown` e escolhe a mensagem como `updateTaskTitle`: "Título muito longo" só quando é texto não vazio; nos demais casos, "Título é obrigatório".
- A rota lê o corpo com `request.json().catch(() => ({}))` e passa `body?.title`. Nenhuma validação na rota.
- Sem dependência nova e sem migration.

## Passos de implementação

1. Testes do use-case em `src/backend/tasks/tasks.test.ts` (antes do código).
2. Ajustar `createTask` em `src/backend/tasks/use-cases.ts`.
3. Ajustar `POST` em `src/app/api/tasks/route.ts`.

## Casos de borda e testes

| Entrada | Esperado |
|---|---|
| título numérico, objeto, array, `null` ou ausente | `InvalidTitleError("Título é obrigatório")`, sem chamar a camada de dados |
| título vazio ou só espaços | igual ao anterior |
| título com 201 caracteres | `InvalidTitleError("Título muito longo")`, sem chamar a camada de dados |
| título com 200 caracteres e espaços nas pontas | cria com os 200 caracteres |
| corpo inválido ou `null` em `POST /api/tasks` | 400 "Título é obrigatório" |

Os casos da rota são cobertos em `e2e/` com o `request` do Playwright (login para obter o token, depois o `POST`).

## Critérios de aceite

- `POST /api/tasks` responde 400 para todos os casos inválidos acima e 201 para um título válido.
- Lint, build e os testes de backend, frontend e E2E passam.
