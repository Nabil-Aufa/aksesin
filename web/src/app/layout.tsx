import type { Metadata } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { PengumumanProfil } from "@/components/navigasi/PengumumanProfil";
import { PenyediaSesi } from "@/lib/auth/sesi";
import "./globals.css";

// Font disimpan di repo (subset latin dari Google Fonts, lisensi OFL di folder fonts),
// supaya build tidak gagal saat Google Fonts tidak bisa dihubungi.
const fontJudul = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  variable: "--font-plus-jakarta-sans",
  weight: "200 800",
  display: "swap",
});

const fontIsi = localFont({
  src: "./fonts/atkinson-hyperlegible-next-latin.woff2",
  variable: "--font-atkinson-hyperlegible",
  weight: "200 800",
  display: "swap",
});

const fontAngka = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  variable: "--font-jetbrains-mono",
  weight: "100 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Aksesin",
    template: "%s | Aksesin",
  },
  description: "Temukan tempat yang sesuai dengan kebutuhan aksesibilitasmu",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${fontJudul.variable} ${fontIsi.variable} ${fontAngka.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#konten-utama"
          className="sr-only rounded-kontrol bg-primer px-4 py-3 font-bold text-latar focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        >
          Lewati ke konten utama
        </a>
        <PenyediaSesi>{children}</PenyediaSesi>
        <Suspense>
          <PengumumanProfil />
        </Suspense>
      </body>
    </html>
  );
}
