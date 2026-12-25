interface GoalRingProps {
    done: number;
    planned: number;
    goal: number | null;
}

const RADIUS = 26;
const LENGTH = 2 * Math.PI * RADIUS;

/** Full colour for posts that are out, light for posts that are planned */
export default function GoalRing({ done, planned, goal }: GoalRingProps) {
    const target = goal ?? Math.max(1, done + planned);
    const share = (value: number) => Math.min(1, value / target) * LENGTH;
    return (
        <svg viewBox="0 0 64 64" className="size-16 shrink-0" aria-hidden="true">
            <g fill="none" strokeWidth="9" transform="rotate(-90 32 32)">
                <circle cx="32" cy="32" r={RADIUS} stroke="#fff" />
                {done + planned > 0 && <circle cx="32" cy="32" r={RADIUS} stroke="#1f1a24" strokeOpacity="0.3" strokeDasharray={`${share(done + planned)} ${LENGTH}`} />}
                {done > 0 && <circle cx="32" cy="32" r={RADIUS} stroke="#1f1a24" strokeDasharray={`${share(done)} ${LENGTH}`} />}
            </g>
            <text x="32" y="38" textAnchor="middle" fontSize="17" fontWeight="700" fill="#1f1a24">{done}</text>
        </svg>
    );
}
