import { PLATFORMS } from "../../assets/assets";

export const networkName = (id: string): string => (id === "twitter" ? "X" : PLATFORMS.find((platform) => platform.id === id)?.name ?? id);

/** A network's logo on a white tile */
export default function NetworkIcon({ id, className = "size-6 rounded-lg" }: { id: string; className?: string }) {
    const platform = PLATFORMS.find((item) => item.id === id);
    if (!platform) return null;
    const Logo = platform.icon;
    return (
        <span className={`flex shrink-0 items-center justify-center border border-line bg-white ${className}`} title={networkName(id)}>
            <Logo className="size-[58%]" style={{ color: platform.color }} aria-hidden="true" />
            <span className="sr-only">{networkName(id)}</span>
        </span>
    );
}
