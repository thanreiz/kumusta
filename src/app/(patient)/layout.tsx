import { ConsentGate } from "@/components/consent-gate";
import { CrisisGate } from "@/components/crisis-gate";
import { DemoBar } from "@/components/demo-bar";
import { Nav } from "@/components/nav";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ConsentGate>
      <CrisisGate>
        <Nav />
        {children}
      </CrisisGate>
      <DemoBar />
    </ConsentGate>
  );
}
