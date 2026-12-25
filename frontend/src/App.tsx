import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { useTheme } from "./context/ThemeContext";

const MarketingApp = lazy(() => import("./marketing/MarketingApp"));
const Layout = lazy(() => import("./components/Layout"));
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Ideas = lazy(() => import("./pages/Ideas"));
const Templates = lazy(() => import("./pages/Templates"));
const AIComposer = lazy(() => import("./pages/AIComposer"));
const Publish = lazy(() => import("./pages/Publish"));
const Insights = lazy(() => import("./pages/Insights"));
const Accounts = lazy(() => import("./pages/Accounts"));
const Settings = lazy(() => import("./pages/Settings"));

const Blank = () => <div className="min-h-screen bg-[#fcfbfd] dark:bg-[#141118]" />;

export default function App() {
  const { theme } = useTheme();
  return (
    <>
      <Toaster position="top-right" theme={theme} richColors toastOptions={{ style: { fontFamily: "var(--font-body)", fontSize: "15px" } }} />
      <Suspense fallback={<Blank />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/ideas" element={<Ideas />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/ai-composer" element={<AIComposer />} />
            <Route path="/schedule" element={<Publish />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/change-password" element={<Navigate to="/settings" replace />} />
          </Route>
          {/* Public site: home, features, channels, pricing and the not-found page */}
          <Route path="/*" element={<MarketingApp />} />
        </Routes>
      </Suspense>
    </>
  );
}
