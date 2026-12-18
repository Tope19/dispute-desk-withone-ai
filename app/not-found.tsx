import Link from "next/link";
import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <MessagePage
      title="We can't find that page"
      text="The link may be old, or the case may belong to another account."
    >
      <Button asChild size="lg" className="bg-marker text-ink hover:bg-marker">
        <Link href="/dashboard">Go to your dashboard</Link>
      </Button>
    </MessagePage>
  );
}
