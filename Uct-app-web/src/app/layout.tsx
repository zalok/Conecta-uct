import type { Metadata, Viewport } from "next";
import { Roboto, Work_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { PwaManager } from "@/components/app/pwa-manager";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Conecta UCT",
  description: "Portal móvil institucional de la Universidad Católica de Temuco",
  icons: {
    icon: [
      { url: "/icons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Conecta UCT",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#003855",
};

const accessibilityInitScript = `try{var s=localStorage.getItem("uct.text-size"),v=s===null?(localStorage.getItem("uct.large-text")==="true"?112.5:100):Number(s);if(!Number.isFinite(v)||v<100||v>200||(v-100)%12.5!==0)v=100;document.documentElement.style.setProperty("--uct-text-scale",String(v/100));if(localStorage.getItem("uct.underline-links")==="true")document.documentElement.setAttribute("data-underline-links","");if(localStorage.getItem("uct.reduce-motion")==="true")document.documentElement.setAttribute("data-reduce-motion","");}catch{}`;
const pwaPromptInitScript = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__uctDeferredPrompt=e;});`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${roboto.variable} ${workSans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: accessibilityInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: pwaPromptInitScript }} />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          storageKey="theme-preference"
        >
          {children}
          <Toaster
            position="top-center"
            offset={{ top: "calc(env(safe-area-inset-top, 0px) + 4.5rem)" }}
            mobileOffset={{
              top: "calc(env(safe-area-inset-top, 0px) + 4.5rem)",
              left: "1rem",
              right: "1rem",
            }}
          />
          <PwaManager />
        </ThemeProvider>
      </body>
    </html>
  );
}
