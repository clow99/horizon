import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import AuthProvider from "@/components/AuthProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://horizon-tasks.com"),
  icons: { icon: "/icon.svg" },
  twitter: { card: "summary_large_image" },
  title: { default: "Horizon Tasks — Every launch. Nothing left behind.", template: "%s | Horizon Tasks" },
  description: "A clear runway for your next launch. Keep project checklists, blockers, deadlines, and launch readiness together in Horizon Tasks.",
  openGraph: { title: "Horizon Tasks", description: "Every launch. Nothing left behind.", type: "website" },
};
const UMAMI_URL = process.env.NEXT_PUBLIC_UMAMI_URL;
const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
export default function RootLayout({ children }) {
  return <html lang="en" className="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('theme');document.documentElement.classList.toggle('dark',t!=='light');document.documentElement.classList.toggle('light',t==='light')}catch(e){}` }}/>{UMAMI_URL && UMAMI_WEBSITE_ID ? <Script src={`${UMAMI_URL.replace(/\/$/, "")}/script.js`} data-website-id={UMAMI_WEBSITE_ID} strategy="afterInteractive"/> : null}</head><body className={`${geistSans.variable} ${geistMono.variable} antialiased`}><a href="#main-content" className="hz-skip-link">Skip to content</a><ThemeProvider><AuthProvider>{children}</AuthProvider></ThemeProvider></body></html>;
}
