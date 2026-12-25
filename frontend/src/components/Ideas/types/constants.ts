import { LayersIcon, ClockIcon, CheckCircle2Icon } from "lucide-react";
import type { Column, ColumnMeta } from "./idea";

export const COLUMN_CONFIG: Record<string, ColumnMeta> = {
    backlog: { color: "bg-pop-violet", icon: LayersIcon },
    in_progress: { color: "bg-pop-sun", icon: ClockIcon },
    ready: { color: "bg-pop-mint", icon: CheckCircle2Icon },
};

export const INITIAL_COLUMNS: Column[] = [
    {
        id: "backlog",
        title: "Backlog",
        ideas: [],
    },
    {
        id: "in_progress",
        title: "In Progress",
        ideas: [],
    },
    {
        id: "ready",
        title: "Ready to Post",
        ideas: [],
    },
];

export const LOCAL_STORAGE_KEY = "social_ai_ideas_columns_v3";
