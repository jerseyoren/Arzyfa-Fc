import type { Metadata, Viewport } from "next";
import { Anton, Archivo } from "next/font/google";
import { isSitePublic, siteConfig } from "@/lib/site-config";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name}: ${siteConfig.motto}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  // Until launch, the site must not appear on Google. Set SITE_PUBLIC=true when it goes public.
  robots: isSitePublic() ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0B0C0E",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${anton.variable} ${archivo.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
