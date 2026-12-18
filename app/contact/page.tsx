import type { Metadata } from "next";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";

export const metadata: Metadata = { title: "contact" };

export default function Page() {
  return (
    <Stage>
      <PageHeader id="contact" />
      <NextCue from="contact" />
    </Stage>
  );
}
