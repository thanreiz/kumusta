import { deidentify } from "@/lib/deidentify";

/** The patient's own words with the parts that will be swapped highlighted. */
export function Original({ text }: { text: string }) {
  return (
    <>
      {deidentify(text).map((p, i) => (p.from ? <mark key={i} className="rounded bg-mark px-0.5">{p.from}</mark> : <span key={i}>{p.text}</span>))}
    </>
  );
}

export function Swapped({ text }: { text: string }) {
  return (
    <>
      {deidentify(text).map((p, i) => (p.from ? <mark key={i} className="rounded bg-mark px-0.5">{p.text}</mark> : <span key={i}>{p.text}</span>))}
    </>
  );
}
