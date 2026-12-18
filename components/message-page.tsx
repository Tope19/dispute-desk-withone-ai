import type { ReactNode } from "react";
import { Band } from "./band";

type Props = { title: string; text: string; children: ReactNode };

/** A whole page with one message and one way out. */
export function MessagePage({ title, text, children }: Props) {
  return (
    <main>
      <Band>
        <section className="flex flex-col items-start gap-6 py-16 md:py-24">
          <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-6xl">
            {title}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-brand-muted">
            {text}
          </p>
          {children}
        </section>
      </Band>
    </main>
  );
}
