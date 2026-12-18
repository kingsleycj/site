import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { site } from "@/content/site";
import { home } from "@/content/ui";

export const alt = site.meta.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const root = process.cwd();
const [display, mono, portrait] = await Promise.all([
  readFile(join(root, "assets/og/HubotSans-Expanded-ExtraBold.ttf")),
  readFile(join(root, "assets/og/MonaspaceNeon-Medium.ttf")),
  readFile(join(root, "public/images/projection/og-portrait.png")),
]);
const portraitSrc = `data:image/png;base64,${portrait.toString("base64")}`;

/** The share image: the chrome name on stage black, the dithered portrait, and what's on air. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#050506", position: "relative", fontFamily: "Mono" }}>
        <div style={{ position: "absolute", inset: 0, display: "flex", backgroundImage: "radial-gradient(circle at center, #1d1f23 1px, transparent 1.3px)", backgroundSize: "8px 8px" }} />
        <img src={portraitSrc} width={460} height={616} alt="" style={{ position: "absolute", right: 40, bottom: -40 }} />
        <div style={{ position: "absolute", left: 64, top: 56, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", fontSize: 18, letterSpacing: 1, color: "#81878f" }}>{site.roleLine.toUpperCase()}</div>
        </div>
        <div style={{ position: "absolute", left: 60, top: 250, display: "flex", flexDirection: "column", fontFamily: "Display", fontSize: 124, lineHeight: 0.86, letterSpacing: -2 }}>
          <span style={{ backgroundImage: "linear-gradient(180deg,#FFFFFF 0%,#D9DDE2 30%,#8E949C 49%,#F4F5F7 51%,#A9AFB7 75%,#E6E8EB 100%)", backgroundClip: "text", color: "transparent" }}>KINGSLEY</span>
          <span style={{ backgroundImage: "linear-gradient(180deg,#FFFFFF 0%,#D9DDE2 30%,#8E949C 49%,#F4F5F7 51%,#A9AFB7 75%,#E6E8EB 100%)", backgroundClip: "text", color: "transparent" }}>NWEKE</span>
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 56, display: "flex", alignItems: "center", gap: 14, fontSize: 22, letterSpacing: 1, color: "#e9ebee" }}>
          <div style={{ width: 14, height: 14, borderRadius: 14, background: "#ff4a1c" }} />
          <span style={{ color: "#ff4a1c" }}>{home.onAir.toUpperCase()}:</span>
          <span>HUMSTAGE</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Display", data: display, weight: 800, style: "normal" },
        { name: "Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
