"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Band, Logo } from "@/components/art";
import { Heading } from "@/components/focus";
import { Icon } from "@/components/icon";
import { topTag } from "@/components/page-top";
import { staffLogs, type Care } from "@/lib/care";
import { consultAt } from "@/lib/notes";
import { DOCTOR, PATIENT } from "@/lib/session-types";
import type { Approval, AppState } from "@/lib/state";
import { formatWhen } from "@/lib/time";
import { cameUp } from "./patient";

const labels = { invited: "Invited", connected: "Connected, no notes yet", ready: "Notes ready" };

function status({ session, reply, ended, stale }: Care, local: AppState) {
  if (!session) return local.approval ? labels.ready : local.consentAt ? "No notes yet" : "Not invited yet";
  if (ended) return "Session ended";
  if (reply) return reply.status === "connected" && session.ready ? "Waiting for a new OK" : labels[reply.status];
  return stale ? "Status unknown" : "Checking…";
}

/** The title already says these, so the line stays for screen readers only. */
const said = new Set(["Not invited yet", "No notes yet", "Invited", "Connected, no notes yet", "Notes ready", "Session ended"]);

const link = "relative flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-colors wide:px-4";
const look = (on: boolean) => (on ? "bg-deep-raised text-on-deep" : "text-on-deep-muted hover:bg-deep-raised hover:text-on-deep");

type Props = {
  current: "patient" | "staff";
  care: Care;
  state: AppState;
  title: string;
  step?: string;
  /** Set: the top shows the check-in counts, what came up and Print. */
  approval?: Approval | null;
  children: ReactNode;
};

/** The top of every doctor and staff page: a green band like the patient pages, then the cards that overlap its lower edge. */
export function Shell({ current, care, state, title, step, approval = null, children }: Props) {
  const { alerts, requests } = staffLogs(care, state);
  const logged = alerts.length + requests.length;
  const now = status(care, state);
  const found = approval ? cameUp(approval) : [];
  const print = "print:rounded-none print:bg-transparent print:p-0 print:text-ink";
  return (
    <div className="flex flex-1 flex-col print:block">
      <Band left="w-[calc(50%-35rem)] mask-[linear-gradient(to_right,black_30%,transparent)]" right="w-[calc(50%-18rem)]" className={`pb-22 wide:pt-4 wide:pb-25 ${print}`}>
        <div className="relative mx-auto max-w-[68rem] wrap-anywhere">
          <div className="no-print flex items-center justify-between gap-2">
            <Link href="/tour" aria-label="Kumusta, how it works" className="flex min-h-11 min-w-11 items-center gap-2 text-[0px] leading-none font-semibold tracking-[-0.015em] wide:text-[1.625rem]">
              <Logo />
            </Link>
            <nav aria-label="Pages" className="flex items-center gap-1">
              <Link href="/doctor" aria-current={current === "patient" ? "page" : undefined} className={`${link} ${look(current === "patient")}`}>
                <Icon name="people" filled={current === "patient"} className="size-5.5" />
                <span className="max-wide:sr-only">Patient</span>
              </Link>
              <Link href="/staff" aria-current={current === "staff" ? "page" : undefined} className={`${link} ${look(current === "staff")}`}>
                <Icon name="clipboard" filled={current === "staff"} className="size-5.5" />
                <span className="max-wide:sr-only">
                  Staff log{logged ? <span className="sr-only"> ({logged})</span> : null}
                </span>
                {logged ? (
                  <span aria-hidden="true" className="absolute top-0.5 right-0.5 grid min-w-5 place-items-center rounded-full bg-surface px-1 text-[0.8125rem] font-bold text-accent wide:static">
                    {logged}
                  </span>
                ) : null}
              </Link>
              <p className="ml-2 hidden rounded-2xl bg-deep-raised px-3 py-1.5 text-sm font-semibold wide:block">{DOCTOR}</p>
            </nav>
          </div>
          <div className="mt-2 flex flex-col gap-3 wide:mt-5 wide:flex-row wide:items-center wide:justify-between print:mt-0">
            <Heading polite step={step} className="text-[2rem] tracking-[-0.02em] wide:text-4xl print:text-xl">
              {title}
            </Heading>
            <div className="flex flex-wrap items-center gap-2 text-sm wide:max-w-[38rem] wide:justify-end print:text-ink">
              <p className="hidden font-semibold print:block">{PATIENT} ·</p>
              {current === "patient" ? (
                <p className={`${topTag} print:p-0`}>
                  <Icon name="consult" className="size-4.5 print:hidden" />
                  {formatWhen(consultAt)}
                </p>
              ) : null}
              <p role="status" className={said.has(now) ? "sr-only" : `${topTag} print:hidden`}>
                {now}
              </p>
              {approval ? (
                <p className={`${topTag} print:p-0`}>
                  {approval.entries.length} check-ins shared · {approval.removedCount} withheld
                </p>
              ) : null}
              {approval ? (
                <button type="button" onClick={() => window.print()} className="no-print inline-flex min-h-11 items-center gap-2 rounded-2xl bg-surface px-4 font-semibold text-accent hover:bg-accent-soft max-wide:hidden">
                  <Icon name="print" className="size-5" />
                  Print
                </button>
              ) : null}
            </div>
          </div>
          {found.length ? (
            <section aria-label="What came up" className="no-print mt-3 text-sm text-on-deep-muted">
              <p>
                Came up: <span className="font-semibold text-on-deep">{found.join(", ")}</span>
              </p>
            </section>
          ) : null}
        </div>
      </Band>
      <main className="relative mx-auto -mt-17 flex w-full min-w-0 max-w-[70rem] flex-1 flex-col gap-4 px-4 pb-8 wide:-mt-19 print:mt-0 print:block print:p-0">{children}</main>
    </div>
  );
}
