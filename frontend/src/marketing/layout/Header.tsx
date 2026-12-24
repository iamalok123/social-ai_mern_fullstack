import { Link } from "react-router-dom";
import ThemeToggle from "../../components/ThemeToggle";
import { useAuth } from "../../context/AuthContext";
import { LOGIN_PATH, PRICING_PATH } from "../content/navigation";
import AccountButton from "./AccountButton";
import Logo from "./Logo";
import { ChannelLinks, FeatureLinks } from "./MenuLinks";
import MobileMenu from "./MobileMenu";
import NavMenu from "./NavMenu";

const LINK = "flex h-11 items-center rounded-full px-4 font-medium hover:bg-ink/6 transition-colors";

export default function Header() {
    const signedIn = Boolean(useAuth().user);

    return (
        <header className="sticky top-0 z-40 border-b border-line bg-canvas">
            <div className="mx-auto flex h-18 max-w-[1264px] items-center gap-6 px-5 sm:px-8">
                <Logo />
                <nav aria-label="Main" className="hidden items-center lg:flex">
                    <NavMenu label="Features">{(close) => <FeatureLinks onNavigate={close} />}</NavMenu>
                    <NavMenu label="Channels">{(close) => <ChannelLinks onNavigate={close} />}</NavMenu>
                    <Link to={PRICING_PATH} className={LINK}>Pricing</Link>
                </nav>
                <div className="ml-auto flex items-center gap-3">
                    <div className="hidden lg:block"><ThemeToggle /></div>
                    {!signedIn && <Link to={LOGIN_PATH} className={`${LINK} hidden lg:flex`}>Log in</Link>}
                    <AccountButton signedIn={signedIn} />
                    <MobileMenu signedIn={signedIn} />
                </div>
            </div>
        </header>
    );
}
