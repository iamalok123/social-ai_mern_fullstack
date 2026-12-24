import { useAuth } from "../../context/AuthContext";
import { HERO } from "../content/home";
import AccountButton from "../layout/AccountButton";
import { Container } from "../ui/Section";
import PostFlow from "../visuals/PostFlow";
import Stickers from "../visuals/Stickers";

export default function Hero() {
    const [first, second, last] = HERO.title;
    return (
        <section className="relative pt-10 md:pt-14">
            <Stickers />
            <Container className="relative text-center">
                <h1 className="mx-auto max-w-4xl font-sans text-[2.6rem] font-semibold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">
                    {first} <br />{second} <span className="marker whitespace-nowrap px-1">{last}</span>
                </h1>
                <p className="mx-auto mb-7 mt-5 max-w-xl text-lg text-muted md:text-xl">{HERO.text}</p>
                <AccountButton signedIn={Boolean(useAuth().user)} size="lg" />
                <div className="mt-10 md:mt-12"><PostFlow /></div>
            </Container>
        </section>
    );
}
