import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { Loader2Icon } from "lucide-react";

const MarketingApp = lazy(() => import("./marketing/MarketingApp"));
const Layout = lazy(() => import("./components/Layout"));
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Accounts = lazy(() => import("./pages/Accounts"));
const Scheduler = lazy(() => import("./pages/Scheduler"));
const AIComposer = lazy(() => import("./pages/AIComposer"));
const Ideas = lazy(() => import("./pages/Ideas"));
const ChangePassword = lazy(() => import("./pages/ChangePassword"));

const PageLoadingFallback = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
    <Loader2Icon className="size-8 text-red-500 animate-spin" />
    <span className="text-sm font-medium text-slate-500 dark:text-zinc-400">Loading...</span>
  </div>
);

export default function App() {
  return (
    <>
      <Toaster position="top-right" richColors />
      <Suspense fallback={<PageLoadingFallback />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/schedule" element={<Scheduler />} />
            <Route path="/ai-composer" element={<AIComposer />} />
            <Route path="/ideas" element={<Ideas />} />
            <Route path="/change-password" element={<ChangePassword />} />
          </Route>
          {/* Public site: home, features, channels, pricing and the not-found page */}
          <Route
            path="/*"
            element={
              <Suspense fallback={<div className="min-h-screen bg-[#fcfbfd] dark:bg-[#141118]" />}>
                <MarketingApp />
              </Suspense>
            }
          />
        </Routes>
      </Suspense>
    </>
  );
}
