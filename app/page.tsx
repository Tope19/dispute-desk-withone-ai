import { Suspense } from "react";
import { ConnectApps } from "@/components/connect-apps";
import { isConnected } from "@/lib/one";
import { currentUserId } from "@/lib/session";

async function ConnectStatus() {
  const userId = await currentUserId();
  return <ConnectApps connected={userId ? await isConnected(userId) : false} />;
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold tracking-tight">Dispute Desk</h1>
      <p className="text-lg">
        When a customer disputes a charge, Dispute Desk builds your evidence
        from your own inbox. Nothing goes to Stripe until you sign off.
      </p>
      <Suspense fallback={<p>Checking your connection…</p>}>
        <ConnectStatus />
      </Suspense>
    </main>
  );
}
