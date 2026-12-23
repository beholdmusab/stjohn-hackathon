import "./globals.css";
import { DM_Sans, IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import AppChrome from "@/components/AppChrome";
import CursorTech from "@/components/CursorTech";

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-dm-sans", display: "swap" });
const ibmPlexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-ibm-plex-mono", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-space-grotesk", display: "swap" });

export const metadata = {
  title: "St. John's Hackathon Club | Build what you wish existed",
  description: "St. John's Hackathon Club is a student community for experimenting, collaborating, and building useful things.",
  applicationName: "St. John's Hackathon Club",
  icons: { icon: "/icon.svg", apple: "/apple-icon.svg" },
};

export const viewport = { themeColor: "#101312", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${ibmPlexMono.variable} ${spaceGrotesk.variable}`}>
      <body>
        <CursorTech />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
