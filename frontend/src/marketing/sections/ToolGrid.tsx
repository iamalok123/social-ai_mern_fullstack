import type { IconItem, PopColor } from "../content/types";
import Icon from "../ui/Icon";
import { order } from "../ui/order";
import Scene from "../ui/Scene";
import { POP_BG } from "../ui/styles";

const MOTIONS = ["a-wobble", "a-beat", "a-slide"];

export default function ToolGrid({ items, color }: { items: IconItem[]; color: PopColor }) {
    return (
        <Scene>
            <ul className="grid gap-6 md:grid-cols-3">
                {items.map((item, index) => (
                    <li key={item.title} className="pop-in overflow-hidden rounded-3xl border border-line bg-surface text-center" style={order(index)}>
                        <div className={`halftone flex h-44 items-center justify-center text-night ${POP_BG[color]}`}>
                            <span className={`flex size-24 items-center justify-center rounded-full border-2 border-night bg-white ${MOTIONS[index % MOTIONS.length]}`}>
                                <Icon name={item.icon} className="size-11" />
                            </span>
                        </div>
                        <div className="p-6">
                            <h3 className="font-sans text-xl font-semibold">{item.title}</h3>
                            <p className="mt-1 text-muted text-pretty">{item.text}</p>
                        </div>
                    </li>
                ))}
            </ul>
        </Scene>
    );
}
