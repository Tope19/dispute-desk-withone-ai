import type { ReactNode } from "react";
import { Slip } from "@/components/slip";

export function DisputeSlip({ className }: { className?: string }) {
  return (
    <Slip className={className}>
      <p className="font-semibold">Money taken back</p>
      <p className="mt-3 text-4xl font-semibold tracking-tight text-ink-loss">
        -$120.00
      </p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-ink-muted">Customer</dt>
        <dd>Daniel Reyes</dd>
        <dt className="text-ink-muted">Reason</dt>
        <dd>&ldquo;It never came&rdquo;</dd>
        <dt className="text-ink-muted">Reply in</dt>
        <dd>9 days</dd>
      </dl>
    </Slip>
  );
}

type EmailSlipProps = {
  date: string;
  subject: string;
  children: ReactNode;
  className?: string;
};

export function EmailSlip({
  date,
  subject,
  children,
  className,
}: EmailSlipProps) {
  return (
    <Slip className={className}>
      <p className="text-sm text-ink-muted">{date}</p>
      <p className="font-semibold">{subject}</p>
      <p className="mt-2 text-lg leading-relaxed">{children}</p>
    </Slip>
  );
}
