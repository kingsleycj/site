import Link from "next/link";
import { notFound } from "@/content/ui";
import { Stage } from "@/components/pages/PageHeader";
import { BARS } from "@/lib/bars";
import { Icon } from "@/components/ui/Icon";

/** Dead air: a frozen test pattern and two ways back. */
export default function NotFound() {
  return (
    <Stage>
      <div className="flex min-h-[70dvh] flex-col justify-center gap-10">
        <div className="crt overflow-hidden rounded-sm border border-seam" aria-hidden="true">
          <div className="crt-picture">
            <div className="flex h-[min(34vh,260px)]">
              {BARS.map((c) => (
                <span key={c} className="flex-1" style={{ background: c }} />
              ))}
              <span className="flex-1 bg-ir" />
              <span className="flex-1 bg-uv" />
            </div>
            <div className="label flex items-center justify-between bg-carbon px-4 py-2.5 text-silver">
              <span>{notFound.frozen}</span>
              <span className="tnum text-chrome">00:00:00:00</span>
            </div>
          </div>
          <span className="crt-glow" />
        </div>
        <div className="flex flex-col gap-4">
          <p className="label text-steel">404</p>
          <h1 className="display chrome-text is-swept text-[clamp(3rem,10vw,8rem)]">{notFound.title}</h1>
          <p className="text-xl text-silver">{notFound.line}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="label-lg inline-flex items-center gap-2 rounded-sm bg-ir px-4 py-3 text-on-ir">
            {notFound.home}
            <Icon name="arrow-e" size={14} />
          </Link>
          <Link href="/work" className="label-lg inline-flex items-center gap-2 rounded-sm border border-seam-strong px-4 py-3 text-chrome hover:border-steel">
            {notFound.work}
          </Link>
        </div>
      </div>
    </Stage>
  );
}
