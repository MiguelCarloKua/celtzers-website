import type { Metadata } from "next";
import { Libre_Caslon_Text, Public_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const caslon = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400"], style: ["normal", "italic"], variable: "--font-caslon" });
const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public" });

export const metadata: Metadata = {
  title: { default: "Lawlite: case digests you can check", template: "%s | Lawlite" },
  description: "Paste a Philippine case from Lawphil. Lawlite writes a digest, and you can check each line against the decision.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${caslon.variable} ${publicSans.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#content" className="btn btn-light sr-only z-20 focus:not-sr-only focus:absolute focus:left-4 focus:top-2">
          Skip to content
        </a>
        <header className="bg-band text-white">
          <div className="wrap flex items-center justify-between gap-6 py-2 md:py-3.5">
            <Link href="/" className="inline-flex min-h-11 items-center font-serif text-[25px]">
              Lawlite
            </Link>
            <nav aria-label="Main" className="flex gap-6 font-medium md:gap-8">
              <Link href="/" className="hidden min-h-11 items-center hover:underline sm:inline-flex">
                New digest
              </Link>
              <Link href="/digests" className="inline-flex min-h-11 items-center hover:underline">
                Your digests
              </Link>
            </nav>
          </div>
        </header>
        <div id="content" className="flex-1">
          {children}
        </div>
        <footer className="border-t border-line text-[15px] text-muted">
          <div className="wrap grid gap-5 py-8 md:grid-cols-[1.35fr_1fr] md:gap-18 md:py-10">
            <p className="max-w-[74ch]">
              This tool is intended solely for supplementary academic use and should not be relied upon as the sole basis for understanding or interpreting court
              cases. Generated outputs may contain inaccuracies or incomplete information, and users are encouraged to consult the original case files and other
              reliable legal resources for comprehensive understanding.
            </p>
            <p className="max-w-[56ch]">
              Made by Pierre Genric Cabinbin, Jordan Chester Chong, Miguel Carlo Kua and Rommel Kendrick Salen. Not affiliated with Lawphil or the Arellano
              University School of Law. <Link href="/about" className="link">About Lawlite</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
