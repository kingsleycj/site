import type { Metadata } from "next";
import { experiencePage } from "@/content/experience";
import { nav } from "@/content/ui";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";
import { CueSheet } from "@/components/pages/CueSheet";
import { SignalChain } from "@/components/pages/SignalChain";
import { Credits } from "@/components/pages/Credits";

const item = nav.find((n) => n.id === "experience")!;

export const metadata: Metadata = {
  title: item.label,
  description: experiencePage.lead,
  alternates: { canonical: "/experience" },
};

export default function ExperiencePage() {
  return (
    <Stage>
      <PageHeader id="experience" lead={experiencePage.lead} />
      <div className="mt-10">
        <CueSheet />
      </div>
      <div className="mt-28">
        <SignalChain />
      </div>
      <div className="mt-28">
        <Credits />
      </div>
      <NextCue from="experience" />
    </Stage>
  );
}
