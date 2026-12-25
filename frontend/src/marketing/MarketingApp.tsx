import { lazy, Suspense, useState } from "react";
import { Route, Routes } from "react-router-dom";
import Footer from "./layout/Footer";
import Header from "./layout/Header";
import MotionToggle from "./layout/MotionToggle";
import ScrollManager from "./layout/ScrollManager";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
import "./marketing.css";

const FeaturePage = lazy(() => import("./pages/FeaturePage"));
const ChannelPage = lazy(() => import("./pages/ChannelPage"));
const PricingPage = lazy(() => import("./pages/PricingPage"));

/** The public site. It has its own layout, styles and content, separate from the signed-in app. */
export default function MarketingApp() {
    const [paused, setPaused] = useState(false);
    return (
        <div data-motion={paused ? "off" : undefined} className="mkt min-h-screen bg-ground font-body text-ink">
            <a href="#main" className="sr-only z-50 rounded-full bg-ink px-5 py-3 font-semibold text-canvas focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
            <ScrollManager />
            <Header />
            <main id="main" tabIndex={-1} className="outline-none">
                <Suspense fallback={<div className="min-h-screen" />}>
                    <Routes>
                        <Route index element={<HomePage />} />
                        <Route path="features/:slug" element={<FeaturePage />} />
                        <Route path="channels/:slug" element={<ChannelPage />} />
                        <Route path="pricing" element={<PricingPage />} />
                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </Suspense>
            </main>
            <Footer />
            <MotionToggle paused={paused} onToggle={() => setPaused(!paused)} />
        </div>
    );
}
