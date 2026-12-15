import type { Metadata } from "next";
import { DM_Sans, DM_Serif_Display } from "next/font/google";
import "../styles/globals.css";
import Web3Provider from "@/components/Web3Provider";

// Self-hosted at build time by next/font — no request to Google at runtime.
const serif = DM_Serif_Display({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-dm-serif",
  display: "swap",
});

const sans = DM_Sans({
  weight: ["300", "400", "500"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pollis — Decentralized Polling",
  description:
    "Create polls, vote with your wallet. Results are final, transparent, and permanent on the Ethereum blockchain.",
  keywords: ["polling", "web3", "ethereum", "blockchain", "decentralized"],
  authors: [{ name: "PsydoV2", url: "https://github.com/PsydoV2" }],
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Pollis — Decentralized Polling",
    description:
      "Create polls, vote with your wallet. Results are final, transparent, and permanent.",
    url: "https://github.com/PsydoV2/Pollis",
    siteName: "Pollis",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Web3Provider>{children}</Web3Provider>
      </body>
    </html>
  );
}
