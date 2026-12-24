const POINTS = Array.from({ length: 40 }, (_, index) => {
    const angle = (index / 40) * 2 * Math.PI;
    const radius = index % 2 ? 84 : 97;
    return `${(100 + radius * Math.sin(angle)).toFixed(1)},${(100 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(" ");

export default function PriceSticker({ className = "" }: { className?: string }) {
    return (
        <div className={`relative flex aspect-square items-center justify-center text-night ${className}`}>
            <svg viewBox="0 0 200 200" className="a-spin absolute inset-0" aria-hidden="true">
                <polygon points={POINTS} fill="#f15757" stroke="#1f1a24" strokeWidth="3" strokeLinejoin="round" />
            </svg>
            <span className="a-wobble relative font-sans text-7xl font-semibold tracking-tight md:text-8xl">$0</span>
        </div>
    );
}
