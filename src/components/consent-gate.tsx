"use client";

import { acceptConsent } from "@/lib/state";
import { update, useAppState } from "@/lib/store";
import { Button, Card, HotlineBanner, Screen } from "./ui";

const promises = [
  {
    title: "Ano ang binabasa ko",
    body: "Oras at title lang ng events sa calendar mo, pati ang mga sagot mo sa check-in at sa maikling tanong tungkol sa mood (PHQ). Hindi ko tinitingnan kung sino ang kasama.",
  },
  {
    title: "Ano ang nakakarating sa doktor",
    body: "Yung in-approve mo lang. Pwede mong tanggalin ang kahit alin bago ipadala. Pinapalitan din ang pangalan ng ibang tao at mga lugar bago gumamit ng AI.",
  },
  {
    title: "Kailan aalertuhin ang clinic",
    body: "Kapag ang sagot mo ay nagpapakita ng seryosong panganib sa buhay mo, aalertuhin ang on-duty staff ng clinic at ipapakita ang crisis hotline, kahit hindi ka humingi.",
  },
];

export function ConsentGate({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  if (!state) {
    return (
      <p role="status" className="p-6 text-center text-muted">
        Sandali lang…
      </p>
    );
  }
  if (state.consentAt) return <>{children}</>;
  return (
    <Screen title="Kumusta ka?" intro="Bago tayo magsimula, ito ang tatlong usapan natin.">
      {promises.map((p) => (
        <Card key={p.title}>
          <h2 className="font-semibold">{p.title}</h2>
          <p className="mt-1 text-sm text-muted">{p.body}</p>
        </Card>
      ))}
      <p className="text-sm text-muted">
        Hindi ako doktor at hindi ako nagda-diagnose. Demo ito: gawa-gawa ang lahat ng data, at walang totoong clinic na naaalertuhan.
      </p>
      <Button onClick={() => update(acceptConsent)}>Sige, naiintindihan ko</Button>
      <HotlineBanner />
    </Screen>
  );
}
