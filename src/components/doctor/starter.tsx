import { MoodFace } from "@/components/art";
import { Icon } from "@/components/icon";
import { unfold } from "@/components/ui";
import { words } from "@/components/week-strip";
import { isMismatch } from "@/lib/mismatch";
import type { Shared } from "@/lib/payload";
import type { Starter as Text } from "@/lib/starters";
import { formatDay } from "@/lib/time";
import { Row } from "./check-ins";
import { Differs } from "./fold";
import { Talked } from "./talked";

/** The words a fixed-rule starter quotes, which are then shown large above the rest. */
const quoting = /(?: \(| but (?:said|wrote) |: )“([^”]+)”\)?/;
/** The last sentence of a starter is the question. */
const lastSentence = /^([\s\S]*[.?!])\s+([^.?!]*[.?!])$/;

/** What the fixed-rule starter for the starred check-in says before its question. */
const starredFirst = /^They marked this as what they most want to talk about: /;

type Props = {
  starter: Text;
  index: number;
  byId: Map<string, Shared>;
  topicId: string | null;
  approvalKey: string;
  /** The one to start with: larger words, on a coloured ground. */
  lead?: boolean;
};

/** One thing to ask: the patient's words, where they come from, and the question. */
export function Starter({ starter, index, byId, topicId, approvalKey, lead }: Props) {
  const { text, sourceIds } = starter;
  const quote = text.match(quoting);
  const e = byId.get(sourceIds[0]);
  // Only words from that very check-in get its face.
  const own = quote && e?.line.startsWith(quote[1].replace(/…$/, "")) ? e : undefined;
  const rest = quote ? text.replace(quote[0], "") : text;
  const split = rest.match(lastSentence);
  const context = split?.[1] ?? "";
  const sources = sourceIds.flatMap((id) => byId.get(id) ?? []);
  // The check-in is already here in full, so opening it would only say it again.
  const whole = own && sources.length === 1 && own.line.replace(/\.+$/, "") === quote?.[1];
  const from = own ? (
    <div className={`flex items-center gap-3 ${lead ? "mt-4" : "mb-3"}`}>
      <MoodFace tap={own.tap} className="size-8" />
      <p className="min-w-0 text-sm text-muted">
        <span className="font-semibold text-ink">{words[own.tap]}</span> · {formatDay(own.at)} · {own.title}
        {whole && isMismatch(own) ? <span className="sr-only">. Tap and words differ</span> : null}
      </p>
    </div>
  ) : null;
  const said = quote ? (
    <p className={lead ? `mt-4 leading-[1.35] font-bold tracking-[-0.015em] text-pretty ${quote[1].length > 140 ? "text-lg" : "text-[1.375rem] wide:text-[1.625rem]"}` : "text-lg leading-snug font-medium"}>
      “{e ? <Differs tap={e.tap} line={quote[1]} on={lead} /> : quote[1]}”
    </p>
  ) : null;
  const why = whole ? null : (
    <details className={`contents ${unfold} [&::details-content]:basis-full`}>
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-accent-strong [&::-webkit-details-marker]:hidden">
        Why this?
        <Icon name="chevron" className="size-4 rotate-90 transition-transform duration-300 ease-out [[open]>summary>&]:-rotate-90" />
      </summary>
      <ul>
        {sources.map((source) => (
          <Row key={source.id} e={source} topicId={topicId} on={lead} />
        ))}
      </ul>
    </details>
  );
  const question = split?.[2] ?? rest;

  if (lead)
    return (
      <>
        <div className="max-w-[65ch] wrap-anywhere">
          {said}
          {from}
          {/* The star above and the line under the quote already say what this sentence does. */}
          {context && !(own && starredFirst.test(context)) ? <p className="mt-4 text-[0.9375rem] text-muted">{context}</p> : null}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
          <p className="min-w-0 flex-[1_1_12rem] text-xl leading-snug font-semibold wrap-anywhere">{question}</p>
          <Talked approvalKey={approvalKey} index={index} lead />
        </div>
        {why ? <div className="flex flex-wrap items-center pt-2">{why}</div> : null}
      </>
    );
  return (
    <>
      <div className="max-w-[65ch] wrap-anywhere">
        {from}
        {said}
        {context ? <p className={`${quote ? "mt-3" : ""} text-[0.9375rem] text-muted`}>{context}</p> : null}
        <p className={`${quote || context ? "mt-1" : ""} text-lg leading-snug font-semibold`}>{question}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 pt-2">
        <Talked approvalKey={approvalKey} index={index} />
        {why}
      </div>
    </>
  );
}
