import { NavLink } from "react-router-dom";
import ChannelIcon from "../ui/ChannelIcon";
import Icon from "../ui/Icon";
import { POP_BG } from "../ui/styles";
import { CHANNEL_ITEMS, FEATURE_ITEMS } from "./menuItems";

const ITEM = "flex items-center gap-3 rounded-2xl p-3 hover:bg-ink/6 aria-[current=page]:bg-ink/6 transition-colors";

export function FeatureLinks({ onNavigate }: { onNavigate: () => void }) {
    return FEATURE_ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} onClick={onNavigate} className={ITEM}>
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-night ${POP_BG[item.color]}`}>
                <Icon name={item.icon} />
            </span>
            <span>
                <span className="block font-semibold text-ink">{item.name}</span>
                <span className="block text-sm text-muted">{item.text}</span>
            </span>
        </NavLink>
    ));
}

export function ChannelLinks({ onNavigate }: { onNavigate: () => void }) {
    return CHANNEL_ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} onClick={onNavigate} className={ITEM}>
            <ChannelIcon slug={item.slug} className="size-10 border border-line" />
            <span>
                <span className="block font-semibold text-ink">{item.name}</span>
                <span className="block text-sm text-muted">{item.text}</span>
            </span>
        </NavLink>
    ));
}
