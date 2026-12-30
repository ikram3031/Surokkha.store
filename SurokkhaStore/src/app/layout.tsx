import type { Metadata } from "next";
import { Jost, Manrope, Marcellus, Noto_Sans_Bengali } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { BookmarksProvider } from "@/components/BookmarksProvider";
import "./globals.css";

const marcellus = Marcellus({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-marcellus",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jost",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-sans-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://surokkha.store"),
  title: "Surokkha journal | Wellbeing, explained",
  description:
    "The Surokkha journal — calm, useful guidance for modern wellbeing and intimate care.",
  openGraph: {
    title: "Surokkha journal | Wellbeing, explained",
    description:
      "The Surokkha journal — calm, useful guidance for modern wellbeing and intimate care.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Surokkha journal | Wellbeing, explained",
    description:
      "The Surokkha journal — calm, useful guidance for modern wellbeing and intimate care.",
  },
};

// Renders the root HTML shell and language/bookmark providers for SurokkhaStore
const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${marcellus.variable} ${manrope.variable} ${jost.variable} ${notoSansBengali.variable}`}
    >
      <body>
        <LanguageProvider>
          <BookmarksProvider>{children}</BookmarksProvider>
        </LanguageProvider>
      </body>
    </html>
  );
};

export default RootLayout;
