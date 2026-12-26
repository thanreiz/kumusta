import { Icon } from "./icon";
import { Button } from "./ui";

/** Demo only: leads the presenter to the next screen of the story. */
export function DemoNext({ text, action, onNext }: { text: string; action: string; onNext: () => void }) {
  return (
    <section aria-label="Next step of the demo" className="no-print flex w-full flex-col gap-2.5 rounded-card bg-parol-soft p-4 text-left">
      <p className="text-sm">
        <strong className="font-semibold">Demo.</strong> {text}
      </p>
      <Button onClick={onNext}>
        {action}
        <Icon name="next" className="size-5" />
      </Button>
    </section>
  );
}
