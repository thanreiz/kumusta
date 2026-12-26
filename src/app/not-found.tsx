import Link from "next/link";
import { Parol } from "@/components/art";
import { HotlineBanner } from "@/components/hotline";
import { BrandBar } from "@/components/nav";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <BrandBar />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-4 py-10 text-center">
        <Parol look="awake" className="w-28" />
        <h1 className="text-2xl">This page isn&apos;t here.</h1>
        <Link href="/" className={buttonClass("primary")}>
          Go to Kumusta
        </Link>
      </main>
      <HotlineBanner />
    </>
  );
}
