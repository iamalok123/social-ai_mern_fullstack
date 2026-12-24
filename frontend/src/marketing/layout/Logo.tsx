import { Link } from "react-router-dom";

export default function Logo() {
    return (
        <Link to="/" className="flex shrink-0 items-center gap-2.5 rounded-lg">
            <img src="/logo.svg" alt="" width={32} height={32} className="size-8" />
            <span className="font-sans text-xl font-semibold tracking-tight">Social AI</span>
        </Link>
    );
}
