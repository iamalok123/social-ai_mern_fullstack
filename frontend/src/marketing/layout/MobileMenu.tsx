import { useRef } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { LOGIN_PATH, PRICING_PATH } from "../content/navigation";
import AccountButton from "./AccountButton";
import Logo from "./Logo";
import { ChannelLinks, FeatureLinks } from "./MenuLinks";
import ThemeButton from "./ThemeButton";

const ICON_BUTTON = "flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-night bg-pop-sun text-night";
const ROW_LINK = "flex h-14 flex-1 items-center justify-center rounded-2xl border-2 border-night font-semibold text-night";

/** A native modal dialog, which traps focus and closes on Escape by itself. */
export default function MobileMenu({ signedIn }: { signedIn: boolean }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const close = () => dialog.current?.close();

    return (
        <>
            <button type="button" className={`${ICON_BUTTON} lg:hidden`} aria-label="Open menu" onClick={() => dialog.current?.showModal()}>
                <Menu className="size-6" aria-hidden="true" />
            </button>
            <dialog
                ref={dialog}
                aria-label="Menu"
                className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-canvas text-ink"
                onClick={(event) => event.target === event.currentTarget && close()}
            >
                <div className="flex h-full flex-col">
                    <div className="flex h-20 shrink-0 items-center justify-between px-5" onClick={(event) => (event.target as Element).closest("a") && close()}>
                        <Logo />
                        <button type="button" className={ICON_BUTTON} aria-label="Close menu" onClick={close}>
                            <X className="size-6" aria-hidden="true" />
                        </button>
                    </div>
                    <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 pb-6">
                        <h2 className="pb-3 pt-2 font-sans text-2xl font-semibold">Features</h2>
                        <div className="grid grid-cols-2 gap-3"><FeatureLinks onNavigate={close} /></div>
                        <h2 className="pb-3 pt-7 font-sans text-2xl font-semibold">Channels</h2>
                        <div className="grid grid-cols-3 gap-3"><ChannelLinks onNavigate={close} /></div>
                        <div className="mt-7 flex items-center gap-3">
                            <Link to={PRICING_PATH} onClick={close} className={`${ROW_LINK} bg-pop-mint`}>Pricing</Link>
                            {!signedIn && <Link to={LOGIN_PATH} onClick={close} className={`${ROW_LINK} bg-pop-pink`}>Log in</Link>}
                            <ThemeButton />
                        </div>
                    </nav>
                    <div className="shrink-0 border-t border-line p-5 pb-6">
                        <AccountButton signedIn={signedIn} className="w-full" />
                    </div>
                </div>
            </dialog>
        </>
    );
}
