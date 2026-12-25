import { ConsentGate } from "@/components/consent-gate";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return <ConsentGate>{children}</ConsentGate>;
}
