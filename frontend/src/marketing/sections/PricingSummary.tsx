import { Check } from "lucide-react";
import { PRICING } from "../content/pricing";
import { PRICING_PATH } from "../content/navigation";
import { ButtonLink } from "../ui/Button";
import { Container } from "../ui/Section";

export default function PricingSummary() {
    return (
        <section>
            <Container>
                <div className="on-pop grid gap-8 rounded-3xl bg-pop-violet p-7 text-night md:grid-cols-2 md:items-center md:p-12">
                    <div>
                        <h2 className="font-sans text-4xl font-semibold tracking-tight md:text-5xl">Free to use today</h2>
                        <p className="mt-3 mb-6 max-w-md text-lg">No trial clock, no card, no locked buttons.</p>
                        <ButtonLink to={PRICING_PATH} variant="night">See what's included</ButtonLink>
                    </div>
                    <ul className="grid gap-x-6 gap-y-3 text-lg font-medium sm:grid-cols-2">
                        {PRICING.included.slice(0, 6).map((item) => (
                            <li key={item} className="flex items-center gap-3"><Check className="size-5 shrink-0" strokeWidth={3} aria-hidden="true" />{item}</li>
                        ))}
                    </ul>
                </div>
            </Container>
        </section>
    );
}
