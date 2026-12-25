import type { ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

const VARIANTS = {
    primary: "bg-brand text-night pop-edge pop-press",
    outline: "border-2 border-line bg-surface text-ink hover:border-outline",
    ghost: "text-ink hover:bg-ink/8",
    danger: "bg-red-600 text-white hover:bg-red-700",
};
const SIZES = {
    sm: "h-9 px-3.5 text-sm gap-1.5",
    md: "h-10 px-4 text-[15px] gap-2",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: keyof typeof VARIANTS;
    size?: keyof typeof SIZES;
    loading?: boolean;
}

export default function Button({ variant = "outline", size = "md", loading = false, className = "", children, disabled, type = "button", ...rest }: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
            {...rest}
        >
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {children}
        </button>
    );
}
