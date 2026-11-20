import type { Metadata, Viewport } from "next";
import { Roboto, Work_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#003855" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1418" },
  ],
};

const accessibilityInitScript = `try{var s=localStorage.getItem("uct.text-size"),v=s===null?(localStorage.getItem("uct.large-text")==="true"?112.5:100):Number(s);if(!Number.isFinite(v)||v<100||v>200||(v-100)%12.5!==0)v=100;document.documentElement.style.setProperty("--uct-text-scale",String(v/100));if(localStorage.getItem("uct.underline-links")==="true")document.documentElement.setAttribute("data-underline-links","");}catch{}`;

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
      </head>
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          storageKey="theme-preference"
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
