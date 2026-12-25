import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import type { PopColor } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";
import Icon from "../ui/Icon";
import { POP_BG } from "../ui/styles";
import { CHANNEL_ITEMS, FEATURE_ITEMS } from "./menuItems";

interface TileProps {
    to: string;
    name: string;
    color: PopColor;
    onNavigate: () => void;
    children: ReactNode;
}

function Tile({ to, name, color, onNavigate, children }: TileProps) {
    return (
        <NavLink
            to={to}
            onClick={onNavigate}
            className={`on-pop halftone group flex flex-col items-center gap-3 rounded-2xl border-2 border-transparent px-2 pb-3 pt-5 font-semibold text-night transition hover:-translate-y-1 hover:border-night aria-[current=page]:border-night ${POP_BG[color]}`}
        >
            <span className="transition-transform duration-200 group-hover:-rotate-8 group-hover:scale-110">{children}</span>
            {name}
        </NavLink>
    );
}

export function FeatureLinks({ onNavigate }: { onNavigate: () => void }) {
    return FEATURE_ITEMS.map(({ icon, ...item }) => (
        <Tile key={item.to} {...item} onNavigate={onNavigate}>
            <span className="flex size-14 items-center justify-center rounded-2xl border-2 border-night bg-white"><Icon name={icon} className="size-7" /></span>
        </Tile>
    ));
}

export function ChannelLinks({ onNavigate }: { onNavigate: () => void }) {
    return CHANNEL_ITEMS.map(({ slug, ...item }) => (
        <Tile key={item.to} {...item} onNavigate={onNavigate}>
            <ChannelIcon slug={slug} className="size-14 border-2 border-night" />
        </Tile>
    ));
}
