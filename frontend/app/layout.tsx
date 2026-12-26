import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Artha Wealth — Finance Research & Planning Hub",
  description: "India & global market overview (delayed quotes), verified AMFI EOD mutual fund NAVs, daily reference FX rates, SIP step-up planner, and local portfolio XIRR tracker.",
  keywords: "finance hub, India mutual funds, AMFI NAV, SIP calculator, XIRR tracker, currency converter, global indices",
  openGraph: {
    title: "Artha Wealth — Finance Research & Planning Hub",
    description: "Delayed global market indices, verified AMFI EOD mutual funds, daily reference FX rates, SIP planning, and local portfolio XIRR tracking.",
    url: "https://artha-wealth.vercel.app",
    siteName: "Artha Wealth",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Artha Wealth — Finance Research & Planning Hub",
    description: "Delayed global market indices, verified AMFI EOD mutual funds, daily reference FX rates, SIP planning, and local portfolio XIRR tracking.",
  },
  icons: {
    icon: "/icon?v=4",
    apple: "/apple-icon?v=4",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Artha Wealth",
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  interactiveWidget: "resizes-visual",
};

import { GlobalSplashScreen } from "@/components/global-splash-screen";
import { Prefetcher } from "@/components/prefetcher";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground min-h-screen transition-colors duration-200">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange={false}
        >
          <GlobalSplashScreen />
          <Prefetcher />
          {children}
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
