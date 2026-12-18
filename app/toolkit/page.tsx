import type { Metadata } from "next";
import { toolGroups, toolkitCopy } from "@/content/toolkit";
import { nav } from "@/content/ui";
import { cords, outputs } from "@/lib/tools";
import { NextCue, PageHeader, Stage } from "@/components/pages/PageHeader";
import { PatchBay, type BayGroup, type BayOut } from "@/components/pages/PatchBay";

const item = nav.find((n) => n.id === "toolkit")!;

export const metadata: Metadata = {
  title: item.label,
  description: toolkitCopy.lead,
  alternates: { canonical: "/toolkit" },
};

export default function ToolkitPage() {
  const all = cords();
  const groups: BayGroup[] = toolGroups.map((g) => ({
    id: g.id,
    title: g.title,
    line: g.line,
    tools: g.tools.map((t) => ({ id: t.id, label: t.label, outs: all.filter(([tid]) => tid === t.id).map(([, o]) => o) })),
  }));
  const outs: BayOut[] = outputs.map((o) => ({ ...o, tools: all.filter(([, oid]) => oid === o.id).map(([t]) => t) }));
  return (
    <Stage wide>
      <PageHeader id="toolkit" lead={toolkitCopy.lead} />
      <div className="mt-10">
        <PatchBay groups={groups} outs={outs} />
      </div>
      <NextCue from="toolkit" />
    </Stage>
  );
}
