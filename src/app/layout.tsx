import type { Metadata, Viewport } from "next";
import AuroraBackground from "@/components/AuroraBackground";
import Header, { Footer } from "@/components/Header";
import { SITE_NAME } from "@/lib/games";
import "./globals.css";

const base = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: `${SITE_NAME} – Game Stats Tracker`, template: `%s | ${SITE_NAME}` },
  description: "Stats, Verlauf und Ranglisten für Fortnite, Rust und Rainbow Six Siege.",
  icons: { icon: "/favicon.svg" },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "de_DE" },
};

export const viewport: Viewport = { themeColor: "#090b11", colorScheme: "dark light" };

// Runs before first paint so there is no light/dark flash. Constant string, no user input.
const THEME_INIT = `try{var t=localStorage.getItem('xt-theme');if(t==='light')document.documentElement.classList.remove('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <AuroraBackground />
        <Header />
        <main className="mx-auto max-w-6xl px-4 pb-8 pt-8">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
