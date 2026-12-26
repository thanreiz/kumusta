import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/art";
import { Icon } from "@/components/icon";
import { staffLogs, type Care } from "@/lib/care";
import { DOCTOR, PATIENT } from "@/lib/session-types";
import type { AppState } from "@/lib/state";

const labels = { invited: "Invited", connected: "Connected, no notes yet", ready: "Notes ready" };

function status({ session, reply, ended, stale }: Care, local: AppState) {
  if (!session) return local.approval ? labels.ready : "Not invited yet";
  if (ended) return "Session ended";
  if (reply) return reply.status === "connected" && session.ready ? "Waiting for a new OK" : labels[reply.status];
  return stale ? "Status unknown" : "Checking…";
}

const item = "flex min-h-11 items-center gap-2.5 rounded-field px-2.5 text-sm";
/** The pill behind the current page is for the sidebar. The phone row is too small for it. */
const look = (on: boolean) => (on ? "text-on-night wide:bg-night-raised" : "text-on-night-muted hover:bg-night-raised hover:text-on-night");

/** The workspace around the doctor and staff pages: a dark sidebar, or one row on a phone. */
export function Shell({ current, care, state, children }: { current: "patient" | "staff"; care: Care; state: AppState; children: ReactNode }) {
  const { alerts, requests } = staffLogs(care, state);
  const logged = alerts.length + requests.length;
  return (
    <div className="flex flex-1 flex-col wide:flex-row print:block">
      <aside className="no-print flex shrink-0 items-center gap-1 bg-night px-4 pt-2 text-on-night wide:sticky wide:top-0 wide:h-dvh wide:w-54 wide:flex-col wide:items-stretch wide:gap-6 wide:px-3 wide:py-5">
        {/* On a phone only the mark shows. The name stays for screen readers. */}
        <Link href="/demo" aria-label="Kumusta demo" className="flex min-h-11 min-w-11 items-center gap-2 rounded-field font-heading text-[0px] leading-none font-extrabold tracking-[-0.02em] wide:px-2 wide:text-xl">
          <Logo />
        </Link>
        <nav aria-label="Patients" className="flex min-w-0 flex-1 items-center gap-1 wide:flex-none wide:flex-col wide:items-stretch">
          <Link href="/doctor" aria-current={current === "patient" ? "page" : undefined} className={`${item} min-w-0 flex-1 py-1.5 wide:flex-none ${look(current === "patient")}`}>
            <Icon name="people" filled={current === "patient"} className="size-5.5 max-wide:hidden" />
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 leading-snug wide:block">
              <span className="block font-semibold">{PATIENT}</span>
              <span role="status" className="block text-xs">
                {status(care, state)}
              </span>
            </span>
          </Link>
          <Link href="/staff" aria-current={current === "staff" ? "page" : undefined} className={`${item} shrink-0 ${look(current === "staff")} max-wide:underline max-wide:underline-offset-4`}>
            <Icon name="clipboard" filled={current === "staff"} className="size-5.5 max-wide:hidden" />
            Staff log{logged ? ` (${logged})` : ""}
          </Link>
        </nav>
        <p className="hidden text-xs leading-snug text-on-night-muted wide:mt-auto wide:block wide:px-2.5">
          <span className="block font-semibold text-on-night">{DOCTOR}</span>
          Demo data
        </p>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-4 px-4 pb-8 wide:px-8 print:block print:p-0">{children}</main>
    </div>
  );
}
