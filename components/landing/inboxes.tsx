const INBOX = [
  { about: "My shop", subject: "Your sales this week" },
  { about: "Daniel", subject: "Order confirmed", proof: true },
  { about: "Grace", subject: "Do you have this bag in red?" },
  { about: "Daniel", subject: "Payment received", proof: true },
  { about: "Landlord", subject: "Rent for November" },
  { about: "Daniel", subject: "Your order is on the way", proof: true },
  { about: "Ines", subject: "Can I change my address?" },
  { about: "Daniel", subject: "Delivered and signed for", proof: true },
];

function Inbox({ found }: { found: boolean }) {
  return (
    <ul className="flex flex-col rounded-lg bg-paper px-4 py-2 text-ink shadow-slip md:px-6">
      {INBOX.map(({ about, subject, proof }) => (
        <li
          key={subject}
          className="grid grid-cols-[6.5rem_1fr] gap-3 py-2.5 text-sm md:text-base"
        >
          <span className="truncate text-ink-muted">{about}</span>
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
          <h3 className="text-xl font-semibold">Maya on her own</h3>
          <p className="mt-1 text-muted-foreground">
            The proof is in here. So is everything else, and she is running out
            of time.
          </p>
        </figcaption>
      </figure>
      <figure className="flex flex-col gap-5">
        <div className="flex flex-1 items-center rounded-2xl bg-primary p-4 dark:bg-brand-line *:w-full md:p-10">
          <Inbox found />
        </div>
        <figcaption className="max-w-md">
          <h3 className="text-xl font-semibold">Maya with Dispute Desk</h3>
          <p className="mt-1 text-muted-foreground">
            It looks only for emails with Daniel, from around the day he paid.
            It shows her every step, from paid to delivered.
          </p>
        </figcaption>
      </figure>
    </div>
  );
}
