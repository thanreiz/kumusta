import type { Metadata, Viewport } from "next";
import { Montserrat, Poppins } from "next/font/google";
import { FocusKeeper } from "@/components/focus";
import "./globals.css";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-poppins" });

export const metadata: Metadata = {
  title: "Kumusta",
  description: "A check-in that gets to know you. Demo with synthetic data only.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f3f8f7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${poppins.variable}`}>
      <body className="min-h-dvh antialiased">
        {children}
        <FocusKeeper />
      </body>
    </html>
  );
}
