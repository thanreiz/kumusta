import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Logo, type IconName } from "@/components/art";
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

const Label = ({ icon, children }: { icon: IconName; children: ReactNode }) => (
  <>
    <Icon name={icon} className="size-5 shrink-0" />
    {children}
  </>
);

const item = "flex min-h-11 items-center gap-2.5 rounded-field px-2.5 text-sm";
const look = (on: boolean) => (on ? "bg-night-raised text-on-night" : "text-on-night-muted hover:bg-night-raised hover:text-on-night");

/** The workspace around the doctor and staff pages: a dark sidebar, or a top bar on narrow screens. */
export function Shell({ current, care, state, children }: { current: "patient" | "staff"; care: Care; state: AppState; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col wide:flex-row print:block">
      <aside className="no-print flex shrink-0 flex-wrap items-center gap-2 bg-night px-4 py-2 text-on-night wide:sticky wide:top-0 wide:h-dvh wide:w-54 wide:flex-col wide:flex-nowrap wide:items-stretch wide:gap-6 wide:px-3 wide:py-5">
        <p className="flex items-center gap-2 font-heading text-xl leading-none font-extrabold tracking-[-0.02em] wide:px-2">
          <Logo />
        </p>
        <nav aria-label="Patients" className="order-last flex w-full flex-wrap gap-1 wide:order-none wide:flex-col">
          <Link href="/doctor" aria-current={current === "patient" ? "page" : undefined} className={`${item} flex-1 py-1.5 wide:flex-none ${look(current === "patient")}`}>
            <Label icon="people">
              <span className="min-w-0 leading-snug">
                <span className="block font-semibold">{PATIENT}</span>
                <span role="status" className="block text-xs">
                  {status(care, state)}
                </span>
              </span>
            </Label>
          </Link>
          <Link href="/staff" aria-current={current === "staff" ? "page" : undefined} className={`${item} ${look(current === "staff")}`}>
            <Label icon="clipboard">Staff log</Label>
          </Link>
        </nav>
        <p className="ml-auto text-right text-xs leading-snug text-on-night-muted wide:mt-auto wide:ml-0 wide:px-2.5 wide:text-left">
          <span className="block font-semibold text-on-night">{DOCTOR}</span>
          Demo data
        </p>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-4 px-4 pb-8 wide:px-8 print:block print:p-0">{children}</main>
    </div>
  );
}
