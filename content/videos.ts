/**
 * Silent scroll-through loops of the live sites (public/video), recorded with Playwright on
 * 2026-12-18 and encoded with ffmpeg: 9 seconds, 960×600, 25 fps, H.264 and VP9, no audio.
 * HarmonyKloud has none on purpose: a scroll-through would pass frames that show product UI.
 * MktPulz isn't deployed: its loop is of a local build with sample content, like its screens.
 */
export const videos: Record<string, { mp4: string; webm: string }> = {
  humstage: { mp4: "/video/humstage.mp4", webm: "/video/humstage.webm" },
  deteck: { mp4: "/video/deteck.mp4", webm: "/video/deteck.webm" },
  mktpulz: { mp4: "/video/mktpulz.mp4", webm: "/video/mktpulz.webm" },
  vibecraft: { mp4: "/video/vibecraft.mp4", webm: "/video/vibecraft.webm" },
  "imago-dynamics-media": { mp4: "/video/imago-dynamics-media.mp4", webm: "/video/imago-dynamics-media.webm" },
};
