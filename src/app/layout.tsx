import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, STIX_Two_Text } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-geist-mono",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const stix = STIX_Two_Text({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  variable: "--font-stix",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Inhaler Coach",
  description:
    "Inhaler practice for parents and children. A browser coach that checks what a camera can see and gives one clear fix per try.",
  applicationName: "Inhaler Coach",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#070A0A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-bg">
      <body
        className={`${geist.variable} ${geistMono.variable} ${instrumentSerif.variable} ${stix.variable} font-sans`}
      >
        {children}
      </body>
    </html>
  );
}
