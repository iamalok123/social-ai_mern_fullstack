import { Link } from "react-router-dom";
import { FOOTER_GROUPS } from "../content/navigation";
import { Container } from "../ui/Section";
import Logo from "./Logo";

export default function Footer() {
    return (
        <footer className="on-pop bg-night text-paper">
            <Container className="grid gap-10 py-14 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
                <div className="sm:col-span-3 lg:col-span-1">
                    <Logo />
                    <p className="mt-4 max-w-xs text-paper/75">Draft, preview and schedule social posts for five networks.</p>
                </div>
                {FOOTER_GROUPS.map((group) => (
                    <nav key={group.title} aria-label={group.title}>
                        <h2 className="font-semibold">{group.title}</h2>
                        <ul className="mt-3">
                            {group.links.map((link) => (
                                <li key={link.to}>
                                    <Link to={link.to} className="inline-block py-1.5 text-paper/75 hover:text-paper transition-colors">{link.label}</Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                ))}
            </Container>
            <Container className="pb-8 text-sm text-paper/75">© {new Date().getFullYear()} Social AI</Container>
        </footer>
    );
}
