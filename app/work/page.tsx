import type { Metadata } from "next";
import { WorkViews } from "@/components/work/WorkViews";
import { Crawl } from "@/components/chrome/Crawl";
import { NextCue, Stage } from "@/components/pages/PageHeader";
import { openSourceItems, reelItems } from "@/lib/media";
import { OpenSource } from "@/components/pages/OpenSource";
import { work } from "@/content/ui";

export const metadata: Metadata = {
  title: work.plain,
  description: work.lead,
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return (
    <>
      <WorkViews items={reelItems()} />
      <Crawl />
      <Stage>
        <p className="max-w-[40rem] text-lg leading-relaxed text-silver">{work.lead}</p>
        <div className="mt-20">
          <OpenSource items={openSourceItems()} />
        </div>
        <NextCue from="work" />
      </Stage>
    </>
  );
}
