import LiveComposer from "../composer/LiveComposer";
import { HERO } from "../content/home";
import { Container } from "../ui/Section";
import Stickers from "../visuals/Stickers";
import SignupForm from "./SignupForm";

export default function Hero() {
    const [first, second, last] = HERO.title;
    return (
        <section className="relative pb-14 pt-12 md:pb-20 md:pt-16">
            <Stickers />
            <Container className="relative text-center">
                <h1 className="mx-auto max-w-4xl font-sans text-[2.6rem] font-semibold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">
                    {first} <br />{second} <span className="marker whitespace-nowrap px-1">{last}</span>
                </h1>
                <p className="mx-auto mb-8 mt-6 max-w-xl text-lg text-muted text-pretty md:text-xl">{HERO.text}</p>
                <SignupForm />
                <p className="mt-4 text-sm text-muted">Free to use. No card needed.</p>
                <div className="mx-auto mt-12 max-w-6xl"><LiveComposer /></div>
            </Container>
        </section>
    );
}
