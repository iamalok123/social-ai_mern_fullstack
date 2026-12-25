import { ChartColumn, House, Lightbulb, Send, type LucideIcon } from "lucide-react";

interface NavItem {
    to: string;
    label: string;
    icon: LucideIcon;
    /** Icon tile of the open page */
    color: string;
    /** Pages that belong to this item */
    paths: string[];
}

export const NAV: NavItem[] = [
    { to: "/dashboard", label: "Home", icon: House, color: "bg-pop-sun", paths: ["/dashboard"] },
    { to: "/ideas", label: "Create", icon: Lightbulb, color: "bg-pop-violet", paths: ["/ideas", "/templates", "/ai-composer"] },
    { to: "/schedule", label: "Publish", icon: Send, color: "bg-pop-coral", paths: ["/schedule"] },
    { to: "/insights", label: "Insights", icon: ChartColumn, color: "bg-pop-mint", paths: ["/insights"] },
];

export const CREATE_TABS = [
    { to: "/ideas", label: "Ideas" },
    { to: "/templates", label: "Templates" },
    { to: "/ai-composer", label: "AI studio" },
];
