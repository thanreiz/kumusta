import { Button, Card, Chip, HotlineBanner, Screen } from "@/components/ui";

export default function Styleguide() {
  return (
    <Screen title="Styleguide" intro="Kumusta design tokens and base components.">
      <Card label="Colors">
        <h2 className="mb-2 font-semibold">Colors</h2>
        <div className="grid grid-cols-4 gap-2 text-xs">
          {["bg-ink", "bg-muted", "bg-accent", "bg-accent-soft", "bg-danger", "bg-danger-soft", "bg-mark", "bg-line"].map((c) => (
            <div key={c}>
              <div className={`h-10 rounded-btn border border-line ${c}`} />
              {c.slice(3)}
            </div>
          ))}
        </div>
      </Card>
      <Card label="Buttons">
        <h2 className="mb-2 font-semibold">Buttons and chips</h2>
        <div className="flex flex-wrap gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="quiet">Quiet</Button>
        </div>
        <div className="mt-3 flex gap-2">
          <Chip>Good</Chip>
          <Chip selected>Okay</Chip>
          <Chip>Hard</Chip>
        </div>
      </Card>
      <HotlineBanner />
      <HotlineBanner urgent />
    </Screen>
  );
}
