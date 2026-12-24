import { STEPS } from "../content/home";
import { Section } from "../ui/Section";

const COLORS = ["bg-pop-pink", "bg-pop-sky", "bg-pop-mint"];

export default function Steps() {
    return (
        <Section title="Up and running in three steps">
            <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
                {STEPS.map((step, index) => (
                    <li key={step.title} className="flex gap-5 md:block">
                        <span className={`flex size-14 shrink-0 items-center justify-center rounded-full font-sans text-2xl font-semibold text-night ${COLORS[index]}`} aria-hidden="true">
                            {index + 1}
                        </span>
                        <div className="md:mt-6">
                            <h3 className="font-sans text-xl font-semibold md:text-2xl">{step.title}</h3>
                            <p className="mt-2 text-lg text-muted text-pretty">{step.text}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </Section>
    );
}
