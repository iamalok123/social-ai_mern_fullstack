import { Check } from "lucide-react";
import { SIGNUP_PATH } from "../content/navigation";
import { PRICING, PRICING_FAQS } from "../content/pricing";
import { usePageMeta } from "../hooks/usePageMeta";
import ClosingPanel from "../sections/ClosingPanel";
import Questions from "../sections/Questions";
import RulesTable from "../sections/RulesTable";
import { ButtonLink } from "../ui/Button";
import { Container } from "../ui/Section";

export default function PricingPage() {
    usePageMeta("Pricing: free to use | Social AI", "Social AI is free to use today, with all five networks, scheduling, previews and AI drafts included.");
    return (
        <>
            <Container className="py-14 md:py-20">
                <h1 className="max-w-3xl font-sans text-4xl font-semibold leading-[1.06] tracking-tight text-balance md:text-7xl">{PRICING.title}</h1>
                <p className="mt-5 max-w-xl text-lg text-muted text-pretty md:text-xl">{PRICING.text}</p>
                <div className="on-pop mt-10 grid gap-10 rounded-3xl bg-pop-sun p-7 text-night md:mt-14 md:grid-cols-[1fr_1.4fr] md:p-12">
                    <div>
                        <p className="font-sans text-7xl font-semibold tracking-tight md:text-8xl">$0</p>
                        <p className="mb-8 mt-2 text-lg">Everything included. No card needed.</p>
                        <ButtonLink to={SIGNUP_PATH} variant="night" size="lg">Start free</ButtonLink>
                    </div>
                    <ul className="grid content-center gap-x-8 gap-y-4 text-lg font-medium sm:grid-cols-2">
                        {PRICING.included.map((item) => (
                            <li key={item} className="flex gap-3"><Check className="mt-1 size-5 shrink-0" strokeWidth={3} aria-hidden="true" />{item}</li>
                        ))}
                    </ul>
                </div>
            </Container>
            <RulesTable />
            <Questions items={PRICING_FAQS} />
            <ClosingPanel />
        </>
    );
}
