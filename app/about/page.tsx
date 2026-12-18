import type { Metadata } from "next";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";

export const metadata: Metadata = { title: "about" };

export default function Page() {
  return (
    <Stage>
      <PageHeader id="about" />
      <NextCue from="about" />
    </Stage>
  );
}
