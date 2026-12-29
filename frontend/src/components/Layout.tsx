import { lazy, Suspense, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { Loader2, Menu } from "lucide-react";
import { AppDataProvider } from "../context/AppDataContext";
import { ComposerProvider } from "../context/ComposerContext";
import { useAuth } from "../context/AuthContext";
import MobileBar from "./Shell/MobileBar";
import StreakButton from "./Streak/StreakButton";
import Sidebar from "./Shell/Sidebar";
import { ICON_BUTTON } from "./ui/styles";

const Onboarding = lazy(() => import("./Creator/Onboarding"));

const Loading = () => (
    <div className="flex h-full items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="size-8 animate-spin text-accent" aria-hidden="true" />
    </div>
);

export default function Layout() {
    const { isAuthenticated, isLoading, user } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);

    if (isLoading) return <div className="app h-dvh bg-ground"><Loading /></div>;
    if (!isAuthenticated) return <Navigate to="/" replace />;

    return (
        <div className="app h-dvh bg-ground font-body text-ink">
            <AppDataProvider>
                {user?.needsOnboarding ? (
                    <Suspense fallback={<Loading />}><Onboarding /></Suspense>
                ) : (
                    <ComposerProvider>
                        <div id="app-shell" className="flex h-full flex-col md:flex-row">
                            <div className="flex shrink-0 items-center gap-2 px-3 py-2 md:hidden">
                                <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className={ICON_BUTTON}><Menu className="size-6" /></button>
                                <img src="/logo.svg" alt="" className="size-7" />
                                <span className="font-sans text-lg font-semibold tracking-tight">Social AI</span>
                                {/* On phones the streak lives here, once, for every page */}
                                <div className="ml-auto"><StreakButton /></div>
                            </div>
                            {menuOpen && <div className="fixed inset-0 z-20 bg-night/55 md:hidden" onClick={() => setMenuOpen(false)} />}
                            <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
                            <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-y border-line bg-canvas md:my-2.5 md:mr-2.5 md:rounded-3xl md:border">
                                <Suspense fallback={<Loading />}><Outlet /></Suspense>
                            </main>
                            <MobileBar />
                        </div>
                    </ComposerProvider>
                )}
            </AppDataProvider>
            <div id="app-dialogs" />
        </div>
    );
}
