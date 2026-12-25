import { ConsentGate } from "@/components/consent-gate";
import { DemoBar } from "@/components/demo-bar";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ConsentGate>
      {children}
      <DemoBar />
    </ConsentGate>
  );
}
