import { deidentify } from "@/lib/deidentify";

/** The patient's own words with the parts that will be swapped highlighted. */
export function Original({ text }: { text: string }) {
  return (
    <>
      {deidentify(text).map((p, i) => (p.from ? <mark key={i} className="rounded bg-mark px-0.5">{p.from}</mark> : <span key={i}>{p.text}</span>))}
    </>
  );
}

/** The same words with the swaps made. Each swap blurs in after `delay` milliseconds. */
export function Swapped({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      {deidentify(text).map((p, i) =>
        p.from ? (
          <mark key={i} style={{ transitionDelay: `${delay}ms` }} className="rounded bg-gold-soft px-0.5 transition duration-700 ease-out starting:opacity-0 starting:blur-sm">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}
