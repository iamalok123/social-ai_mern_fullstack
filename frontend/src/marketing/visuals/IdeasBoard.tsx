import type { CSSProperties } from "react";

const COLUMNS = [
    { title: "Backlog", art: ["/sample-poster.svg", "/sample-video.svg"] },
    { title: "In Progress", art: ["/sample-video.svg"] },
    { title: "Ready to Post", art: ["/sample-plant.svg"] },
];

function Card({ art, className = "" }: { art: string; className?: string }) {
    return (
        <div className={`rounded-xl border-2 border-night bg-white p-1.5 sm:p-2 ${className}`}>
            <img src={art} alt="" className="aspect-[8/5] w-full rounded-lg object-cover" />
            <span className="mt-2 block h-1.5 w-3/4 rounded-full bg-night/20" />
        </div>
    );
}

export default function IdeasBoard() {
    return (
        <div className="grid w-full grid-cols-3 gap-2 sm:gap-3" style={{ "--gap": "calc(0.75rem + 1rem)" } as CSSProperties}>
            {COLUMNS.map((column, index) => (
                <div key={column.title} className={`min-h-56 rounded-2xl bg-white/50 p-2 ${index === 2 ? "z-10" : ""}`}>
                    <p className="mb-2 whitespace-nowrap text-xs font-semibold sm:text-sm">{column.title}</p>
                    <div className="grid gap-2">
                        {index === 2 && <Card art="/sample-post.svg" className="idea-move" />}
                        {column.art.map((art) => <Card key={art} art={art} className={index === 1 ? "mt-[calc(62%+1.6rem)]" : ""} />)}
                    </div>
                </div>
            ))}
        </div>
    );
}
