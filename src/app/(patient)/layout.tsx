import { ConsentGate } from "@/components/consent-gate";
import { CrisisGate } from "@/components/crisis-gate";
import { DemoBar } from "@/components/demo-bar";
import { Nav } from "@/components/nav";
import { SetupGate } from "@/components/setup-gate";
import { DoctorLink, SyncStarter } from "@/components/doctor-link";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Outside the gates, so alerts are still copied while the crisis screen is open. */}
      <SyncStarter />
      <ConsentGate>
        {/* Room for the fixed navigation. */}
        <div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
          <CrisisGate>
            <SetupGate>
              <Nav />
              <DoctorLink />
              {children}
            </SetupGate>
          </CrisisGate>
          <DemoBar />
        </div>
      </ConsentGate>
    </>
  );
}
