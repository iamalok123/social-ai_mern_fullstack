import { useState } from "react";
import { Check } from "lucide-react";
import { AUDIENCES } from "../content/home";
import { Section } from "../ui/Section";
import { POP_BG } from "../ui/styles";
import Tabs from "../ui/Tabs";

export default function Audiences() {
    const [active, setActive] = useState(AUDIENCES[0].id);
    const audience = AUDIENCES.find((item) => item.id === active) ?? AUDIENCES[0];

    return (
        <Section title="Made for people with other things to do" className="pt-0 md:pt-0">
            <Tabs
                id="audience"
                label="Who it's for"
                value={active}
                onChange={setActive}
                items={AUDIENCES.map((item) => ({ value: item.id, content: item.label }))}
                className="mb-5 flex flex-wrap gap-2"
                tabClass={(selected) =>
                    `h-11 rounded-full px-5 font-semibold transition-colors ${selected ? "bg-ink text-canvas" : "border border-line hover:border-ink"}`
                }
            />
            <div
                id="audience-panel"
                role="tabpanel"
                aria-labelledby={`audience-tab-${audience.id}`}
                className={`grid gap-8 rounded-3xl p-7 text-night transition-colors md:grid-cols-2 md:items-center md:p-12 ${POP_BG[audience.color]}`}
            >
                <div>
                    <h3 className="font-sans text-3xl font-semibold tracking-tight text-balance md:text-4xl">{audience.title}</h3>
                    <p className="mt-4 max-w-md text-lg text-pretty">{audience.text}</p>
                </div>
                <ul className="grid gap-3">
                    {audience.points.map((point) => (
                        <li key={point} className="flex items-center gap-4 rounded-2xl bg-white p-4 text-lg font-medium">
                            <Check className="size-5 shrink-0" strokeWidth={3} aria-hidden="true" />{point}
                        </li>
                    ))}
                </ul>
            </div>
        </Section>
    );
}
