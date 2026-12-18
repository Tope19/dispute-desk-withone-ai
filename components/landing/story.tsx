const STORY = [
  {
    when: "November 2",
    title: "Daniel buys a bag",
    body: "He pays by card. Maya's shop emails him a receipt.",
    money: "+$120",
  },
  {
    when: "November 6",
    title: "The bag arrives",
    body: "Daniel signs for it at the door. He gets an email that says “Delivered”.",
    money: "+$120",
  },
  {
    when: "November 27",
    title: "He wants his money back",
    body: "He tells his bank the bag never came. The bank takes the money from Maya.",
    money: "-$120",
  },
  {
    when: "Now",
    title: "Maya has to prove it",
    body: "She has a few days to reply. If she doesn't, Daniel keeps the bag and the money.",
    money: "?",
  },
];

/** One sale, from paid to taken back. */
export function Story() {
  return (
    <ol className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
      {STORY.map(({ when, title, body, money }) => (
        <li key={when} className="flex flex-col border-t-2 border-input pt-5">
          <p
            className={`text-5xl font-semibold tracking-tight ${
              money.startsWith("-") ? "text-destructive" : ""
            }`}
          >
            {money}
          </p>
          <p className="mt-6 text-sm text-muted-foreground">{when}</p>
          <h3 className="mt-1 text-xl font-semibold">{title}</h3>
          <p className="mt-1 text-muted-foreground">{body}</p>
        </li>
      ))}
    </ol>
  );
}
