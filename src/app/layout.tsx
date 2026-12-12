import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const body = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Clinical Information System CIS",
  description:
    "Hospital biomedical device maintenance registry — equipment CIS for QR lookup and HoloLens.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} ${mono.variable}`}>
        <div className="app-shell">
          <header className="site-header">
            <div className="brand-block">
              <Link href="/" className="brand">
                Clinical Information System <span>CIS</span>
              </Link>
              <p className="brand-sub">
                Biomedical equipment registry for maintenance ops. No patient
                data — sample devices only.
              </p>
            </div>
            <nav className="nav-links" aria-label="Primary">
              <Link className="btn btn-ghost" href="/">
                Devices
              </Link>
              <Link className="btn btn-primary" href="/scan/camera">
                Camera scan
              </Link>
              <Link className="btn btn-ghost" href="/scan/labels">
                Demo QR
              </Link>
              <Link className="btn btn-ghost" href="/devices/new">
                Register device
              </Link>
            </nav>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
