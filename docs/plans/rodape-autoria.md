# Rodapé com ano atual e autoria

**Status**: Implementado

## Contexto e objetivo

Exibir em todas as páginas um rodapé com o ano atual, o texto "Criado por Fernando de Siqueira" e o email do autor.

Hoje `src/app/layout.tsx` é o layout único das páginas (`/`, `/login`, `/dashboard` e a 404). O `body` já é `flex flex-col min-h-full`, e o conteúdo das páginas usa `flex-1`, então um rodapé depois de `{children}` fica no fim da tela.

## Escopo

- Entra: componente de rodapé, inclusão no layout raiz, testes.
- Fica de fora: ofuscação de email, página de contato, mudanças no layout das páginas, alterações no PRD.

## Decisões

- Texto: `© <ano> · Criado por Fernando de Siqueira · fdesiqueira.ti@gmail.com`, com o email como link `mailto:`.
- O componente fica em `src/frontend/components/Footer.tsx` (apresentação, sem chamada de rede).
- As páginas são geradas no build, então um `new Date()` apenas no servidor congelaria o ano. O componente é client (`"use client"`), recebe `initialYear` do layout e usa `useSyncExternalStore`: `initialYear` como valor do servidor (evita erro de hidratação) e o ano do navegador como valor no cliente.
- Estilo discreto (texto pequeno, centralizado), legível no modo claro e escuro.

## Passos de implementação

1. Testes primeiro: `src/frontend/components/Footer.test.tsx`.
2. Criar `src/frontend/components/Footer.tsx`.
3. Incluir `<Footer initialYear={new Date().getFullYear()} />` em `src/app/layout.tsx`, depois de `{children}`.
4. Adicionar `e2e/footer.spec.ts`.

## Casos de borda e testes

- Ano do navegador diferente do `initialYear` (virada do ano depois do build): mostra o ano do navegador.
- Nome visível e link com `href="mailto:fdesiqueira.ti@gmail.com"`.
- E2E: rodapé visível em `/`, `/login` e `/dashboard`.
- Modais abertos continuam cobrindo a tela, inclusive o rodapé.
- Tela estreita: o texto quebra linha sem rolagem horizontal.

## Critérios de aceite

- Rodapé nas três páginas, com o ano atual, o nome e o email.
- `npm run lint`, `npm run build` e todos os testes passam, sem aviso de hidratação no console.

## Ajustes pedidos na revisão (substituem o que conflitar acima)

- O rodapé fica sempre visível na base da tela, inclusive no dashboard carregando e com lista longa (rolando a página): `sticky bottom-0 mt-auto`, com fundo `bg-background`. O último item do conteúdo não pode ficar encoberto ao rolar até o fim.
- Modais continuam cobrindo o rodapé: `Modal` recebe `z-10`.
- A página 404 não tem rodapé. O `<Footer>` sai do layout raiz para `src/app/(site)/layout.tsx`, e `page.tsx`, `login/` e `dashboard/` vão para `src/app/(site)/` (as URLs não mudam).
