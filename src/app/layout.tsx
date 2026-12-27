import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Outfit, Roboto, Roboto_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { M3ThemeProvider } from "@/components/theme/theme-provider";
import { Navbar } from "@/components/layout/navbar";
import { RegisterSW } from "@/components/pwa/register-sw";
import { M3_THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const roboto = Roboto({
  variable: "--font-m3-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

const robotoMono = Roboto_Mono({
  variable: "--font-m3-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-brand",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Syncflix - Absolute cinema",
  description: "Modern cinema streaming interface powered by TMDB.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Syncflix",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#16130F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-m3-seed="gold"
      suppressHydrationWarning
      className={`${roboto.variable} ${robotoMono.variable} ${outfit.variable} dark h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: M3_THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-surface text-on-surface antialiased pb-24 md:pb-0">
        <M3ThemeProvider>
          <TooltipProvider>
            <Suspense fallback={<div className="h-20" />}>
              <Navbar />
            </Suspense>
            <main className="flex-1">{children}</main>
            <RegisterSW />
          </TooltipProvider>
        </M3ThemeProvider>
      </body>
    </html>
  );
}
