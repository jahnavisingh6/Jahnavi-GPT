import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jahnavi GPT",
  description:
    "A friendly personal chatbot that answers questions about Jahnavi using grounded knowledge.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 pb-12 pt-5 sm:px-6 lg:px-8">
          <header className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-full px-5 py-3">
            <Link href="/" className="flex items-center gap-3">
              <div className="brand-mark flex h-11 w-11 items-center justify-center text-sm font-semibold">
                JG
              </div>
              <div>
                <p className="kicker">
                  Jahnavi GPT
                </p>
                <p className="text-sm text-[var(--muted)]">Friendly personal chatbot</p>
              </div>
            </Link>

            <nav className="flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
              <Link className="nav-pill" href="/">
                Chat
              </Link>
              <Link className="nav-pill" href="/knowledge">
                Knowledge map
              </Link>
              <Link className="nav-pill" href="/admin">
                Admin
              </Link>
            </nav>
          </header>

          <div className="flex-1 pt-8">{children}</div>
        </div>
      </body>
    </html>
  );
}
