import { Fragment } from "react";
import { Link } from "react-router-dom";
import { FEATURES } from "../content/features";
import { featurePath } from "../content/navigation";
import type { FeatureSlug } from "../content/types";
import Icon from "../ui/Icon";
import Scene from "../ui/Scene";
import { Container } from "../ui/Section";
import { POP_BG } from "../ui/styles";

/** Shows where the current feature sits between an idea and a published post. */
export default function Workflow({ current }: { current: FeatureSlug }) {
    return (
        <section className="on-pop bg-night py-16 text-paper md:py-20">
            <Container>
                <h2 className="mb-10 text-center font-sans text-3xl font-semibold tracking-tight md:text-5xl">Where it fits</h2>
                <Scene className="mx-auto grid max-w-xs items-center justify-items-center gap-3 md:max-w-none md:grid-cols-[auto_1fr_auto_1fr_auto_1fr_auto]">
                    {FEATURES.map((feature, index) => {
                        const active = feature.slug === current;
                        return (
                            <Fragment key={feature.slug}>
                                {index > 0 && (
                                    <svg aria-hidden="true" viewBox="0 0 100 10" className="w-10 rotate-90 md:w-full md:rotate-0" fill="none">
                                        <path className="dash-flow" d="M4 5h92" stroke="#f6f3f8" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 11" />
                                    </svg>
                                )}
                                <Link to={featurePath(feature.slug)} aria-current={active ? "page" : undefined} className="rounded-3xl p-2 text-center font-sans text-xl font-semibold">
                                    <span className={`mx-auto mb-3 flex items-center justify-center rounded-full ${active ? `a-beat size-32 text-night ${POP_BG[feature.color]}` : "size-24 border-2 border-paper/40"}`}>
                                        <Icon name={feature.icon} className={active ? "size-14" : "size-9"} />
                                    </span>
                                    {feature.name}
                                </Link>
                            </Fragment>
                        );
                    })}
                </Scene>
            </Container>
        </section>
    );
}
