import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Anek_Malayalam, Anek_Tamil, Anek_Telugu } from "next/font/google";
import { Motion } from "@/components/motion";
import "./globals.css";

// One type family drawn to match across all five scripts.
const latin = Anek_Latin({ variable: "--font-latin", subsets: ["latin"] });
const hindi = Anek_Devanagari({ variable: "--font-hindi", subsets: ["devanagari"], preload: false });
const telugu = Anek_Telugu({ variable: "--font-telugu", subsets: ["telugu"], preload: false });
const tamil = Anek_Tamil({ variable: "--font-tamil", subsets: ["tamil"], preload: false });
const malayalam = Anek_Malayalam({ variable: "--font-malayalam", subsets: ["malayalam"], preload: false });

export const metadata: Metadata = {
  title: "TokenTap: digital walk-in queue",
  description: "Scan, get a token and wait your turn from anywhere.",
};
export const viewport: Viewport = { themeColor: "#123a3b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${latin.variable} ${hindi.variable} ${telugu.variable} ${tamil.variable} ${malayalam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col"><Motion>{children}</Motion></body>
    </html>
  );
}
