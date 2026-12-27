import { deidentify } from "@/lib/deidentify";

/** The patient's own words with the parts that will be replaced underlined. */
export function Original({ text }: { text: string }) {
  return (
    <>
      {deidentify(text).map((p, i) =>
        p.from ? (
          <mark
            key={i}
            className="bg-transparent text-inherit underline decoration-dotted decoration-2 underline-offset-4"
          >
            {p.from}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

/** The same words with the swaps made, in green. Each swap blurs in after `delay` milliseconds. `plain` is for a green ground. */
export function Swapped({
  text,
  delay = 0,
  plain,
}: {
  text: string;
  delay?: number;
  plain?: boolean;
}) {
  return (
    <>
      {deidentify(text).map((p, i) =>
        p.from ? (
          <mark
            key={i}
            style={{ transitionDelay: `${delay}ms` }}
            className={`rounded-md px-1 font-semibold text-accent-strong transition duration-700 ease-out starting:opacity-0 starting:blur-sm ${plain ? "bg-card" : "bg-accent-soft"}`}
          >
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}
