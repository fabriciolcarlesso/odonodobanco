import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "O Dono do Banco",
  description: "Monte a identidade do seu time de futebol.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
