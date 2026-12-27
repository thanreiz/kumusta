import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { FocusKeeper } from "@/components/focus";
import { TextMotion } from "@/components/text-motion";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

const title = "Kumusta";
const description = "One tap about your day. One page for your doctor, approved by you.";
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "https://kumusta-eight.vercel.app"),
  title,
  description,
  openGraph: { type: "website", siteName: title, title, description },
  twitter: { card: "summary_large_image", title, description },
  appleWebApp: { title },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1c4d3d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="flex min-h-dvh flex-col antialiased print:block">
        {children}
        <FocusKeeper />
        <TextMotion />
      </body>
    </html>
  );
}
