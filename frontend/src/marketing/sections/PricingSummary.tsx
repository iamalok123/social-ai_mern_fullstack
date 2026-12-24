import { PRICING_PATH } from "../content/navigation";
import { ButtonLink } from "../ui/Button";
import { Container } from "../ui/Section";
import PricingPanel from "./PricingPanel";

export default function PricingSummary() {
    return (
        <section>
            <Container>
                <PricingPanel>
                    <h2 className="mb-5 font-sans text-4xl font-semibold tracking-tight md:text-5xl">Free to use today</h2>
                    <ButtonLink to={PRICING_PATH} variant="night">See pricing</ButtonLink>
                </PricingPanel>
            </Container>
        </section>
    );
}
