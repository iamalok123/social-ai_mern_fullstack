import { Link, useLocation } from "react-router-dom";
import NewMenu from "./NewMenu";
import { NAV } from "./nav";

export default function MobileBar() {
    const { pathname } = useLocation();
    const link = ({ to, label, icon: Icon, color, paths }: (typeof NAV)[number]) => {
        const active = paths.includes(pathname);
        return (
            <Link key={to} to={to} aria-current={active ? "page" : undefined} className={`flex flex-1 flex-col items-center gap-0.5 text-xs font-semibold ${active ? "text-ink" : "text-muted"}`}>
                <span className={`flex h-7 w-11 items-center justify-center rounded-full ${active ? `${color} text-night` : ""}`}><Icon className="size-5" aria-hidden="true" /></span>
                {label}
            </Link>
        );
    };
    return (
        <nav aria-label="Pages" className="flex shrink-0 items-center gap-1 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
            {NAV.slice(0, 2).map(link)}
            <NewMenu compact />
            {NAV.slice(2).map(link)}
        </nav>
    );
}
