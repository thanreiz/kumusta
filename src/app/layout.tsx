import type { Metadata, Viewport } from "next";
import { Montserrat, Poppins } from "next/font/google";
import { FocusKeeper } from "@/components/focus";
import "./globals.css";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-poppins" });

export const metadata: Metadata = {
  title: "Kumusta",
  description: "A check-in that gets to know you. Demo with synthetic data only.",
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
