import { ConsentGate } from "@/components/consent-gate";
import { CrisisGate } from "@/components/crisis-gate";
import { DemoBar } from "@/components/demo-bar";
import { Nav } from "@/components/nav";
import { DoctorLink, SyncStarter } from "@/components/doctor-link";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Outside the gates, so alerts are still copied while the crisis screen is open. */}
      <SyncStarter />
      <ConsentGate>
        <CrisisGate>
          <Nav />
          <DoctorLink />
          {children}
        </CrisisGate>
        <DemoBar />
      </ConsentGate>
    </>
  );
}
