import type { IconItem, PopColor } from "../content/types";
import Icon from "../ui/Icon";
import { POP_BG } from "../ui/styles";

/** Items without their own colour use `color`. */
export default function ToolGrid({ items, color = "sun" }: { items: (IconItem & { color?: PopColor })[]; color?: PopColor }) {
    return (
        <ul className="grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
                <li key={item.title} className="flex gap-4">
                    <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl text-night ${POP_BG[item.color ?? color]}`}>
                        <Icon name={item.icon} className="size-6" />
                    </span>
                    <div>
                        <h3 className="font-sans text-xl font-semibold">{item.title}</h3>
                        <p className="mt-1 text-muted text-pretty">{item.text}</p>
                    </div>
                </li>
            ))}
        </ul>
    );
}
