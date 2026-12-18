import type { ReactNode } from "react";

/** A piece of paper on the desk. Looks the same in light and dark. */
export function Slip({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`rounded-lg bg-paper p-5 text-ink shadow-slip ${className}`}
    >
      {children}
    </div>
  );
}
