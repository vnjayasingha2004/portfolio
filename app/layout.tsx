import type { Metadata, Viewport } from "next";
import "@fontsource-variable/anybody/wdth.css";
import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";
import { Intro } from "@/components/Intro";
import { Nav } from "@/components/Nav";
import { Stage } from "@/components/Stage";

const title = "Vinira Jayasingha, Computer Science undergraduate";
const description =
  "Vinira Jayasingha is a Computer Science undergraduate in Sri Lanka. Websites, mobile and desktop apps, backends, databases, AI and data research.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.vinirajayasingha.com"),
  title,
  description,
  keywords: ["Vinira Jayasingha", "software developer", "portfolio", "Next.js", "Flutter", "ASP.NET Core", "Sri Lanka"],
  authors: [{ name: "Vinira Jayasingha" }],
  openGraph: { title, description, type: "website", url: "https://www.vinirajayasingha.com", siteName: "Vinira Jayasingha" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#a7c4cf" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Stage />
        <Nav />
        {children}
        <div className="dial" id="dial" aria-hidden="true">
          <svg viewBox="0 0 120 40">
            <path d="M4 36A72 72 0 0 1 116 36" pathLength={1} />
          </svg>
          <i />
          <span>05:58</span>
        </div>
        <Intro />
      </body>
    </html>
  );
}
