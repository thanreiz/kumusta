"use client";

import { Doodle } from "@/components/doodle";
import { Heading } from "@/components/focus";
import { HotlineBanner } from "@/components/hotline";
import { Icon } from "@/components/icon";
import { BrandBar } from "@/components/nav";
import { Button } from "@/components/ui";

export default function Error({ retry }: { retry: () => void }) {
  return (
    <>
      <BrandBar />
      <main className="rises mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-4 py-10 text-center">
        <Doodle name="clumsy" />
        <div className="flex w-full flex-col items-center gap-4 rounded-card bg-card p-5">
          <Heading className="text-xl">Something went wrong.</Heading>
          <Button onClick={() => retry()}>
            <Icon name="retry" className="size-5" />
            Try again
          </Button>
        </div>
      </main>
      <HotlineBanner />
    </>
  );
}
