import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProject, reelProjects as projects } from "@/content/projects";
import { Board } from "@/components/board/Board";
import { BoardList } from "@/components/board/BoardList";
import { CaseStory } from "@/components/pages/CaseStory";
import { NextCue, Stage } from "@/components/pages/PageHeader";
import { boardData } from "@/lib/media";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.line} ${p.status.label}.`,
    alternates: { canonical: `/work/${p.slug}` },
  };
}

/**
 * A project: the board opens centred on it, and its story is here in the document, server-rendered,
 * for anyone reading without the board (no JavaScript, crawlers, the list view).
 * Params are read inside Suspense (Cache Components).
 */
export default function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={null}>
      <ProjectBody params={params} />
    </Suspense>
  );
}

async function ProjectBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  const data = boardData();
  const stories = Object.fromEntries(projects.map((p) => [p.slug, <CaseStory key={p.slug} project={p} level="h2" compact />]));
  const own = { ...data, clusters: data.clusters.filter((c) => c.slug === slug) };
  return (
    <>
      <Board data={data} initial={slug} stories={stories} />
      <Stage>
        <CaseStory project={project} />
        {own.clusters[0]?.frames.length || own.clusters[0]?.cards?.length ? (
          <div className="mt-16 -mx-5 sm:-mx-8 rail:-mx-12">
            <BoardList data={own} current={slug} />
          </div>
        ) : null}
        <NextCue from="work" />
      </Stage>
    </>
  );
}
