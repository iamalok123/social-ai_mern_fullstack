import { useRef, type KeyboardEvent, type ReactNode } from "react";

interface TabsProps<T extends string> {
    id: string;
    label: string;
    items: { value: T; content: ReactNode }[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
    tabClass: (selected: boolean) => string;
}

/** Accessible tab list. Render the panel with id={`${id}-panel`} and role="tabpanel". */
export default function Tabs<T extends string>({ id, label, items, value, onChange, className = "", tabClass }: TabsProps<T>) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);

    const onKeyDown = (event: KeyboardEvent, index: number) => {
        const last = items.length - 1;
        const next = {
            ArrowRight: index === last ? 0 : index + 1,
            ArrowLeft: index === 0 ? last : index - 1,
            Home: 0,
            End: last,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        onChange(items[next].value);
        refs.current[next]?.focus();
    };

    return (
        <div role="tablist" aria-label={label} className={className}>
            {items.map((item, index) => {
                const selected = item.value === value;
                return (
                    <button
                        key={item.value}
                        ref={(element) => { refs.current[index] = element; }}
                        type="button"
                        role="tab"
                        id={`${id}-tab-${item.value}`}
                        aria-selected={selected}
                        aria-controls={`${id}-panel`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => onChange(item.value)}
                        onKeyDown={(event) => onKeyDown(event, index)}
                        className={tabClass(selected)}
                    >
                        {item.content}
                    </button>
                );
            })}
        </div>
    );
}
