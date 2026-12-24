import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { FEATURES } from "../content/features";
import { featurePath } from "../content/navigation";
import { Section } from "../ui/Section";
import { POP_BG } from "../ui/styles";
import FeatureVisual from "../visuals/FeatureVisual";

export default function FeaturePanels() {
    return (
        <Section title="From first thought to published post" text="Four parts that work together, so you're not copying text between tabs.">
            <div className="grid gap-5 lg:grid-cols-2">
                {FEATURES.map((feature) => (
                    <article key={feature.slug} className={`on-pop group relative flex flex-col rounded-3xl p-5 text-night sm:p-8 ${POP_BG[feature.color]}`}>
                        <FeatureVisual slug={feature.slug} />
                        <h3 className="mt-6 font-sans text-2xl font-semibold tracking-tight md:text-3xl">{feature.cardTitle}</h3>
                        <p className="mt-2 max-w-md text-lg text-pretty">{feature.cardText}</p>
                        <Link to={featurePath(feature.slug)} className="mt-5 inline-flex w-fit items-center gap-2 font-semibold after:absolute after:inset-0 after:rounded-3xl">
                            Explore {feature.name}
                            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </Link>
                    </article>
                ))}
            </div>
        </Section>
    );
}
