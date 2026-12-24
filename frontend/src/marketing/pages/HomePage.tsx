import { HOME_FAQS, SMALL_TOOLS } from "../content/home";
import { usePageMeta } from "../hooks/usePageMeta";
import Audiences from "../sections/Audiences";
import ChannelStrip from "../sections/ChannelStrip";
import ClosingPanel from "../sections/ClosingPanel";
import FeaturePanels from "../sections/FeaturePanels";
import Hero from "../sections/Hero";
import PricingSummary from "../sections/PricingSummary";
import Questions from "../sections/Questions";
import RulesTable from "../sections/RulesTable";
import Steps from "../sections/Steps";
import ToolGrid from "../sections/ToolGrid";
import { Section } from "../ui/Section";

export default function HomePage() {
    usePageMeta(
        "Social AI: draft, preview and schedule social posts",
        "Write a post once, preview it on X, LinkedIn, Instagram, Facebook and YouTube, and schedule it. Free to use.",
    );
    return (
        <>
            <Hero />
            <ChannelStrip />
            <FeaturePanels />
            <RulesTable />
            <Steps />
            <Audiences />
            <Section title="Small tools that save the day" className="pt-0 md:pt-0"><ToolGrid items={SMALL_TOOLS} /></Section>
            <PricingSummary />
            <Questions items={HOME_FAQS} />
            <ClosingPanel />
        </>
    );
}
