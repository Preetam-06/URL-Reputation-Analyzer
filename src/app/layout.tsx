import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap"
});

export const metadata: Metadata = {
  title: "URL Reputation Analyzer",
  description: "Scan any link for phishing and malware risk indicators — instantly, with no sign-up.",
  metadataBase: new URL("https://example.com"),
  openGraph: {
    title: "URL Reputation Analyzer",
    description: "Scan any link for phishing and malware risk indicators — instantly, with no sign-up.",
    type: "website"
  }
};

const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem('ura_theme_v1');
    var theme = stored === 'light' || stored === 'dark' ? stored : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('dark', theme !== 'light');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${sans.variable} ${mono.variable} font-sans bg-void text-ink antialiased`}>
        {children}
      </body>
    </html>
  );
}
