import Link from "next/link";
import { Doodle } from "@/components/doodle";
import { HotlineBanner } from "@/components/hotline";
import { BrandBar } from "@/components/nav";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <>
      <BrandBar />
      <main className="rises mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-4 px-4 py-10 text-center">
        <Doodle name="clumsy" />
        <div className="flex w-full flex-col items-center gap-4 rounded-card bg-card p-5">
          <h1 className="text-xl">This page isn&apos;t here.</h1>
          <Link href="/" className={buttonClass("primary")}>
            Go to Kumusta
          </Link>
        </div>
      </main>
      <HotlineBanner />
    </>
  );
}
