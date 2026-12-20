import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";

export const REPO = "https://github.com/Tope19/dispute-desk-withone-ai";

const PARTS = [
  {
    title: "Connect with exact actions",
    body: "The app asks for seven actions, not full access. People can allow less.",
    file: "one.connect.ts",
  },
  {
    title: "Every call checked by One",
    body: "One function makes every call, logs it, and explains when One blocks it.",
    file: "lib/one.ts",
  },
  {
    title: "Events through Relay",
    body: "Each event is checked for a real signature and handled only once.",
    file: "lib/relay.ts",
  },
];

/** For developers: the three parts of One this app uses, and where to look. */
export function BuiltOnOne() {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {PARTS.map(({ title, body, file }) => (
        <li
          key={title}
          className="flex flex-col items-start rounded-2xl border bg-card p-5"
        >
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="mt-1 mb-4 text-muted-foreground">{body}</p>
          <a
            href={`${REPO}/blob/main/${file}`}
            className="mt-auto inline-flex items-center gap-1 font-mono text-sm underline"
          >
            {file}
            <ArrowUpRightIcon aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
