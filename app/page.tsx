import { Suspense } from "react";
import { StageHero } from "@/components/stage/StageHero";
import { Reel } from "@/components/reel/Reel";
import { ViewLinks } from "@/components/work/ViewSwitch";
import { ContactCue } from "@/components/pages/ContactCue";
import { reelItems } from "@/lib/media";

export default function Home() {
  return (
    <>
      <StageHero />
      {/* Its own boundary, so the reel hydrates after the stage instead of in one long task. */}
      <Suspense fallback={null}>
        <Reel items={reelItems()} variant="section" extra={<ViewLinks />} />
      </Suspense>
      <ContactCue />
    </>
  );
}
