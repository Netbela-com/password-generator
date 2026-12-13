import Image from "next/image";
import GeneratorLoader from "@/components/GeneratorLoader";

// Loaded straight from the main website, so a new logo there shows up here without a deploy.
const LOGO_URL = "https://netbela.com/images/logo-color.webp";

const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Netbela Wachtwoord Generator",
    url: "https://password.netbela.com",
    description: "Maak sterke en veilige wachtwoorden online met Netbela",
    applicationCategory: "SecurityApplication",
    operatingSystem: "Web",
};

export default function Home() {
    return (
        <div className="flex flex-col items-center justify-center min-h-dvh bg-zinc-950 px-3 sm:px-4 py-8 sm:py-10 font-sans text-zinc-200">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />

            <div className="mb-8">
                <a href="https://netbela.com">
                    <Image src={LOGO_URL} alt="Netbela" width={180} height={60} priority unoptimized className="h-auto hover:opacity-80 transition-opacity" />
                </a>
            </div>

            <main className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden">
                <div className="bg-gradient-to-br from-secondary/25 via-zinc-900 to-primary/20 px-5 sm:px-6 pt-7 sm:pt-8 pb-5">
                    <h1 className="text-xl font-bold text-zinc-50 tracking-tight">Wachtwoord Generator</h1>
                    <p className="mt-1 text-xs text-zinc-400">Gemaakt in uw browser — uw wachtwoorden worden niet verzonden of opgeslagen.</p>
                </div>

                <div className="p-4 sm:p-6 space-y-6">
                    <GeneratorLoader />

                    <div className="text-sm text-zinc-400 space-y-2">
                        <p>
                            Gebruik deze gratis wachtwoord generator om sterke en veilige wachtwoorden, wachtzinnen en pincodes te maken.
                            Pas de lengte aan en kies welke tekens u wilt gebruiken, zoals hoofdletters, cijfers en symbolen.
                        </p>
                        <p>
                            Sterke wachtwoorden helpen uw accounts beter te beschermen tegen hackers en datalekken.
                            Sla uw wachtwoorden veilig op en gebruik unieke combinaties voor elke service.
                        </p>
                    </div>
                </div>
            </main>

            <footer className="mt-8 text-zinc-600 text-[10px] tracking-widest uppercase font-bold">
                <a href="https://netbela.com" className="hover:text-secondary transition-colors">
                    © 2026 Netbela Hosting
                </a>
            </footer>
        </div>
    );
}
