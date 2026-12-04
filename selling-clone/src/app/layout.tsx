import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai_Looped, Inter, Mali, Playpen_Sans } from "next/font/google";
import "./globals.css";

// Apple-style stack: SF Pro on Apple devices, Inter elsewhere, IBM Plex Thai Looped for Thai
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const thai = IBM_Plex_Sans_Thai_Looped({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-thai",
  display: "swap",
});
// Handwritten accents (same family as the original for Latin, Mali for Thai glyphs)
const handLatin = Playpen_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-hand-latin" });
const handThai = Mali({ subsets: ["thai"], weight: ["400", "500"], variable: "--font-hand-thai" });

export const metadata: Metadata = {
  title: "brand2 · โชว์ให้โลกรู้ว่าคุณทำอะไรได้",
  description: "พอร์ตโฟลิโอ รีวิว และเครื่องมือขายงานสำหรับฟรีแลนซ์ ในที่เดียว",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${inter.variable} ${thai.variable} ${handLatin.variable} ${handThai.variable}`}>
      <body>{children}</body>
    </html>
  );
}
