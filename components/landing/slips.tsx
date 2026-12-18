import type { ReactNode } from "react";
import { Slip } from "@/components/slip";

export function DisputeSlip({ className }: { className?: string }) {
  return (
    <Slip className={className}>
      <p className="font-semibold">Payment disputed</p>
      <p className="mt-3 text-4xl font-semibold tracking-tight text-ink-loss">
        -$146.00
      </p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-ink-muted">Customer</dt>
        <dd>Priya Raman</dd>
        <dt className="text-ink-muted">Claim</dt>
        <dd>Product not received</dd>
        <dt className="text-ink-muted">Answer in</dt>
        <dd>9 days</dd>
      </dl>
    </Slip>
  );
}

type EmailSlipProps = {
  from: string;
  subject: string;
  children: ReactNode;
  className?: string;
};

export function EmailSlip({
  from,
  subject,
  children,
  className,
}: EmailSlipProps) {
  return (
    <Slip className={className}>
      <p className="text-sm text-ink-muted">{from}</p>
      <p className="font-semibold">{subject}</p>
      <p className="mt-2 text-lg leading-relaxed">{children}</p>
    </Slip>
  );
}
