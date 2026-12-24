const COLUMNS = [
    { title: "Backlog", cards: [{ text: "Studio tour video", tag: "bg-pop-pink" }, { text: "Ask: favourite print?", tag: "bg-pop-sky" }] },
    { title: "In Progress", cards: [{ text: "Five-minute poster", tag: "bg-pop-violet" }] },
    { title: "Ready to Post", cards: [{ text: "New blend on Friday", tag: "bg-pop-mint" }, { text: "Launch day thank you", tag: "bg-pop-coral" }] },
];

export default function IdeasBoard() {
    return (
        <div className="grid w-full grid-cols-3 gap-2 sm:gap-3">
            {COLUMNS.map((column) => (
                <div key={column.title} className="rounded-2xl bg-white/55 p-2 sm:p-3">
                    <p className="mb-2 text-xs font-semibold sm:text-sm">{column.title}</p>
                    <div className="grid gap-2">
                        {column.cards.map((card, index) => (
                            <div key={card.text} className={`rounded-xl bg-white p-2.5 text-xs font-medium sm:p-3 sm:text-sm ${column.title === "In Progress" && index === 0 ? "-rotate-3 shadow-lg shadow-night/20" : ""}`}>
                                <span className={`mb-2 block h-2 w-8 rounded-full ${card.tag}`} />
                                {card.text}
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
