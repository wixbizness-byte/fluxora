import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";
import "./styles/fluxora-tokens.css";

const inter = localFont({
  src: "../public/showcase/inter.woff2", weight: "100 900",
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Fluxora — Create. Ideate. Generate.",
  description: "Curated AI tools, practical workflows, and ready-to-use GPTs designed to move ideas into action.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
