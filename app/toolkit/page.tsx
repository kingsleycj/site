import type { Metadata } from "next";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";

export const metadata: Metadata = { title: "toolkit" };

export default function Page() {
  return (
    <Stage>
      <PageHeader id="toolkit" />
      <NextCue from="toolkit" />
    </Stage>
  );
}
