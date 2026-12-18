import type { ReactNode } from "react";

/** The shared page width. */
export const WIDTH = "mx-auto w-full max-w-6xl px-5 md:px-8";

/** The green strip that opens every page in the app. Plain when printed. */
export function Band({ children }: { children: ReactNode }) {
  return (
    <div className="bg-brand text-brand-foreground print:bg-transparent print:text-black">
      <div className={`${WIDTH} pt-6 pb-10 md:pb-12`}>{children}</div>
    </div>
  );
}
