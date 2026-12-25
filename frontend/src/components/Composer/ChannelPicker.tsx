import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { PLATFORMS } from "../../assets/assets";
import { networkName } from "../ui/NetworkIcon";

interface ChannelPickerProps {
    selected: string[];
    accounts: any[];
    onToggle: (id: string) => void;
}

export default function ChannelPicker({ selected, accounts, onToggle }: ChannelPickerProps) {
    const statusOf = (id: string) => accounts.find((account) => account.platform === id)?.status;
    const missing = selected.filter((id) => statusOf(id) !== "connected");
    return (
        <div>
            <div role="group" aria-label="Channels" className="flex flex-wrap gap-2.5">
                {PLATFORMS.map(({ id, icon: Logo, color }) => {
                    const active = selected.includes(id);
                    const connected = statusOf(id) === "connected";
                    return (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onToggle(id)}
                            title={connected ? networkName(id) : `${networkName(id)} is not connected`}
                            className={`relative flex size-12 items-center justify-center rounded-2xl border-2 bg-white transition-transform hover:-translate-y-0.5 ${active ? "border-outline shadow-[0_3px_0_0_var(--mkt-outline)]" : connected ? "border-line" : "border-dashed border-line"}`}
                        >
                            <Logo className={`size-6 ${active ? "" : "opacity-55"}`} style={{ color }} aria-hidden="true" />
                            <span className="sr-only">{networkName(id)}{connected ? "" : " (not connected)"}</span>
                            {active && (
                                <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-night bg-pop-mint text-night">
                                    <Check className="size-3 stroke-[3.5]" aria-hidden="true" />
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
            {missing.length > 0 && (
                <p className="mt-2.5 text-sm text-muted">
                    {missing.map(networkName).join(", ")} {missing.length > 1 ? "are" : "is"} not connected. You can save a draft, or{" "}
                    <Link to="/accounts" className="font-semibold text-accent underline underline-offset-2">connect first</Link>.
                </p>
            )}
        </div>
    );
}
