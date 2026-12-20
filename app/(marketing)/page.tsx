import { CheckIcon, ProhibitIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Suspense } from "react";
import { WIDTH } from "@/components/band";
import { ConnectApps } from "@/components/connect-apps";
import { BuiltOnOne, REPO } from "@/components/landing/built-on-one";
import { LandingDemo } from "@/components/landing/demo";
import { Inboxes } from "@/components/landing/inboxes";
import { Story } from "@/components/landing/story";
import { DisputeSlip, EmailSlip } from "@/components/landing/slips";
import { isConnected } from "@/lib/one";
import { currentUserId } from "@/lib/session";

const HEADING =
  "max-w-3xl text-3xl leading-[1.1] font-semibold tracking-tight text-balance md:text-5xl";

async function ConnectStatus({ tone }: { tone: "marker" | "ink" }) {
  const userId = await currentUserId();
  // If the database can't be reached, the page still works.
  const connected = userId
    ? await isConnected(userId).catch(() => false)
    : false;
  if (!connected) {
    return <ConnectApps connected={false} returnTo="/dashboard" tone={tone} />;
  }
  return (
    <Link
      href="/dashboard"
      className={`inline-flex h-12 items-center rounded-lg px-5 font-semibold active:translate-y-px ${
        tone === "marker" ? "bg-marker text-ink" : "bg-ink text-paper"
      }`}
    >
      Open your dashboard
    </Link>
  );
}

function Connect({ tone }: { tone: "marker" | "ink" }) {
  return (
    <div className="min-h-12">
      <Suspense fallback={<p role="status">Checking your connection…</p>}>
        <ConnectStatus tone={tone} />
      </Suspense>
    </div>
  );
}

function Hero() {
  return (
    <div className="bg-brand text-brand-foreground">
      <header className={`${WIDTH} flex h-16 items-center justify-between`}>
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Dispute Desk
        </Link>
        <nav aria-label="Main" className="flex gap-6 text-sm">
          <a href="#how" className="hidden hover:underline sm:block">
            How it works
          </a>
          <a href="#access" className="hover:underline">
            Your safety
          </a>
          <Link href="/dashboard" className="hover:underline">
            Dashboard
          </Link>
        </nav>
      </header>

      <div className={`${WIDTH} pt-10 md:pt-14`}>
        <h1 className="text-[2.6rem] leading-[1.06] font-semibold tracking-[-0.035em] sm:text-6xl lg:text-[4.9rem]">
          <span className="block">They said it never arrived.</span>
          <span className="block">
            Your inbox says{" "}
            <span className="marker marker-draw inline-block rounded-md pb-[0.08em] leading-[0.95] whitespace-nowrap [animation-delay:400ms]">
              it did.
            </span>
          </span>
        </h1>
        <div className="mt-8 grid gap-12 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-8 lg:col-span-5">
            <p className="text-lg leading-relaxed text-pretty text-brand-muted md:text-xl">
              A customer gets their order, then asks the bank for their money
              back. Dispute Desk finds the emails that prove you delivered.
            </p>
            <Connect tone="marker" />
          </div>
          {/* Hangs over the edge of the band, like papers on a desk. */}
          <div className="relative -mb-16 flex flex-col gap-4 lg:col-span-7 lg:-mb-24 lg:block lg:h-[25rem]">
            <DisputeSlip className="lg:absolute lg:top-2 lg:left-0 lg:w-70 lg:-rotate-3" />
            <EmailSlip
              date="November 2"
              subject="Order confirmed"
              className="hidden lg:absolute lg:top-8 lg:right-0 lg:block lg:w-80 lg:rotate-2"
            >
              Payment received: $120.00
            </EmailSlip>
            <EmailSlip
              date="November 6"
              subject="Your order was delivered"
              className="lg:absolute lg:right-10 lg:bottom-0 lg:w-[27rem] lg:-rotate-1"
            >
              <span className="marker marker-draw [animation-delay:1000ms]">
                Signed for by D. Reyes
              </span>{" "}
              at 2:12 PM.
            </EmailSlip>
          </div>
        </div>
      </div>
    </div>
  );
}

const LEDGER = [
  {
    title: "What it can do",
    icon: CheckIcon,
    items: [
      "See who asked for their money back, and for which order",
      "Add your proof to the case",
      "Search and read your Gmail",
    ],
  },
  {
    title: "What it is blocked from",
    icon: ProhibitIcon,
    items: [
      "Sending or deleting your emails",
      "Charging or refunding your customers",
      "Moving your money",
    ],
  },
  {
    title: "What it will never do",
    icon: ProhibitIcon,
    items: [
      "Open a full email. It reads only the short preview",
      "Choose an email for you",
      "Send anything before you say yes",
    ],
  },
];

function Access() {
  return (
    <section
      id="access"
      className="bg-brand py-20 text-brand-foreground md:py-28"
    >
      <div className={`${WIDTH} flex flex-col gap-12`}>
        <h2 className={HEADING}>
          It looks in your email, so you set the rules.
        </h2>
        <div className="grid gap-10 md:grid-cols-3 md:gap-8">
          {LEDGER.map(({ title, icon: Icon, items }) => (
            <div
              key={title}
              className="flex flex-col gap-4 border-t border-brand-line pt-5"
            >
              <h3 className="text-xl font-semibold">{title}</h3>
              <ul className="flex flex-col gap-3 text-brand-muted">
                {items.map((item) => (
                  <li key={item} className="flex gap-3">
                    <Icon aria-hidden weight="bold" className="mt-1 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="grid items-center gap-6 rounded-2xl bg-paper p-6 text-ink md:grid-cols-2 md:p-10">
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">
              Try it yourself
            </h3>
            <p className="mt-2 max-w-md text-ink-muted">
              Your dashboard has a button that tries to send an email from your
              Gmail. One, the service that guards your accounts, stops it.
            </p>
          </div>
          <pre className="overflow-x-auto rounded-lg bg-brand p-5 font-mono text-sm leading-relaxed text-brand-foreground">
            {"Gmail: send email\nHTTP 403\n"}
            <span className="marker">blockedByGrant: true</span>
          </pre>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        <section
          className={`${WIDTH} flex flex-col gap-12 pt-36 pb-20 md:pt-48 md:pb-28`}
        >
          <div className="flex flex-col gap-5">
            <h2 className={HEADING}>
              Maya sells bags online. This happened to her.
            </h2>
            <p className="max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
              It is called a chargeback. It can happen to anyone who sells
              online, even when they did everything right.
            </p>
          </div>
          <Story />
          <div className="mt-12 flex flex-col gap-10 md:mt-20">
            <h2 className={HEADING}>
              The proof is in her emails. She just has to find it.
            </h2>
            <Inboxes />
          </div>
        </section>

        <section id="how" className="bg-card py-20 md:py-28">
          <div className={`${WIDTH} flex flex-col gap-12`}>
            <h2 className={HEADING}>
              <span className="block">It finds the proof.</span>{" "}
              <span className="block">You decide what to send.</span>
            </h2>
            <LandingDemo />
          </div>
        </section>

        <Access />

        <section className="bg-marker py-20 text-ink md:py-28">
          <div className={`${WIDTH} flex flex-col items-start gap-6`}>
            <h2 className={HEADING}>You sent the order. Keep your money.</h2>
            <p className="max-w-xl text-lg leading-relaxed">
              Connect your shop&apos;s Stripe and Gmail before the next
              chargeback. You can take back access at any time.
            </p>
            <Connect tone="ink" />
          </div>
        </section>

        <section id="developers" className="py-16 md:py-20">
          <div className={`${WIDTH} flex flex-col gap-8`}>
            <div className="flex flex-col gap-3">
              <h2 className="text-2xl font-semibold tracking-tight md:text-4xl">
                How it&apos;s built on One
              </h2>
              <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
                Building something similar? Follow the{" "}
                <a href={`${REPO}/blob/main/GUIDE.md`} className="underline">
                  step-by-step guide
                </a>{" "}
                or read the{" "}
                <a href={REPO} className="underline">
                  code on GitHub
                </a>
                .
              </p>
            </div>
            <BuiltOnOne />
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div
          className={`${WIDTH} flex flex-col gap-4 py-8 text-sm md:flex-row md:items-center md:justify-between`}
        >
          <p>
            Built on{" "}
            <a href="https://www.withone.ai" className="underline">
              One
            </a>
          </p>
          <p className="text-muted-foreground">
            This is a demo. It works with test payments only.
          </p>
          <a href={REPO} className="underline">
            Source code
          </a>
        </div>
      </footer>
    </>
  );
}
