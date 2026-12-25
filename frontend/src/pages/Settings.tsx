import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Moon, Settings as SettingsIcon, Sun } from "lucide-react";
import { useAppData } from "../context/AppDataContext";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import CreatorForm from "../components/Creator/CreatorForm";
import PasswordForm from "../components/Creator/PasswordForm";
import PageHeader, { PageBody } from "../components/ui/PageHeader";
import { Segmented } from "../components/ui/Tabs";
import { PANEL } from "../components/ui/styles";

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
    return (
        <section className={`${PANEL} p-5 sm:p-7`}>
            <h2 className="font-sans text-xl font-semibold">{title}</h2>
            {text && <p className="mt-1 text-[15px] text-muted">{text}</p>}
            <div className="mt-5">{children}</div>
        </section>
    );
}

export default function Settings() {
    const { user } = useAuth();
    const { theme, setTheme } = useTheme();
    const { profile, profileState } = useAppData();
    const { hash } = useLocation();

    useEffect(() => {
        if (hash && profileState === "ready") document.getElementById(hash.slice(1))?.scrollIntoView({ block: "center" });
    }, [hash, profileState]);

    return (
        <>
            <PageHeader icon={SettingsIcon} color="bg-pop-pink" title="Settings" />
            <PageBody>
                <div className="mx-auto max-w-4xl space-y-5">
                    <Section title="About you" text="The AI reads this before it writes anything for you.">
                        {profileState === "loading" ? <div className="h-64 animate-pulse rounded-2xl bg-ink/6" role="status" aria-label="Loading" />
                            : profileState === "error" ? <p className="text-[15px]">Your answers didn't load. Reload the page to try again.</p>
                            : <CreatorForm initial={profile ?? {}} />}
                    </Section>
                    <Section title="Look">
                        <Segmented label="Look" value={theme} onChange={setTheme} options={[{ id: "light", label: "Light", icon: Sun }, { id: "dark", label: "Dark", icon: Moon }]} />
                    </Section>
                    <Section title="Password">
                        {user?.authProvider === "google" ? <p className="text-[15px]">You sign in with Google, so there is no password to change here.</p> : <PasswordForm />}
                    </Section>
                </div>
            </PageBody>
        </>
    );
}
