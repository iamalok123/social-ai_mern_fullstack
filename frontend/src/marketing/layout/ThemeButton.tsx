import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function ThemeButton() {
    const { theme, toggleTheme } = useTheme();
    const label = `Switch to ${theme === "dark" ? "light" : "dark"} mode`;
    const Icon = theme === "dark" ? Moon : Sun;
    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={label}
            title={label}
            className="group flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-night bg-pop-sun text-night dark:bg-pop-violet"
        >
            <Icon className="size-5 fill-current transition-transform duration-300 group-hover:rotate-45" aria-hidden="true" />
        </button>
    );
}
