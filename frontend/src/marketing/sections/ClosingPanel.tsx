import { useAuth } from "../../context/AuthContext";
import { SIGNUP_PATH } from "../content/navigation";
import { ButtonLink } from "../ui/Button";
import { Container } from "../ui/Section";

export default function ClosingPanel({ title = "Your next post is one sentence away." }: { title?: string }) {
    const { user } = useAuth();
    return (
        <section className="pb-14 md:pb-20">
            <Container>
                <div className="on-pop relative overflow-hidden rounded-3xl bg-brand px-6 py-16 text-center text-night md:py-24">
                    <span aria-hidden="true" className="absolute -left-14 -top-14 size-44 rounded-full bg-pop-sun" />
                    <span aria-hidden="true" className="absolute -bottom-16 -right-10 size-48 rounded-full bg-pop-pink" />
                    <div className="relative">
                        <h2 className="mx-auto mb-8 max-w-2xl font-sans text-4xl font-semibold tracking-tight text-balance md:text-6xl md:leading-[1.05]">{title}</h2>
                        <ButtonLink to={user ? "/dashboard" : SIGNUP_PATH} variant="night" size="lg">{user ? "Open dashboard" : "Start free"}</ButtonLink>
                    </div>
                </div>
            </Container>
        </section>
    );
}
