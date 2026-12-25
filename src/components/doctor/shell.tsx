import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Parol, type IconName } from "@/components/art";
import type { Care } from "@/lib/care";
import { DOCTOR, PATIENT } from "@/lib/session-types";
import type { AppState } from "@/lib/state";

const labels = { invited: "Invited", connected: "Connected, no notes yet", ready: "Notes ready" };

function status({ session, reply, ended, stale }: Care, local: AppState) {
  if (!session) return local.approval ? labels.ready : "Not invited yet";
  if (ended) return "Session ended";
  if (reply) return labels[reply.status];
  return stale ? "Status unknown" : "Checking…";
}

const Avatar = ({ letter, soft }: { letter: string; soft?: boolean }) => (
  <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold ${soft ? "bg-accent-soft text-accent-strong" : "bg-accent text-white"}`}>
    {letter}
  </span>
);

const Label = ({ icon, children }: { icon: IconName; children: ReactNode }) => (
  <>
    <Icon name={icon} className="size-5 shrink-0" />
    {children}
  </>
);

const item = "flex min-h-11 items-center gap-2.5 rounded-btn px-2.5";

/** The workspace around the doctor and staff pages: a sidebar, or a top bar on narrow screens. */
export function Shell({ current, care, state, children }: { current: "patient" | "staff"; care: Care; state: AppState; children: ReactNode }) {
  return (
    <div className="min-h-dvh md:flex print:block print:min-h-0">
      <aside className="no-print flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface p-3 md:sticky md:top-0 md:h-dvh md:w-[216px] md:flex-col md:flex-nowrap md:items-stretch md:border-r md:border-b-0">
        <p className="flex items-center gap-2 font-heading text-xl font-bold text-accent-strong md:mb-5 md:px-2">
          <Parol className="w-8" />
          Kumusta
        </p>
        <nav aria-label="Patients" className="order-last flex w-full flex-wrap gap-1 md:order-none md:flex-col">
          <p className={`${item} text-sm font-semibold text-muted max-md:hidden`}>
            <Label icon="people">Patients</Label>
          </p>
          <Link href="/doctor" aria-current={current === "patient" ? "page" : undefined} className={`${item} flex-1 py-1.5 md:flex-none ${current === "patient" ? "bg-accent-soft" : ""}`}>
            <Avatar letter={PATIENT[0]} />
            <span className="min-w-0 leading-snug">
              <span className="block font-semibold">{PATIENT}</span>
              <span role="status" className="block text-xs text-accent-strong">
                {status(care, state)}
              </span>
            </span>
          </Link>
          <Link href="/staff" aria-current={current === "staff" ? "page" : undefined} className={`${item} text-sm font-semibold ${current === "staff" ? "bg-accent-soft text-accent-strong" : "text-muted"}`}>
            <Label icon="clipboard">Staff log</Label>
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2.5 md:mt-auto md:ml-0 md:px-2.5">
          <Avatar letter="L" soft />
          <p className="leading-snug">
            <span className="block text-sm font-semibold">{DOCTOR}</span>
            <span className="block text-xs text-muted">Demo data</span>
          </p>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 print:p-0">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 print:gap-2">{children}</div>
      </main>
    </div>
  );
}
