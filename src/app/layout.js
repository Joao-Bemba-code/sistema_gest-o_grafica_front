import Script from "next/script";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import PwaReload from "@/components/PwaReload";
import { Inter, JetBrains_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const jetBrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbmono" });
// Archivo é auto-alojada: o servidor de dev não alcança fonts.googleapis.com.
const archivo = localFont({
  src: [
    { path: "./fonts/Archivo-Variable.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/Archivo-Variable-ext.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata = {
  title: "KAMGEST - Gestão de Gráfica",
  description: "Sistema de Gestão para Indústria Gráfica",
  applicationName: "KAMGEST",
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "KAMGEST",
  },
};

export const viewport = {
  themeColor: "#ffffff",
  colorScheme: "light dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-br" className={`${inter.variable} ${jetBrainsMono.variable} ${archivo.variable} antialiased`} suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/fonts/material-symbols-outlined.css" />
        {/* Aplica o tema guardado antes do primeiro paint para evitar flash
            e manter o <html> coerente com o estado do ThemeContext. */}
        <Script id="tema-inicial" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem("sigraf-theme");if(t==="dark"){document.documentElement.classList.add("dark")}else{document.documentElement.classList.remove("dark")}}catch(e){}})()`}
        </Script>
      </head>
      <body className="bg-background text-foreground min-h-screen">
        <ThemeProvider>
          <AuthProvider>
            <PwaReload />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}