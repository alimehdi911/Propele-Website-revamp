import type { Metadata } from "next";
import { Instrument_Serif, Inter, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
});

export const metadata: Metadata = {
  title: "Propele — Custom software, cloud, and AI",
  description:
    "Propele is a Markham software studio building custom software, mobile applications, cloud systems, and AI solutions.",
  openGraph: {
    title: "Propele — Custom software, cloud, and AI",
    description:
      "A Canadian software studio helping businesses build, modernise, and scale.",
    url: "https://propele.ca/",
    siteName: "Propele",
    locale: "en_CA",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable} ${instrument.variable}`}>
      <body>{children}</body>
    </html>
  );
}
