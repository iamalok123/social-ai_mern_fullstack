import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { PLATFORMS } from "../../assets/assets";
import { networkName } from "../ui/NetworkIcon";
import { FIELD } from "../ui/styles";

const CHIP = "flex items-center gap-2 rounded-full border-2 px-4 py-2 text-[15px] font-semibold transition-colors";

interface ChoiceProps {
    label: string;
    options: string[];
    value: string[];
    onChange: (value: string[]) => void;
    /** Only one answer at a time */
    single?: boolean;
    color?: string;
}

export function Choice({ label, options, value, onChange, single = false, color = "bg-pop-sun" }: ChoiceProps) {
    const toggle = (option: string) => {
        const chosen = value.includes(option);
        if (single) onChange(chosen ? [] : [option]);
        else onChange(chosen ? value.filter((item) => item !== option) : [...value, option]);
    };
    return (
        <fieldset>
            <legend className="mb-2.5 font-semibold">{label}</legend>
            <div className="flex flex-wrap gap-2">
                {options.map((option) => {
                    const chosen = value.includes(option);
                    return (
                        <button key={option} type="button" aria-pressed={chosen} onClick={() => toggle(option)} className={`${CHIP} ${chosen ? `border-night text-night ${color}` : "border-line bg-surface hover:border-outline"}`}>
                            {option}
                            {chosen && <Check className="size-4 stroke-[3]" aria-hidden="true" />}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
}

export function ChannelChoice({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
    return (
        <fieldset>
            <legend className="mb-2.5 font-semibold">{label}</legend>
            <div className="flex flex-wrap gap-2.5">
                {PLATFORMS.map(({ id, icon: Logo, color }) => {
                    const chosen = value.includes(id);
                    return (
                        <button key={id} type="button" aria-pressed={chosen} onClick={() => onChange(chosen ? value.filter((item) => item !== id) : [...value, id])} className={`${CHIP} ${chosen ? "border-night bg-pop-mint text-night" : "border-line bg-surface hover:border-outline"}`}>
                            <span className="flex size-6 items-center justify-center rounded-md bg-white"><Logo className="size-4" style={{ color }} aria-hidden="true" /></span>
                            {networkName(id)}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
}

interface TextProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    maxLength: number;
    rows?: number;
    autoFocus?: boolean;
}

export function TextField({ label, value, onChange, rows, ...rest }: TextProps) {
    const props = { value, onChange: (event: { target: { value: string } }) => onChange(event.target.value), className: FIELD, ...rest };
    return (
        <label className="block font-semibold">
            <span className="mb-2 block">{label}</span>
            {rows ? <textarea rows={rows} {...props} className={`${FIELD} resize-y font-normal`} /> : <input type="text" {...props} className={`${FIELD} font-normal`} />}
        </label>
    );
}

export function Group({ children }: { children: ReactNode }) {
    return <div className="space-y-6">{children}</div>;
}
