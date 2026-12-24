import Scene from "../ui/Scene";

/** Pop shapes behind the hero. Hidden on small screens, where they would crowd the text. */
export default function Stickers() {
    return (
        <Scene decorative className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
            <svg className="absolute a-wobble left-[5%] top-20 size-32" viewBox="0 0 100 100">
                <path fill="#ffd24d" d="M50 2l11 16 18-8 2 20 19 6-11 16 11 16-19 6-2 20-18-8-11 16-11-16-18 8-2-20-19-6 11-16L0 36l19-6 2-20 18 8z" transform="translate(5 5) scale(.9)" />
                <path fill="none" stroke="#1f1a24" strokeWidth="5" strokeLinecap="round" d="M37 44v5M63 44v5M36 60c7 11 21 11 28 0" />
            </svg>
            <svg className="absolute a-bob right-[5%] top-20 h-28 w-36" viewBox="0 0 140 110">
                <path fill="#b9a8ff" d="M20 6h100q14 0 14 14v48q0 14-14 14H62L36 106V82H20Q6 82 6 68V20Q6 6 20 6z" />
                <path className="a-beat fill-box" fill="#f15757" d="M70 66C48 53 42 46 42 37c0-14 20-16 28-4 8-12 28-10 28 4 0 9-6 16-28 29z" />
            </svg>
        </Scene>
    );
}
