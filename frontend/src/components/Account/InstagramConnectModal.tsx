import { Check } from "lucide-react";
import { SiFacebook, SiInstagram } from "@icons-pack/react-simple-icons";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";

interface InstagramConnectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectOption: (loginMethod: "instagram_login" | "facebook_login") => void;
    isConnecting?: boolean;
}

const WAYS = [
    {
        id: "instagram_login" as const,
        icon: SiInstagram,
        title: "With Instagram",
        note: "Quickest. No Facebook Page needed.",
        can: ["Posts, reels, stories, carousels", "Results of your posts", "Tags and collaborators"],
        color: "bg-pop-pink",
    },
    {
        id: "facebook_login" as const,
        icon: SiFacebook,
        title: "With a Facebook Page",
        note: "For accounts that are linked to a Page.",
        can: ["Everything Instagram login can do", "Licensed music in reels", "Paid partnership labels"],
        color: "bg-pop-sky",
    },
];

export default function InstagramConnectModal({ isOpen, onClose, onSelectOption, isConnecting = false }: InstagramConnectModalProps) {
    if (!isOpen) return null;
    return (
        <Dialog title="Connect Instagram" width="max-w-2xl" onClose={() => !isConnecting && onClose()}>
            <div className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2">
                {WAYS.map(({ id, icon: Logo, title, note, can, color }, index) => (
                    <section key={id} className="flex flex-col overflow-hidden rounded-2xl border border-line">
                        <div className={`p-4 text-night ${color}`}>
                            <Logo className="size-7" aria-hidden="true" />
                            <h3 className="mt-3 font-sans text-xl font-semibold">{title}</h3>
                            <p className="text-[15px]">{note}</p>
                        </div>
                        <ul className="flex-1 space-y-2 p-4 text-[15px]">
                            {can.map((item) => <li key={item} className="flex gap-2"><Check className="mt-1 size-4 shrink-0" aria-hidden="true" />{item}</li>)}
                        </ul>
                        <div className="px-4 pb-4"><Button variant={index === 0 ? "primary" : "outline"} className="w-full" disabled={isConnecting} onClick={() => onSelectOption(id)}>Continue</Button></div>
                    </section>
                ))}
            </div>
        </Dialog>
    );
}
