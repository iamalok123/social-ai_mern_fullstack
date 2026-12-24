import type { Faq } from "../content/types";
import FaqList from "../ui/FaqList";
import { Container } from "../ui/Section";

export default function Questions({ items }: { items: Faq[] }) {
    return (
        <section id="questions" className="scroll-mt-16 py-14 md:py-20">
            <Container className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
                <h2 className="font-sans text-3xl font-semibold tracking-tight md:text-5xl">Good questions</h2>
                <FaqList items={items} />
            </Container>
        </section>
    );
}
