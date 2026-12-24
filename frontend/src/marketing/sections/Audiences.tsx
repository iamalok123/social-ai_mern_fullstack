import { AUDIENCES } from "../content/home";
import Scene from "../ui/Scene";
import { Section } from "../ui/Section";
import { POP_BG } from "../ui/styles";
import AudienceArt from "../visuals/AudienceArt";

export default function Audiences() {
    return (
        <Section title="Who's it for?" className="pt-0 md:pt-0">
            <Scene>
                <ul className="grid gap-5 md:grid-cols-3">
                    {AUDIENCES.map((audience) => (
                        <li key={audience.id} className={`halftone rounded-3xl p-6 text-center text-night ${POP_BG[audience.color]}`}>
                            <div className="mx-auto max-w-xs"><AudienceArt id={audience.id} /></div>
                            <h3 className="mt-4 font-sans text-2xl font-semibold">{audience.label}</h3>
                            <p className="mt-1 text-pretty">{audience.text}</p>
                        </li>
                    ))}
                </ul>
            </Scene>
        </Section>
    );
}
