import { usePageMeta } from "../hooks/usePageMeta";
import { ButtonLink } from "../ui/Button";
import { Container } from "../ui/Section";

export default function NotFoundPage() {
    usePageMeta("Page not found | Social AI", "This page doesn't exist.");
    return (
        <Container className="flex min-h-[60vh] flex-col items-start justify-center py-20">
            <h1 className="font-sans text-5xl font-semibold tracking-tight md:text-7xl">This page <span className="marker px-1">wandered off.</span></h1>
            <p className="mb-8 mt-5 text-lg text-muted">Check the address, or start again from the home page.</p>
            <ButtonLink to="/" size="lg">Go to the home page</ButtonLink>
        </Container>
    );
}
