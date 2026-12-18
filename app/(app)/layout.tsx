import Link from "next/link";
import type { ReactNode } from "react";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bg-brand text-brand-foreground print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 md:px-8">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Dispute Desk
          </Link>
          <nav aria-label="Main" className="flex gap-6 text-sm">
            <Link href="/dashboard" className="hover:underline">
              Dashboard
            </Link>
            <Link href="/dashboard#access" className="hover:underline">
              Your safety
            </Link>
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
