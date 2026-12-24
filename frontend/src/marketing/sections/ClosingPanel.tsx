import { useAuth } from "../../context/AuthContext";
import { SIGNUP_PATH } from "../content/navigation";
import { ButtonLink } from "../ui/Button";
import Scene from "../ui/Scene";
import { Container } from "../ui/Section";

export default function ClosingPanel({ title = "Your next post is one sentence away." }: { title?: string }) {
    const { user } = useAuth();
    return (
        <section className="pb-14 md:pb-20">
            <Container>
                <Scene className="on-pop halftone relative overflow-hidden rounded-3xl bg-brand px-6 py-16 text-center text-night md:py-24">
                    <img src="/sample-post.svg" alt="" loading="lazy" className="a-wobble absolute -left-10 bottom-8 hidden h-44 w-60 rounded-2xl border-2 border-night object-cover lg:block" />
                    <img src="/sample-plant.svg" alt="" loading="lazy" className="a-bob absolute -right-8 top-8 hidden h-52 w-44 rounded-2xl border-2 border-night object-cover lg:block" />
                    <span aria-hidden="true" className="a-bob absolute -left-8 -top-8 size-28 rounded-full border-2 border-night bg-pop-sun" />
                    <span aria-hidden="true" className="a-beat absolute -bottom-8 -right-6 size-28 rounded-full border-2 border-night bg-pop-pink" />
                    <div className="relative">
                        <h2 className="mx-auto mb-8 max-w-2xl font-sans text-4xl font-semibold tracking-tight text-balance md:text-6xl md:leading-[1.05]">{title}</h2>
                        <ButtonLink to={user ? "/dashboard" : SIGNUP_PATH} variant="night" size="lg">{user ? "Open dashboard" : "Start free"}</ButtonLink>
                    </div>
                </Scene>
            </Container>
        </section>
    );
}
