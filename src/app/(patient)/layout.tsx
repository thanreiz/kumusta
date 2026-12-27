import { OfflineDoodles } from "@/components/doodle";
import { ConsentGate } from "@/components/consent-gate";
import { CrisisGate } from "@/components/crisis-gate";
import { DemoBar } from "@/components/demo-bar";
import { Dock, TopBar } from "@/components/nav";
import { SetupGate } from "@/components/setup-gate";
import { SyncStarter } from "@/components/doctor-link";

/** Everything here sits directly in the body, a column, so the bars can stick to the bottom of the window. */
export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OfflineDoodles />
      {/* Outside the gates, so alerts are still copied while the crisis screen is open. */}
      <SyncStarter />
      <ConsentGate>
        <CrisisGate>
          <SetupGate>
            <TopBar />
            {children}
            <Dock />
          </SetupGate>
        </CrisisGate>
        <DemoBar />
      </ConsentGate>
    </>
  );
}
