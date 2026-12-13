import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    metadataBase: new URL("https://password.netbela.com"),
    title: "Wachtwoord Generator | Netbela",
    description:
        "Genereer sterke, veilige wachtwoorden, wachtzinnen en pincodes online met Netbela. Kies lengte, gebruik cijfers, symbolen, hoofdletters en meer.",
    keywords: ["wachtwoord generator", "sterke wachtwoorden", "wachtzin", "online tool", "password generator", "security", "Netbela"],
    robots: { index: true, follow: true },
    alternates: { canonical: "/" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="nl">
            <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}</body>
        </html>
    );
}
