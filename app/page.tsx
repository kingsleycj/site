import { Suspense } from "react";
import { StageHero } from "@/components/stage/StageHero";
import { Handoff } from "@/components/stage/Handoff";
import { Reel } from "@/components/reel/Reel";
import { ViewLinks } from "@/components/work/ViewSwitch";
import { ContactCue } from "@/components/pages/ContactCue";
import { reelItems } from "@/lib/media";

export default function Home() {
  return (
    <>
      <StageHero />
      {/* The stage's dots carried into the reel as you scroll (desktop; decorative). */}
      <Handoff />
      {/* Its own boundary, so the reel hydrates after the stage instead of in one long task. */}
      <Suspense fallback={null}>
        <Reel items={reelItems()} variant="section" extra={<ViewLinks />} />
      </Suspense>
      <ContactCue />
    </>
  );
}
