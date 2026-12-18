import type { Metadata } from "next";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";

export const metadata: Metadata = { title: "experience" };

export default function Page() {
  return (
    <Stage>
      <PageHeader id="experience" />
      <NextCue from="experience" />
    </Stage>
  );
}
