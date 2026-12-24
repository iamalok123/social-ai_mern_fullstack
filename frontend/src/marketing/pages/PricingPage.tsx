import { SIGNUP_PATH } from "../content/navigation";
import { PRICING, PRICING_FAQS } from "../content/pricing";
import { usePageMeta } from "../hooks/usePageMeta";
import ClosingPanel from "../sections/ClosingPanel";
import LimitsChart from "../sections/LimitsChart";
import PricingPanel from "../sections/PricingPanel";
import Questions from "../sections/Questions";
import { ButtonLink } from "../ui/Button";
import { Container } from "../ui/Section";

export default function PricingPage() {
    usePageMeta("Pricing: free to use | Social AI", "Social AI is free to use today, with all five networks, scheduling, previews and AI drafts included.");
    return (
        <>
            <Container className="py-10 md:py-14">
                <PricingPanel>
                    <h1 className="font-sans text-4xl font-semibold leading-[1.06] tracking-tight text-balance md:text-5xl">{PRICING.title}</h1>
                    <p className="mb-6 mt-3 text-lg text-pretty">{PRICING.text}</p>
                    <ButtonLink to={SIGNUP_PATH} variant="night" size="lg">Start free</ButtonLink>
                </PricingPanel>
            </Container>
            <LimitsChart />
            <Questions items={PRICING_FAQS} />
            <ClosingPanel />
        </>
    );
}
