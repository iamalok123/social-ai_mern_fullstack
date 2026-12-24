import type { ReactNode } from "react";
import { Link } from "react-router-dom";

const BASE = "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap";
const SIZES = { md: "h-11 px-5 text-base", lg: "h-14 px-7 text-lg" };
const VARIANTS = {
    primary: "bg-brand text-night pop-edge pop-press",
    night: "bg-night text-paper hover:bg-night/85 transition-colors",
    ghost: "text-ink hover:bg-ink/8 transition-colors",
};

interface ButtonStyle {
    variant?: keyof typeof VARIANTS;
    size?: keyof typeof SIZES;
    className?: string;
    children: ReactNode;
}

const classes = ({ variant = "primary", size = "md", className = "" }: Omit<ButtonStyle, "children">) =>
    `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`;

export function ButtonLink({ to, children, ...style }: ButtonStyle & { to: string }) {
    return <Link to={to} className={classes(style)}>{children}</Link>;
}

export function SubmitButton({ children, ...style }: ButtonStyle) {
    return <button type="submit" className={classes(style)}>{children}</button>;
}
