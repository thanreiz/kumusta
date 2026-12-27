import { MoodFace } from "@/components/art";
import { words } from "@/components/week-strip";
import { HotlineBanner } from "@/components/hotline";
import { Button, Card, HotlineNumbers, Screen } from "@/components/ui";

export default function Styleguide() {
  return (
    <>
      <Screen title="Styleguide" intro="Kumusta design tokens and base components.">
        <Card label="Colors">
          <h2 className="mb-2 text-lg">Colors</h2>
          <div className="grid grid-cols-4 gap-2 text-xs">
            {["bg-ink", "bg-muted", "bg-card", "bg-accent", "bg-accent-soft", "bg-danger", "bg-danger-soft", "bg-deep", "bg-gold", "bg-gold-soft"].map((c) => (
              <div key={c}>
                <div className={`h-10 rounded-btn border border-line ${c}`} />
                {c.slice(3)}
              </div>
            ))}
          </div>
        </Card>
        <Card label="Buttons">
          <h2 className="mb-2 text-lg">Buttons and answers</h2>
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="quiet">Quiet</Button>
          </div>
          <div className="mt-3 flex gap-3">
            {(["good", "okay", "hard"] as const).map((tap) => (
              <span key={tap} className="flex flex-1 flex-col items-center gap-1 font-semibold">
                <MoodFace tap={tap} className="w-full max-w-31" />
                {words[tap]}
              </span>
            ))}
          </div>
        </Card>
        <HotlineNumbers />
      </Screen>
      <HotlineBanner />
    </>
  );
}
