import { Send } from "lucide-react";
import { STEPS } from "../content/home";
import Scene from "../ui/Scene";
import { Section } from "../ui/Section";
import StepArt from "../visuals/StepArt";

const COLORS = ["bg-pop-violet", "bg-pop-pink", "bg-pop-sky"];

export default function Steps() {
    return (
        <Section title="Three steps. That's it.">
            <Scene className="relative">
                <svg aria-hidden="true" viewBox="0 0 1200 60" className="absolute left-0 top-26 hidden w-full lg:block" fill="none">
                    <path className="dash-flow stroke-ink" d="M200 30C330-10 470 70 600 30S870-10 1000 30" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14" />
                </svg>
                <Send aria-hidden="true" className="plane absolute top-24 z-10 hidden size-12 rotate-12 fill-pop-sun text-night md:block md:max-lg:top-20 motion-reduce:!hidden" />
                <ol className="relative grid gap-10 md:grid-cols-3 md:gap-6 lg:gap-10">
                    {STEPS.map((step, index) => (
                        <li key={step.title} className="text-center">
                            <div aria-hidden="true" className={`halftone mx-auto aspect-square w-full max-w-64 overflow-hidden rounded-full border-2 border-outline text-night ${COLORS[index]}`}>
                                <StepArt step={index} />
                            </div>
                            <h3 className="mt-5 font-sans text-2xl font-semibold md:text-3xl"><span className="text-accent">{index + 1}.</span> {step.title}</h3>
                            <p className="mt-1 text-lg text-muted">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </Scene>
        </Section>
    );
}
