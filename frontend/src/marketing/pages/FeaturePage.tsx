import { NavLink, useParams } from "react-router-dom";
import { FEATURES, getFeature } from "../content/features";
import { featurePath, SIGNUP_PATH } from "../content/navigation";
import type { Feature } from "../content/types";
import { usePageMeta } from "../hooks/usePageMeta";
import ClosingPanel from "../sections/ClosingPanel";
import Questions from "../sections/Questions";
import ToolGrid from "../sections/ToolGrid";
import Workflow from "../sections/Workflow";
import { ButtonLink } from "../ui/Button";
import Icon from "../ui/Icon";
import { Container, Section } from "../ui/Section";
import { POP_BG } from "../ui/styles";
import FeatureVisual from "../visuals/FeatureVisual";
import NotFoundPage from "./NotFoundPage";

function FeatureContent({ feature }: { feature: Feature }) {
    usePageMeta(`${feature.name}: ${feature.menuText} | Social AI`, feature.intro);
    return (
        <>
            <Container className="pt-5">
                <nav aria-label="Features" className="-mx-1 flex gap-1 overflow-x-auto p-1">
                    {FEATURES.map((item) => (
                        <NavLink key={item.slug} to={featurePath(item.slug)} className="flex h-11 shrink-0 items-center gap-2 rounded-full px-4 font-medium text-muted hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-canvas transition-colors">
                            <Icon name={item.icon} className="size-4" />{item.name}
                        </NavLink>
                    ))}
                </nav>
                <div className={`on-pop halftone mt-4 overflow-hidden grid items-center gap-8 rounded-3xl p-6 text-night sm:p-10 lg:grid-cols-2 lg:gap-12 lg:p-14 ${POP_BG[feature.color]}`}>
                    <div>
                        <h1 className="font-sans text-4xl font-semibold leading-[1.06] tracking-tight text-balance md:text-6xl">{feature.headline}</h1>
                        <p className="mb-8 mt-5 max-w-lg text-lg text-pretty md:text-xl">{feature.intro}</p>
                        <ButtonLink to={SIGNUP_PATH} variant="night" size="lg">Start free</ButtonLink>
                    </div>
                    <FeatureVisual slug={feature.slug} />
                </div>
            </Container>
            <Section title="What you can do"><ToolGrid items={feature.benefits} color={feature.color} /></Section>
            <Workflow current={feature.slug} />
            <Questions items={feature.faqs} />
            <ClosingPanel />
        </>
    );
}

export default function FeaturePage() {
    const feature = getFeature(useParams().slug);
    return feature ? <FeatureContent feature={feature} /> : <NotFoundPage />;
}
