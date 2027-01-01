"use client";

import { useSyncExternalStore } from "react";

const EMAIL = "fdesiqueira.ti@gmail.com";

// O ano não muda com a página aberta o bastante para valer uma assinatura.
const subscribe = () => () => {};
const getBrowserYear = () => new Date().getFullYear();

export function Footer({ initialYear }: { initialYear: number }) {
  // As páginas são geradas no build: hidrata com o ano do servidor e troca
  // para o do navegador, para o rodapé não ficar parado no ano do build.
  const year = useSyncExternalStore(subscribe, getBrowserYear, () => initialYear);

  return (
    <footer className="sticky bottom-0 mt-auto bg-background px-6 py-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
      © {year} · Criado por Fernando de Siqueira ·{" "}
      <a href={`mailto:${EMAIL}`} className="underline">
        {EMAIL}
      </a>
    </footer>
  );
}
