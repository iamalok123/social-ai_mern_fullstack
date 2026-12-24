import type { ReactNode } from "react";
import { PRICING } from "../content/pricing";
import Icon from "../ui/Icon";
import { order } from "../ui/order";
import Scene from "../ui/Scene";
import PriceSticker from "../visuals/PriceSticker";

/** The $0 sticker beside everything it includes. `children` holds the heading and button. */
export default function PricingPanel({ children }: { children: ReactNode }) {
    return (
        <Scene className="on-pop halftone grid items-center gap-8 rounded-3xl bg-pop-violet p-7 text-night lg:grid-cols-[auto_1fr_1.5fr] lg:gap-12 lg:p-12">
            <PriceSticker className="mx-auto w-56 md:w-64" />
            <div className="text-center lg:text-left">{children}</div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PRICING.included.map((item, index) => (
                    <li key={item.label} className="pop-in flex flex-col items-center gap-2 rounded-2xl bg-white p-3 text-center text-sm font-semibold leading-tight" style={order(index)}>
                        <Icon name={item.icon} className="size-8" />{item.label}
                    </li>
                ))}
            </ul>
        </Scene>
    );
}
