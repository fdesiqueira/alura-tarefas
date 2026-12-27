# Plano: editar título da task

**Status:** implementado em 2026-12-26.

## Objetivo e escopo

Permitir que o usuário autenticado edite, pelo dashboard, o título de uma task sua. A rota de status fica como está. Não há dependência nova nem migration.

## Alternativas consideradas

1. Ampliar o `PATCH /api/tasks/:id` para atualização parcial de `title` e `status` (recomendada na discussão).
2. **Uma rota por operação: `PATCH /api/tasks/:id/title` (escolhida).** Não altera o que já funciona e mantém cada caso de uso com uma só responsabilidade. Em troca, é menos RESTful.
3. `PUT /api/tasks/:id` com substituição completa.

## Servidor

### Contrato da rota

Header `Authorization: Bearer <token>`, corpo `{ "title": "Novo título" }`.

| Situação | Status | Resposta |
|---|---|---|
| Sucesso | `200` | DTO da task atualizada |
| Sem token ou token inválido | `401` | `"Não autenticado"` |
| Título ausente, vazio, só com espaços ou que não é texto | `400` | `"Título é obrigatório"` |
| Título com mais de 200 caracteres (sem contar espaços nas pontas) | `400` | `"Título muito longo"` |
| Corpo que não é um JSON válido | `400` | `"Título é obrigatório"` |
| Task inexistente ou de outro usuário | `404` | `"Task não encontrada"` |

### Passos

1. Testes em `src/backend/tasks/tasks.test.ts`, antes da implementação.
2. `updateTaskTitleSchema` em `src/backend/tasks/schema.ts`, com a mesma regra de título da criação.
3. `updateTaskTitleByIdAndUser` em `src/backend/data/tasks.ts`, filtrando por `{ id, userId }`.
4. Caso de uso `updateTaskTitle` em `src/backend/tasks/use-cases.ts`.
5. Rota em `src/app/api/tasks/[id]/title/route.ts`.

## Tela

1. Função `updateTaskTitle(token, id, title)` em `src/frontend/services/tasks.service.ts`.
2. Modal `src/frontend/containers/EditTaskModal.tsx`: título atual preenchido, limite de 200 caracteres, "Cancelar" e "Salvar"/"Salvando...", mensagem de erro da API.
3. Botão "Editar" em `src/frontend/components/TaskList.tsx`.
4. `src/frontend/containers/DashboardView.tsx` abre o modal e recarrega a lista depois de salvar.
5. Testes do modal em `src/frontend/containers/EditTaskModal.test.tsx`.

## Verificação

`npm run test:backend`, `npm run test:frontend`, `npm run lint`, `npm run build` e revisão pelo subagent `code-reviewer`. A rota foi testada com chamadas reais; a tela não foi testada em um navegador pelo agente.

## Pendências fora do escopo

- `createTask` provavelmente responde `500` quando o título não é texto.
- A mensagem "Título muito longo" é deduzida do valor recebido; uma nova regra de validação do título exigirá revê-la.
- Nos modais de criar, editar e remover, "Cancelar", Esc ou clique fora durante o salvamento fecham o modal, mas não cancelam a requisição. Uma resposta atrasada pode fechar outra edição aberta em seguida.
- Nesses modais, uma falha de rede mostra a mensagem em inglês ("Failed to fetch").
