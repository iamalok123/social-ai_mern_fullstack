import { Link } from "react-router-dom";

export default function Logo() {
    return (
        <Link to="/" className="group flex shrink-0 items-center gap-2.5 rounded-lg">
            <img src="/logo.svg" alt="" width={32} height={32} className="size-9 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" />
            <span className="font-sans text-xl font-semibold tracking-tight">Social AI</span>
        </Link>
    );
}
