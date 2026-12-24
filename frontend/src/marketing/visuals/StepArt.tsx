import { CHANNELS } from "../content/channels";
import ChannelIcon from "../ui/ChannelIcon";
import { order } from "../ui/order";

function Connect() {
    return (
        <div className="relative size-full">
            <div className="a-spin absolute inset-0">
                {CHANNELS.map((channel, index) => {
                    const angle = (index / CHANNELS.length) * 2 * Math.PI;
                    return (
                        <span key={channel.slug} className="absolute -ml-6 -mt-6" style={{ left: `${50 + 36 * Math.sin(angle)}%`, top: `${50 - 36 * Math.cos(angle)}%` }}>
                            <span className="a-spin-back block"><ChannelIcon slug={channel.slug} className="size-12 border-2 border-night" /></span>
                        </span>
                    );
                })}
            </div>
            <img src="/logo.svg" alt="" className="a-beat absolute inset-0 m-auto size-16" />
        </div>
    );
}

function Create() {
    return (
        <svg viewBox="0 0 200 200" className="size-full" fill="none" stroke="#1f1a24" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <rect x="48" y="42" width="104" height="122" rx="12" fill="#fff" />
            {[74, 100, 126].map((y, index) => (
                <path key={y} className="write-line fill-box" style={order(index)} d={`M66 ${y}h${index === 2 ? 44 : 68}`} strokeWidth="8" stroke={index === 2 ? "#f15757" : "#1f1a24"} />
            ))}
            <g className="pencil">
                <path fill="#ffd24d" d="M104 96l40-52 18 14-40 52z" />
                <path fill="#ff9d92" d="M144 44l8-10q4-4 9 0l8 6q4 4 1 9l-8 9z" />
                <path fill="#fff" d="M104 96l-5 23 23-9z" />
            </g>
        </svg>
    );
}

function Schedule() {
    return (
        <svg viewBox="0 0 200 200" className="size-full" fill="none" stroke="#1f1a24" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M58 52L40 36M142 52l18-16" strokeWidth="12" />
            <circle cx="100" cy="104" r="62" fill="#fff" />
            <path d="M100 52v7M100 149v7M48 104h7M145 104h7" strokeWidth="5" />
            <path className="a-hour" style={{ transformOrigin: "100px 104px" }} d="M100 104V76" strokeWidth="8" />
            <path className="a-minute" style={{ transformOrigin: "100px 104px" }} d="M100 104V64" strokeWidth="5" stroke="#f15757" />
            <circle cx="100" cy="104" r="5" fill="#1f1a24" />
            <g className="a-beat fill-box"><circle cx="150" cy="150" r="22" fill="#7fe3b5" /><path d="M140 151l7 7 13-15" strokeWidth="6" /></g>
        </svg>
    );
}

export default function StepArt({ step }: { step: number }) {
    return step === 0 ? <Connect /> : step === 1 ? <Create /> : <Schedule />;
}
