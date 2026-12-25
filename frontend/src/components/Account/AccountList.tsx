import { Plus, RefreshCw, TriangleAlert, Unplug } from "lucide-react";
import { PLATFORMS } from "../../assets/assets";
import { getInstagramBadgeInfo } from "../../utils/accountUtils";
import Button from "../ui/Button";
import { networkName } from "../ui/NetworkIcon";
import { ICON_BUTTON, PANEL } from "../ui/styles";

interface AccountListProps {
    accounts: any[];
    connecting: string | null;
    onConnect: (platformId: string) => void;
    onDisconnect: (account: any) => void;
}

const WHAT_YOU_CAN_POST: Record<string, string> = {
    twitter: "Text, pictures, video",
    linkedin: "Text, pictures, video, first comment",
    facebook: "Posts, reels, stories",
    instagram: "Posts, reels, stories",
    youtube: "Videos, Shorts",
};

const handleOf = (account: any): string => (account.handle ? `@${String(account.handle).replace(/^@/, "")}` : "Connected");

export default function AccountList({ accounts, connecting, onConnect, onDisconnect }: AccountListProps) {
    const rows = PLATFORMS.flatMap((platform) => {
        const own = accounts.filter((account) => account.platform === platform.id);
        return own.length > 0 ? own.map((account) => ({ platform, account })) : [{ platform, account: null }];
    }).sort((a, b) => Number(b.account !== null) - Number(a.account !== null));

    return (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ platform, account }) => {
                const Logo = platform.icon;
                const expired = account !== null && account.status !== "connected";
                const instagram = account && !expired && platform.id === "instagram" ? getInstagramBadgeInfo(account) : null;
                return (
                    <li key={account?._id ?? platform.id} className={`${PANEL} flex flex-col p-5 ${account ? "" : "border-2 border-dashed bg-transparent"}`}>
                        <div className="flex items-start justify-between">
                            <span className="flex size-14 items-center justify-center rounded-2xl border border-line bg-white"><Logo className="size-7" style={{ color: platform.color }} aria-hidden="true" /></span>
                            {account && (
                                <button type="button" onClick={() => onDisconnect(account)} aria-label={`Disconnect ${networkName(platform.id)}`} title="Disconnect" className={ICON_BUTTON}><Unplug className="size-4.5" /></button>
                            )}
                        </div>
                        <h2 className="mt-4 font-sans text-xl font-semibold">{networkName(platform.id)}</h2>
                        <p className="truncate text-[15px] text-muted">{account ? handleOf(account) : WHAT_YOU_CAN_POST[platform.id]}</p>
                        <div className="mt-4 flex min-h-9 flex-wrap items-center gap-2">
                            {!account && <Button size="sm" loading={connecting === platform.id} disabled={connecting !== null} onClick={() => onConnect(platform.id)}><Plus className="size-4" aria-hidden="true" />Connect</Button>}
                            {expired && (
                                <>
                                    <Button size="sm" variant="primary" loading={connecting === platform.id} disabled={connecting !== null} onClick={() => onConnect(platform.id)}><RefreshCw className="size-4" aria-hidden="true" />Connect again</Button>
                                    <span className="flex items-center gap-1 text-sm font-semibold text-accent"><TriangleAlert className="size-4" aria-hidden="true" />Access ran out</span>
                                </>
                            )}
                            {account && !expired && <span className="rounded-full bg-pop-mint px-3 py-1 text-sm font-semibold text-night">Ready to post</span>}
                            {instagram && <span title={instagram.tooltip} className="rounded-full bg-ink/8 px-3 py-1 text-sm font-semibold">{instagram.badgeText}</span>}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
