"use client";

import { Parol } from "@/components/art";
import { Heading } from "@/components/focus";
import { HotlineBanner } from "@/components/hotline";
import { Icon } from "@/components/icon";
import { BrandBar } from "@/components/nav";
import { Button } from "@/components/ui";

export default function Error({ retry }: { retry: () => void }) {
  return (
    <>
      <BrandBar />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-4 py-10 text-center">
        <Parol className="w-28" />
        <Heading className="text-2xl">Something went wrong.</Heading>
        <Button onClick={() => retry()}>
          <Icon name="retry" className="size-5" />
          Try again
        </Button>
      </main>
      <HotlineBanner />
    </>
  );
}
