import type { Metadata, Viewport } from "next";
import { Montserrat, Poppins } from "next/font/google";
import { FocusKeeper } from "@/components/focus";
import "./globals.css";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-poppins" });

const title = "Kumusta";
const description = "One tap about your day. One page for your doctor, approved by you. Demo with made-up data.";
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "https://kumusta-eight.vercel.app"),
  title,
  description,
  openGraph: { type: "website", siteName: title, title, description },
  twitter: { card: "summary_large_image", title, description },
  appleWebApp: { title },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#123f3d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${poppins.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased print:block">
        {children}
        <FocusKeeper />
      </body>
    </html>
  );
}
