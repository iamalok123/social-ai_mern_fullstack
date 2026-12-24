import { useRef } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import ThemeToggle from "../../components/ThemeToggle";
import { LOGIN_PATH, PRICING_PATH } from "../content/navigation";
import AccountButton from "./AccountButton";
import Logo from "./Logo";
import { ChannelLinks, FeatureLinks } from "./MenuLinks";

const ICON_BUTTON = "flex size-11 items-center justify-center rounded-full hover:bg-ink/6";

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
                    <div className="flex h-18 shrink-0 items-center justify-between px-5" onClick={(event) => (event.target as Element).closest("a") && close()}>
                        <Logo />
                        <button type="button" className={ICON_BUTTON} aria-label="Close menu" onClick={close}>
                            <X className="size-6" aria-hidden="true" />
                        </button>
                    </div>
                    <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-2 pb-6">
                        <h2 className="px-3 pb-1 pt-3 font-semibold">Features</h2>
                        <FeatureLinks onNavigate={close} />
                        <h2 className="px-3 pb-1 pt-6 font-semibold">Channels</h2>
                        <ChannelLinks onNavigate={close} />
                        <div className="mx-3 mt-6 flex items-center justify-between border-t border-line pt-5">
                            <Link to={PRICING_PATH} onClick={close} className="py-2 font-semibold">Pricing</Link>
                            {!signedIn && <Link to={LOGIN_PATH} onClick={close} className="py-2 font-semibold">Log in</Link>}
                            <ThemeToggle />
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
