import { useNavigate } from "react-router-dom";
import { Lightbulb, Plus, Share2, SquarePen } from "lucide-react";
import { useComposer } from "../../context/ComposerContext";
import Menu from "../ui/Menu";
import { MENU_ITEM } from "../ui/styles";

interface NewMenuProps {
    compact?: boolean;
    onPick?: () => void;
}

export default function NewMenu({ compact = false, onPick }: NewMenuProps) {
    const openComposer = useComposer();
    const navigate = useNavigate();
    const items = [
        { label: "Post", icon: SquarePen, run: () => openComposer() },
        { label: "Idea", icon: Lightbulb, run: () => navigate("/ideas", { state: { newIdea: true } }) },
        { label: "Channel", icon: Share2, run: () => navigate("/accounts") },
    ];
    return (
        <Menu
            label="New"
            position={compact ? "bottom-full left-1/2 mb-3 -translate-x-1/2" : "left-0 top-full mt-2.5 w-full"}
            buttonClass={`pop-edge pop-press flex items-center justify-center gap-2 rounded-full bg-brand font-semibold text-night ${compact ? "size-12" : "h-11 w-full text-base"}`}
            button={<><Plus className="size-5 stroke-[2.75]" aria-hidden="true" />{!compact && "New"}</>}
        >
            {(close) => items.map(({ label, icon: Icon, run }) => (
                <button key={label} type="button" className={MENU_ITEM} onClick={() => { close(); onPick?.(); run(); }}>
                    <Icon className="size-4.5 text-accent" aria-hidden="true" />{label}
                </button>
            ))}
        </Menu>
    );
}
