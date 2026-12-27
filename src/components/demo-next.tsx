import { Icon } from "./icon";
import { Button } from "./ui";

/** Demo only: leads the presenter to the next screen of the story. `light` is for a green screen. */
export function DemoNext({ text, action, light, onNext }: { text: string; action: string; light?: boolean; onNext: () => void }) {
  return (
    <section aria-label="Next step of the demo" className="no-print flex w-full flex-col items-center gap-1.5 text-center">
      <Button variant={light ? "light" : "primary"} className="w-full" onClick={onNext}>
        {action}
        <Icon name="next" className="size-5" />
      </Button>
      <p className={`text-xs leading-5 ${light ? "text-on-deep-muted" : "text-muted"}`}>
        <strong className="font-semibold">Demo.</strong> {text}
      </p>
    </section>
  );
}
