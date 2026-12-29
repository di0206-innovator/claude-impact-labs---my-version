import type { Metadata, Viewport } from "next";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import { BootLoader } from "@/components/site/BootLoader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { siteOrigin } from "@/lib/site-url";
import { jetBrainsMono, newsreader, plusJakartaSans } from "./fonts";
import "./globals.css";
import "../styles/mobile-screens.css";
import "../styles/route-fixes.css";

const title = "Rastabaaz";
const description =
  "Follow the rupee on Mumbai's monsoon roads. Report a pothole, see where each ward's repair money went, and whether the fix held.";

const DEFAULT_SITE_ORIGIN = new URL("https://rastabaaz.in");

const baseMetadata: Metadata = {
  metadataBase: DEFAULT_SITE_ORIGIN,
  title,
  description,
  openGraph: {
    siteName: "Rastabaaz",
    type: "website",
    locale: "en_IN",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  appleWebApp: {
    capable: true,
    title: "Rastabaaz",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const metadataBase = (await siteOrigin()) ?? DEFAULT_SITE_ORIGIN;
  return { ...baseMetadata, metadataBase };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android otherwise overlays the soft keyboard on the page instead of
  // resizing it, which hides the bottom of a focused form.
  interactiveWidget: "resizes-content",
  themeColor: "#064E4B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <body className="flex min-h-dvh flex-col antialiased">
        <BootLoader />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <PwaRegistrar />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
