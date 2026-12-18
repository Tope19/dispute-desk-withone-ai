"use client";

import { MessagePage } from "@/components/message-page";
import { Button } from "@/components/ui/button";

/** Catches anything a page didn't handle, such as a database outage. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <MessagePage
      title="Something went wrong"
      text="We couldn't load this page. Loading it again won't send anything to the bank."
    >
      <Button
        type="button"
        size="lg"
        className="bg-marker text-ink hover:bg-marker"
        onClick={retry}
      >
        Try again
      </Button>
    </MessagePage>
  );
}
