import { order } from "../ui/order";

const HEART = "M0 6C-9 0-12-4-12-8c0-7 9-8 12-2 3-6 12-5 12 2 0 4-3 8-12 14z";

function Creators() {
    return (
        <>
            <path d="M160 178l-34 86M160 178l34 86M160 178v86" strokeWidth="7" />
            <circle cx="160" cy="116" r="78" stroke="#1f1a24" strokeWidth="26" />
            <circle cx="160" cy="116" r="78" stroke="#fff" strokeWidth="18" />
            <rect x="126" y="54" width="68" height="124" rx="12" fill="#1f1a24" />
            <rect x="133" y="63" width="54" height="106" rx="6" fill="#ffd24d" stroke="none" />
            <circle cx="160" cy="106" r="17" fill="#f15757" />
            <path d="M136 166c2-26 46-26 48 0z" fill="#8ccbff" />
            {[0, 1, 2].map((index) => (
                <g key={index} transform={`translate(${252 + index * 16} ${130 - index * 26})`}>
                    <path className="a-float fill-box" style={order(index)} d={HEART} fill="#f15757" strokeWidth="3" />
                </g>
            ))}
            <g className="a-wobble fill-box"><path d="M42 74h42q8 0 8 8v22q0 8-8 8H66l-12 12v-12H42q-8 0-8-8V82q0-8 8-8z" fill="#fff" /><path d="M48 93h30" strokeWidth="5" /></g>
        </>
    );
}

function Shops() {
    return (
        <>
            <path d="M66 126h188v138H66z" fill="#fff" />
            <path d="M52 72h216l16 48H36z" fill="#f15757" />
            <path d="M95 72l-12 48h48l5-48zM184 72l5 48h48l-12-48z" fill="#fff" />
            <path d="M36 120q0 18 24 18t23-18q0 18 24 18t24-18q0 18 29 18t29-18q0 18 24 18t24-18q0 18 24 18t23-18z" fill="#ffd24d" />
            <path d="M184 164h50v100h-50z" fill="#b9a8ff" /><circle cx="194" cy="216" r="3" fill="#1f1a24" />
            <path d="M84 164h82v64H84z" fill="#7fe3b5" />
            <path d="M104 228v-24h34v24M138 210q14 0 0 12" fill="#ff9d92" />
            {[0, 1].map((index) => <path key={index} className="a-steam" style={order(index)} d={`M${114 + index * 14} 196q-6-7 0-13`} strokeWidth="3" />)}
            <g className="a-wobble" style={{ transformOrigin: "209px 164px" }}>
                <path d="M209 164l-15 16M209 164l15 16" strokeWidth="3" /><rect x="188" y="179" width="42" height="20" rx="5" fill="#fff" />
                <text x="209" y="194" textAnchor="middle" fill="#1f1a24" stroke="none" fontSize="13" fontWeight="700">OPEN</text>
            </g>
            <path d="M24 264h272" strokeWidth="6" />
        </>
    );
}

function Freelancers() {
    return (
        <>
            <path d="M24 222h272M54 222v42M266 222v42" strokeWidth="7" />
            <path d="M104 110h122q8 0 8 8v82H96v-82q0-8 8-8z" fill="#1f1a24" />
            <path d="M106 120h118v72H106z" fill="#fff" stroke="none" />
            <path d="M80 200h170l12 20H68z" fill="#ff9d92" />
            <path className="write-line fill-box" d="M118 138h56" strokeWidth="6" stroke="#f15757" />
            <path className="write-line fill-box" style={order(1)} d="M118 156h88" strokeWidth="6" />
            <path className="write-line fill-box" style={order(2)} d="M118 174h68" strokeWidth="6" />
            <g className="a-wobble" style={{ transformOrigin: "52px 196px" }}><path d="M52 196c-26-18-26-46-14-62 14 14 20 36 14 62zM52 196c0-28 12-46 28-52 4 22-8 42-28 52z" fill="#2fae7b" /></g>
            <path d="M36 192h32l-5 30H41z" fill="#ffd24d" />
            <path d="M270 192h24v30h-24z" fill="#f15757" />
            {[0, 1].map((index) => <path key={index} className="a-steam" style={order(index)} d={`M${277 + index * 11} 184q-6-7 0-13`} strokeWidth="3" />)}
            <circle cx="236" cy="62" r="27" fill="#fff" />
            <path className="a-minute" style={{ transformOrigin: "236px 62px" }} d="M236 62V44" /><path className="a-hour" style={{ transformOrigin: "236px 62px" }} d="M236 62h11" />
        </>
    );
}

const ART = { creators: Creators, shops: Shops, freelancers: Freelancers };

export default function AudienceArt({ id }: { id: keyof typeof ART }) {
    const Art = ART[id];
    return (
        <svg aria-hidden="true" viewBox="0 0 320 284" className="w-full" fill="none" stroke="#1f1a24" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <Art />
        </svg>
    );
}
