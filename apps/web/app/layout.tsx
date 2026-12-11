import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./night-city.css";
import { GlobalProviders } from "~/providers/global";
import mark from "../public/forforms-mark.svg";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: { default: "ForForms", template: "%s | ForForms" },
  icons: { icon: mark.src },
  description: "Build forms, share a public link, and review responses in ForForms.",
  openGraph: {
    siteName: "ForForms",
    title: "ForForms",
    description: "Build forms, share a public link, and review responses in ForForms.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <GlobalProviders>{children}</GlobalProviders>
      </body>
    </html>
  );
}
