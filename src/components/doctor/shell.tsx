import Link from "next/link";
import type { ReactNode } from "react";
import { GoldLines, Logo } from "@/components/art";
import { Icon } from "@/components/icon";
import { staffLogs, type Care } from "@/lib/care";
import { DOCTOR, PATIENT } from "@/lib/session-types";
import type { Approval, AppState } from "@/lib/state";
import { CameUp, Initial, Who } from "./patient";

const labels = { invited: "Invited", connected: "Connected, no notes yet", ready: "Notes ready" };

function status({ session, reply, ended, stale }: Care, local: AppState) {
  if (!session) return local.approval ? labels.ready : "Not invited yet";
  if (ended) return "Session ended";
  if (reply) return reply.status === "connected" && session.ready ? "Waiting for a new OK" : labels[reply.status];
  return stale ? "Status unknown" : "Checking…";
}

const item = "flex min-h-11 items-center gap-2.5 rounded-field px-2.5 text-sm transition-colors";
/** The current page: green text on a phone, a darker pill in the panel. */
const look = (on: boolean) =>
  on
    ? "text-accent-strong wide:bg-deep-raised wide:text-on-deep"
    : "text-muted hover:text-ink wide:text-on-deep-muted wide:hover:bg-deep-raised wide:hover:text-on-deep";
/** On a phone the two ends of the top row are grey squares. */
const square = "max-wide:size-11 max-wide:shrink-0 max-wide:justify-center max-wide:rounded-xl max-wide:bg-card max-wide:px-0";

type Props = {
  current: "patient" | "staff";
  care: Care;
  state: AppState;
  /** The approval that is this page's content. Only then does the panel count it. */
  approval?: Approval | null;
  children: ReactNode;
};

/**
 * The workspace around the doctor and staff pages: a green panel on a computer, one slim row on a phone.
 * The row keeps its upper middle free, where the page's title sits (see Band in header.tsx).
 */
export function Shell({ current, care, state, approval = null, children }: Props) {
  const { alerts, requests } = staffLogs(care, state);
  const logged = alerts.length + requests.length;
  return (
    <div className="flex flex-1 flex-col wide:flex-row print:block">
      <aside className="no-print relative shrink-0 wide:sticky wide:top-0 wide:h-dvh wide:w-72 wide:overflow-y-auto wide:bg-deep wide:text-on-deep wide:[--color-focus:var(--color-focus-deep)]">
        {/* Only the lines at the bottom: the ones at the top would cross the words. */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden max-wide:hidden [&_path:nth-child(-n+8)]:hidden">
          <GoldLines />
        </div>
        <div className="relative flex items-start gap-2 px-4 pt-2 wide:min-h-full wide:flex-col wide:items-stretch wide:gap-6 wide:px-5 wide:py-6">
          {/* On a phone only the mark shows. The name stays for screen readers. */}
          <Link href="/demo" aria-label="Kumusta demo" className={`flex min-h-11 min-w-11 items-center gap-2 text-[0px] leading-none font-semibold tracking-[-0.015em] wide:rounded-field wide:px-2 wide:text-xl ${square}`}>
            <Logo />
          </Link>
          <div className="rises flex flex-col gap-6 px-2 [--at:120ms] max-wide:hidden">
            <div className="flex flex-col items-start gap-3">
              <Initial />
              <Who approval={approval} quiet="text-on-deep-muted" time="mt-0.5" />
            </div>
            {approval ? <CameUp approval={approval} pill="bg-surface text-accent" /> : null}
          </div>
          <nav aria-label="Patients" className="flex min-w-0 flex-1 items-start gap-2 wide:flex-none wide:flex-col wide:items-stretch wide:gap-1">
            {/* On a phone the patient and the status are the line under the title. */}
            <Link href="/doctor" aria-current={current === "patient" ? "page" : undefined} className={`${item} min-w-0 flex-1 max-wide:min-h-13 max-wide:items-end max-wide:justify-center wide:flex-none wide:py-1.5 ${look(current === "patient")}`}>
              <Icon name="people" filled={current === "patient"} className="size-5.5 max-wide:hidden" />
              <span className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-1.5 text-center leading-snug max-wide:text-xs wide:block wide:text-left">
                <span className="block font-semibold">
                  <span className="wide:hidden">{PATIENT} ·</span>
                  <span className="max-wide:hidden">Patient</span>
                </span>
                <span role="status" className="block text-xs">
                  {status(care, state)}
                </span>
              </span>
            </Link>
            <Link href="/staff" aria-current={current === "staff" ? "page" : undefined} className={`${item} relative shrink-0 font-semibold ${square} ${look(current === "staff")}`}>
              <Icon name="clipboard" filled={current === "staff"} className="size-5.5" />
              <span className="max-wide:sr-only">Staff log{logged ? ` (${logged})` : ""}</span>
              {logged ? <span aria-hidden="true" className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-danger wide:hidden" /> : null}
            </Link>
          </nav>
          <p className="hidden rounded-field px-2.5 py-1 text-xs leading-snug text-on-deep-muted wide:mt-auto wide:block wide:w-fit wide:bg-deep">
            <span className="block font-semibold text-on-deep">{DOCTOR}</span>
            Demo data
          </p>
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-4 px-4 pb-8 wide:px-8 print:block print:p-0">{children}</main>
    </div>
  );
}
