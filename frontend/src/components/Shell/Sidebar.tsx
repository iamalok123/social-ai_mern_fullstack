import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronsUpDown, LogOut, Moon, Plus, Settings, Sun, TriangleAlert, X } from "lucide-react";
import { useAppData } from "../../context/AppDataContext";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { PUBLISH_VIEWS } from "../../utils/postUtils";
import Menu from "../ui/Menu";
import NetworkIcon, { networkName } from "../ui/NetworkIcon";
import { ICON_BUTTON, MENU_ITEM } from "../ui/styles";
import Avatar from "./Avatar";
import NewMenu from "./NewMenu";
import { NAV } from "./nav";

const ROW = "flex items-center gap-3 rounded-xl px-2.5 py-2 text-[15px] font-semibold transition-colors";
const rowClass = (active: boolean) => `${ROW} ${active ? "bg-surface text-ink shadow-sm" : "text-muted hover:bg-ink/6 hover:text-ink"}`;

const handleOf = (account: any): string => (account.handle ? `@${String(account.handle).replace(/^@/, "")}` : networkName(account.platform));

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { pathname, search } = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { posts, accounts, accountsState } = useAppData();
    const queued = posts.filter(PUBLISH_VIEWS.queue.includes).length;
    const channel = pathname === "/schedule" ? new URLSearchParams(search).get("channel") : null;
    const ThemeIcon = theme === "dark" ? Sun : Moon;

    return (
        <aside
            aria-label="Main menu"
            className={`fixed inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col gap-5 bg-ground px-3 pb-3 pt-4 transition-transform md:visible md:static md:w-60 md:translate-x-0 ${open ? "translate-x-0 shadow-2xl" : "invisible -translate-x-full"}`}
        >
            <div className="flex items-center justify-between px-1.5">
                <Link to="/dashboard" onClick={onClose} className="group flex items-center gap-2.5 rounded-lg">
                    <img src="/logo.svg" alt="" width={32} height={32} className="size-8 transition-transform duration-300 group-hover:-rotate-12" />
                    <span className="font-sans text-lg font-semibold tracking-tight">Social AI</span>
                </Link>
                <button type="button" onClick={onClose} aria-label="Close menu" className={`${ICON_BUTTON} md:hidden`}><X className="size-5" /></button>
            </div>

            <NewMenu onPick={onClose} />

            <nav aria-label="Pages" className="space-y-1">
                {NAV.map(({ to, label, icon: Icon, color, paths }) => {
                    const active = paths.includes(pathname) && !channel;
                    return (
                        <Link key={to} to={to} onClick={onClose} aria-current={active ? "page" : undefined} className={rowClass(active)}>
                            <span className={`flex size-7 items-center justify-center rounded-lg ${active ? `${color} text-night` : ""}`}><Icon className="size-4.5" aria-hidden="true" /></span>
                            {label}
                            {label === "Publish" && queued > 0 && <span className="ml-auto min-w-6 rounded-full bg-pop-sun px-1.5 text-center text-sm text-night" title={`${queued} in the queue`}>{queued}</span>}
                        </Link>
                    );
                })}
            </nav>

            <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center justify-between pl-2.5">
                    <h2 className="text-sm font-semibold text-muted">Channels</h2>
                    <Link to="/accounts" onClick={onClose} aria-label="Add or manage channels" title="Add or manage channels" className={ICON_BUTTON}><Plus className="size-4.5" /></Link>
                </div>
                <ul className="min-h-0 space-y-1 overflow-y-auto">
                    {accounts.map((account) => {
                        const expired = account.status !== "connected";
                        const active = channel === account.platform;
                        return (
                            <li key={account._id}>
                                <Link to={expired ? "/accounts" : `/schedule?channel=${account.platform}`} onClick={onClose} aria-current={active ? "page" : undefined} className={rowClass(active)}>
                                    <NetworkIcon id={account.platform} className="size-7 rounded-lg" />
                                    <span className="min-w-0 truncate font-medium">{handleOf(account)}</span>
                                    {expired && <TriangleAlert className="ml-auto size-4 shrink-0 text-accent" aria-label="Needs to be connected again" />}
                                </Link>
                            </li>
                        );
                    })}
                    {accountsState === "ready" && accounts.length === 0 && (
                        <li>
                            <Link to="/accounts" onClick={onClose} className="mx-1 mt-1 flex items-center gap-2 rounded-xl border-2 border-dashed border-muted/50 px-3 py-2.5 text-[15px] font-semibold text-muted hover:border-outline hover:text-ink">
                                <Plus className="size-4" aria-hidden="true" />Connect a channel
                            </Link>
                        </li>
                    )}
                </ul>
            </div>

            <div className="space-y-1">
                <Link to="/settings" onClick={onClose} aria-current={pathname === "/settings" ? "page" : undefined} className={rowClass(pathname === "/settings")}>
                    <span className="flex size-7 items-center justify-center"><Settings className="size-4.5" aria-hidden="true" /></span>Settings
                </Link>
                <Menu
                    label="Your account"
                    position="bottom-full left-0 mb-2 w-full"
                    buttonClass="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-ink/6"
                    button={
                        <>
                            <Avatar name={user?.name} picture={user?.picture} />
                            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{user?.name}</span>
                            <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
                        </>
                    }
                >
                    {() => (
                        <>
                            <p className="truncate px-3 pb-1.5 pt-1 text-sm text-muted">{user?.email}</p>
                            <button type="button" className={MENU_ITEM} onClick={toggleTheme}>
                                <ThemeIcon className="size-4.5 text-accent" aria-hidden="true" />{theme === "dark" ? "Light" : "Dark"} mode
                            </button>
                            <button type="button" className={MENU_ITEM} onClick={() => { logout(); navigate("/"); }}>
                                <LogOut className="size-4.5 text-accent" aria-hidden="true" />Log out
                            </button>
                        </>
                    )}
                </Menu>
            </div>
        </aside>
    );
}
