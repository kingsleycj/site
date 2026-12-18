import type { Metadata } from "next";
import { Reel } from "@/components/reel/Reel";
import { Crawl } from "@/components/chrome/Crawl";
import { NextCue, Stage } from "@/components/pages/PageHeader";
import { reelItems } from "@/lib/media";
import { work } from "@/content/ui";

export const metadata: Metadata = {
  title: work.plain,
  description: work.lead,
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return (
    <>
      <Reel items={reelItems()} variant="page" />
      <Crawl />
      <Stage>
        <p className="max-w-[40rem] text-lg leading-relaxed text-silver">{work.lead}</p>
        <NextCue from="work" />
      </Stage>
    </>
  );
}
