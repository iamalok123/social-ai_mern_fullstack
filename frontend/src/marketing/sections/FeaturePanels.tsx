import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { FEATURES } from "../content/features";
import { featurePath } from "../content/navigation";
import { Section } from "../ui/Section";
import { POP_BG } from "../ui/styles";
import FeatureVisual from "../visuals/FeatureVisual";

export default function FeaturePanels() {
    return (
        <Section title="Idea to published">
            <div className="grid gap-5 lg:grid-cols-2">
                {FEATURES.map((feature) => (
                    <article key={feature.slug} className={`on-pop halftone group relative flex flex-col overflow-hidden rounded-3xl p-5 text-night sm:p-8 ${POP_BG[feature.color]}`}>
                        <FeatureVisual slug={feature.slug} />
                        <h3 className="mt-6 font-sans text-2xl font-semibold tracking-tight md:text-4xl">
                            <Link to={featurePath(feature.slug)} className="flex items-center justify-between gap-4 after:absolute after:inset-0 after:rounded-3xl">
                                {feature.cardTitle}
                                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-night text-paper transition-transform group-hover:translate-x-1">
                                    <ArrowRight className="size-6" aria-hidden="true" />
                                </span>
                            </Link>
                        </h3>
                    </article>
                ))}
            </div>
        </Section>
    );
}
