import { Footer } from "@frontend/components/Footer";

// Páginas com rodapé. A 404 fica fora deste grupo e usa só o layout raiz.
export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      {children}
      <Footer initialYear={new Date().getFullYear()} />
    </>
  );
}
