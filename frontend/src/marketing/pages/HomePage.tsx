import LiveComposer from "../composer/LiveComposer";
import { HOME_FAQS } from "../content/home";
import { usePageMeta } from "../hooks/usePageMeta";
import Audiences from "../sections/Audiences";
import ClosingPanel from "../sections/ClosingPanel";
import FeaturePanels from "../sections/FeaturePanels";
import Hero from "../sections/Hero";
import LimitsChart from "../sections/LimitsChart";
import PricingSummary from "../sections/PricingSummary";
import Questions from "../sections/Questions";
import SmallTools from "../sections/SmallTools";
import Steps from "../sections/Steps";
import { Section } from "../ui/Section";

export default function HomePage() {
    usePageMeta(
        "Social AI: draft, preview and schedule social posts",
        "Write a post once, preview it on X, LinkedIn, Instagram, Facebook and YouTube, and schedule it. Free to use.",
    );
    return (
        <>
            <Hero />
            <Steps />
            <FeaturePanels />
            <LimitsChart />
            <Section title="Go on, try it"><LiveComposer /></Section>
            <Audiences />
            <SmallTools />
            <PricingSummary />
            <Questions items={HOME_FAQS} />
            <ClosingPanel />
        </>
    );
}
