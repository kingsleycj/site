import { StageHero } from "@/components/stage/StageHero";
import { Reel } from "@/components/reel/Reel";
import { ContactCue } from "@/components/pages/ContactCue";
import { reelItems } from "@/lib/media";

export default function Home() {
  return (
    <>
      <StageHero />
      <Reel items={reelItems()} variant="section" />
      <ContactCue />
    </>
  );
}
