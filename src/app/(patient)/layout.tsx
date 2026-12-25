import { ConsentGate } from "@/components/consent-gate";
import { CrisisGate } from "@/components/crisis-gate";
import { DemoBar } from "@/components/demo-bar";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ConsentGate>
      <CrisisGate>{children}</CrisisGate>
      <DemoBar />
    </ConsentGate>
  );
}
