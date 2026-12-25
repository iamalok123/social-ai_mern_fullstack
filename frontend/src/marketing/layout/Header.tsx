import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { LOGIN_PATH, PRICING_PATH } from "../content/navigation";
import AccountButton from "./AccountButton";
import Logo from "./Logo";
import { ChannelLinks, FeatureLinks } from "./MenuLinks";
import MobileMenu from "./MobileMenu";
import NavMenu from "./NavMenu";
import { NAV_ITEM } from "./navStyles";
import ThemeButton from "./ThemeButton";

/** A floating bar. The page scrolls behind it, so the space around it lets clicks through. */
export default function Header() {
    const signedIn = Boolean(useAuth().user);

    return (
        <header className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:px-6 md:pt-4">
            <div className="pop-edge pointer-events-auto mx-auto flex h-16 max-w-[1200px] items-center gap-5 rounded-full bg-surface pl-4 pr-2 md:h-18 md:pl-6 md:pr-3">
                <Logo />
                <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
                    <NavMenu label="Features" section="/features" color="sun">{(close) => <FeatureLinks onNavigate={close} />}</NavMenu>
                    <NavMenu label="Channels" section="/channels" color="sky">{(close) => <ChannelLinks onNavigate={close} />}</NavMenu>
                    <NavLink to={PRICING_PATH} className={`${NAV_ITEM} hover:bg-pop-mint aria-[current=page]:bg-pop-mint`}>Pricing</NavLink>
                </nav>
                <div className="ml-auto flex items-center gap-2 lg:gap-3">
                    <div className="hidden lg:block"><ThemeButton /></div>
                    {!signedIn && <NavLink to={LOGIN_PATH} className={`${NAV_ITEM} hidden hover:bg-pop-pink lg:flex`}>Log in</NavLink>}
                    <AccountButton signedIn={signedIn} />
                    <MobileMenu signedIn={signedIn} />
                </div>
            </div>
        </header>
    );
}
