import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import { site } from "@/content/site";
import { ui } from "@/content/ui";
import { fontVariables } from "@/lib/fonts";
import { HEAD_SCRIPT } from "@/lib/theme";
import { Rail } from "@/components/chrome/Rail";
import { TopBar } from "@/components/chrome/TopBar";
import { Cursor } from "@/components/chrome/Cursor";
import { Grille } from "@/components/chrome/Grille";
import { Preloader } from "@/components/chrome/Preloader";
import { KeyLegend } from "@/components/chrome/KeyLegend";
import { Scrubber } from "@/components/chrome/Scrubber";
import { JsonLd } from "@/components/chrome/JsonLd";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.meta.title, template: site.meta.template },
  description: site.meta.description,
  keywords: [...site.meta.keywords],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.name,
    title: site.meta.title,
    description: site.meta.description,
    locale: "en_GB",
  },
  twitter: { card: "summary_large_image", title: site.meta.title, description: site.meta.description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#050506" },
    { media: "(prefers-color-scheme: light)", color: "#050506" },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" data-theme="dark" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="sr-only-focusable label fixed left-3 top-3 z-[120] bg-chrome px-3 py-2 text-void">
          {ui.skip}
        </a>
        <Suspense fallback={null}>
          <Grille />
        </Suspense>
        <div className="relative flex min-h-dvh">
          <Suspense fallback={null}>
            <Rail />
          </Suspense>
          <div className="relative flex min-w-0 flex-1 flex-col">
            <Suspense fallback={null}>
              <TopBar />
            </Suspense>
            <main id="main" tabIndex={-1} className="relative flex-1 outline-none">
              {children}
            </main>
          </div>
        </div>
        <Suspense fallback={null}>
          <Cursor />
        </Suspense>
        <Suspense fallback={null}>
          <KeyLegend />
        </Suspense>
        <Suspense fallback={null}>
          <Scrubber />
        </Suspense>
        <Suspense fallback={null}>
          <Preloader />
        </Suspense>
        <JsonLd />
      </body>
    </html>
  );
}
