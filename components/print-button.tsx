"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      className="rounded-lg bg-foreground px-4 py-2 font-medium text-background"
      onClick={() => window.print()}
    >
      Print or save as PDF
    </button>
  );
}
