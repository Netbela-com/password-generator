"use client";

import dynamic from "next/dynamic";

// The generator depends on the browser's random source and saved settings, so
// it only renders on the client; the server sends a placeholder of equal height.
const Generator = dynamic(() => import("./Generator"), {
    ssr: false,
    loading: () => <div className="h-96 animate-pulse rounded-2xl bg-zinc-950/60" aria-hidden="true" />,
});

export default function GeneratorLoader() {
    return <Generator />;
}
