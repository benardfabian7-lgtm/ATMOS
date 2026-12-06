import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const vercelDomain =
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (vercelDomain
    ? `https://${vercelDomain}`
    : process.env.NODE_ENV === "development"
      ? "http://127.0.0.1:3000"
      : undefined);

export const metadata: Metadata = {
  title: "ATMOS 5.0 — Weather, beautifully understood",
  description:
    "Location-aware weather intelligence, shaped by your local time and conditions.",
  applicationName: "ATMOS",
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  alternates: siteUrl ? { canonical: siteUrl } : undefined,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon", type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    title: "ATMOS 5.0 — Weather, beautifully understood",
    description:
      "Location-aware weather intelligence, shaped by your local time and conditions.",
    siteName: "ATMOS",
    type: "website",
    url: siteUrl,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "ATMOS — premium weather intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ATMOS 5.0 — Weather, beautifully understood",
    description:
      "Location-aware weather intelligence, shaped by your local time and conditions.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
