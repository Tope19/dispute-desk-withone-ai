const INBOX = [
  { from: "Shopfront", subject: "Your weekly sales report" },
  { from: "Mateo Cruz", subject: "Wholesale pricing for 40 lamps?" },
  { from: "Priya Raman", subject: "Got it, thank you!", proof: true },
  { from: "Parcel updates", subject: "3 parcels are out for delivery" },
  { from: "Ines Falk", subject: "Can I change my shade color?" },
  { from: "You", subject: "Order #2208 was delivered", proof: true },
  { from: "Accounts", subject: "November invoice attached" },
];

function Inbox({ found }: { found: boolean }) {
  return (
    <ul className="flex flex-col rounded-lg bg-paper px-4 py-2 text-ink shadow-slip md:px-6">
      {INBOX.map(({ from, subject, proof }) => (
        <li
          key={subject}
          className="grid grid-cols-[6.5rem_1fr] gap-3 py-2.5 text-sm md:text-base"
        >
          <span className="truncate text-ink-muted">{from}</span>
          <span className={found && !proof ? "text-ink-muted" : ""}>
            <span className={found && proof ? "marker font-semibold" : ""}>
              {subject}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The problem and the answer: one inbox, shown twice. */
export function Inboxes() {
  return (
    <div className="grid gap-x-6 gap-y-12 lg:grid-cols-2">
      <figure className="flex flex-col gap-5">
        <div className="flex flex-1 items-center rounded-2xl bg-muted p-4 *:w-full md:p-10">
          <Inbox found={false} />
        </div>
        <figcaption className="max-w-md">
          <h3 className="text-xl font-semibold">On your own</h3>
          <p className="mt-1 text-muted-foreground">
            The proof is in here. So is everything else, and the deadline is
            running.
          </p>
        </figcaption>
      </figure>
      <figure className="flex flex-col gap-5">
        <div className="flex flex-1 items-center rounded-2xl bg-primary p-4 dark:bg-brand-line *:w-full md:p-10">
          <Inbox found />
        </div>
        <figcaption className="max-w-md">
          <h3 className="text-xl font-semibold">With Dispute Desk</h3>
          <p className="mt-1 text-muted-foreground">
            It looks only for this customer, around the date of the charge, and
            shows you what could help.
          </p>
        </figcaption>
      </figure>
    </div>
  );
}
