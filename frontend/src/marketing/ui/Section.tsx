import type { ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <div className={`mx-auto w-full max-w-[1264px] px-5 sm:px-8 ${className}`}>{children}</div>;
}

interface SectionProps {
    id?: string;
    title?: string;
    text?: string;
    children: ReactNode;
    className?: string;
}

export function Section({ id, title, text, children, className = "" }: SectionProps) {
    return (
        <section id={id} className={`py-14 md:py-20 scroll-mt-20 ${className}`}>
            <Container>
                {title && (
                    <div className="mx-auto mb-9 max-w-3xl text-center md:mb-12">
                        <h2 className="font-sans text-3xl font-semibold tracking-tight text-balance text-ink md:text-5xl md:leading-[1.08]">{title}</h2>
                        {text && <p className="mt-3 text-lg text-muted text-pretty">{text}</p>}
                    </div>
                )}
                {children}
            </Container>
        </section>
    );
}
