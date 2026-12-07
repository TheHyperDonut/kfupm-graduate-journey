import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import FeedbackButton from "@/components/FeedbackButton";

const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "رحلة الخريج | الدفعة 57",
  description: "رحلتك محطةً بمحطة حتى استلام شهادتك في حفل تخرج الدفعة 57.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#003e51",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${plex.variable} antialiased`}>
        {children}
        <FeedbackButton />
      </body>
    </html>
  );
}
