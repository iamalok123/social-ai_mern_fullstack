import { useState } from "react";

export default function Avatar({ name, picture, className = "size-8" }: { name?: string; picture?: string; className?: string }) {
    const [broken, setBroken] = useState<string | null>(null);
    if (picture && broken !== picture) {
        return <img src={picture} alt="" referrerPolicy="no-referrer" onError={() => setBroken(picture)} className={`${className} shrink-0 rounded-full object-cover`} />;
    }
    return (
        <span className={`${className} flex shrink-0 items-center justify-center rounded-full bg-pop-pink font-sans text-sm font-bold text-night`} aria-hidden="true">
            {name?.trim().charAt(0).toUpperCase() || "?"}
        </span>
    );
}
