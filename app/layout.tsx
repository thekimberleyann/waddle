import type { Metadata } from "next";
import { EB_Garamond, Parisienne } from "next/font/google";
import "./globals.css";
import { site } from "./invite";

/*
  Two typefaces: an elegant serif for the body copy
  and small caps, and a flowing script for the accent words ("gender reveal",
  "Waddle it be?"). Both are exposed as CSS variables so any component can reach them
  through Tailwind (font-serif / font-script) or raw var(--font-...).
*/
const ebGaramond = EB_Garamond({
  variable: "--font-eb-garamond",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const parisienne = Parisienne({
  variable: "--font-parisienne",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  // metadataBase is what Next resolves the generated og:image URL against. Without it
  // Next falls back to guessing from the deploy environment, which can emit a relative
  // URL that some unfurlers (iMessage, WhatsApp) simply refuse to load. Pinning it to
  // the production domain means the share card always resolves, wherever it is pasted.
  metadataBase: new URL(site.url),

  // The browser tab title. Matches the link preview so the invitation reads the same
  // wherever it shows up, and does not give the occasion away before the tap.
  title: site.tabTitle,
  description: site.shareDescription,

  // THE LINK PREVIEW (what people see when this URL is pasted into a text). The image
  // itself is NOT declared here: app/opengraph-image.tsx is a Next file-convention
  // route, so Next generates the closed-envelope card and injects the og:image tags
  // automatically, pairing them with the title below.
  //
  // The preview is deliberately vague: a closed envelope and one line. Note that Next
  // INHERITS the top-level `description` above into openGraph when openGraph omits it, so
  // og:description resolves to site.shareDescription rather than to nothing. Keep that
  // string as uninformative as the title, because it is what unfurls in a group chat.
  openGraph: {
    title: site.shareTitle,
    description: site.shareDescription,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ebGaramond.variable} ${parisienne.variable} h-full antialiased`}
      // Browser extensions (password managers, automation tools like UI.Vision
      // Kantu, dark-mode helpers) commonly stamp attributes onto <html> before
      // React hydrates, which React would otherwise flag as a mismatch. This
      // suppression applies to the <html> element's own attributes ONLY (one level
      // deep), so it silences that unavoidable, harmless noise without ever masking
      // a real hydration mismatch inside the page.
      suppressHydrationWarning
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
