import {
    CalendarDays, Check, Clock, Download, Eye, Hash, Image, Kanban, Link2,
    Lock, MessageCircle, Move, Shuffle, Sparkles, Users, Video, type LucideIcon,
} from "lucide-react";
import type { IconName } from "../content/types";

const ICONS: Record<IconName, LucideIcon> = {
    board: Kanban, sparkles: Sparkles, eye: Eye, calendar: CalendarDays, hash: Hash, shuffle: Shuffle,
    message: MessageCircle, clock: Clock, move: Move, download: Download, link: Link2, image: Image,
    video: Video, check: Check, users: Users, lock: Lock,
};

export default function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
    const Component = ICONS[name];
    return <Component className={className} aria-hidden="true" />;
}
