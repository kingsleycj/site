import type { Metadata } from "next";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";

export const metadata: Metadata = { title: "now" };

export default function Page() {
  return (
    <Stage>
      <PageHeader id="now" />
      <NextCue from="now" />
    </Stage>
  );
}
