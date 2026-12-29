import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MailIcon, LockIcon, ArrowRightIcon, User2Icon, EyeIcon, EyeOffIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { api, API_PATHS } from "../api/axios";
import { usePageMeta } from "../marketing/hooks/usePageMeta";
import Logo from "../marketing/layout/Logo";
import ThemeButton from "../marketing/layout/ThemeButton";
import { PostFlowPanel } from "../marketing/visuals/PostFlow";
import "../marketing/marketing.css";

const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";

// Loaded here rather than in index.html so public pages make no request to Google.
const loadGoogleScript = () => {
    if (document.querySelector(`script[src="${GOOGLE_SCRIPT_URL}"]`)) return;
    const script = document.createElement("script");
    script.src = GOOGLE_SCRIPT_URL;
    script.async = true;
    document.head.appendChild(script);
};

const FIELD = "h-13 lg:h-11 short:h-10 w-full rounded-2xl border-2 border-outline bg-canvas pl-12 pr-4 text-base text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-60";
const FIELD_ICON = "pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted";
const MODES = [
    { login: true, label: "Log in", active: "bg-pop-sky" },
    { login: false, label: "Sign up", active: "bg-pop-mint" },
];

let isGsiInitialized = false;
let latestGoogleCallback: ((response: any) => void) | null = null;

export default function Login() {
    const [searchParams, setSearchParams] = useSearchParams();
    const loginState = searchParams.get("mode") !== "signup";
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const navigate = useNavigate();
    const { login, user } = useAuth();
    const { theme } = useTheme();
    const busy = loading || googleLoading;
    usePageMeta(
        loginState ? "Log in | Social AI" : "Create your free account | Social AI",
        "Log in to Social AI or create a free account to draft, preview and schedule posts for five networks.",
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const endpoint = loginState ? API_PATHS.AUTH.LOGIN : API_PATHS.AUTH.REGISTER;
            const { data } = await api.post(
                endpoint,
                loginState ? { email, password } : { name, email, password }
            );

            login(data, data.token);
            toast.success(loginState ? "Logged in successfully!" : "Account created successfully!");
            navigate("/dashboard");
        } catch (error: any) {
            toast.error(error.response?.data?.message || error?.message || "An error occurred");
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleCredentialResponse = async (response: any) => {
        setGoogleLoading(true);
        try {
            if (!response?.credential) {
                throw new Error("No credential returned from Google.");
            }

            // Decode base64 JWT payload from Google ID Token
            const base64Url = response.credential.split(".")[1];
            const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
            const jsonPayload = decodeURIComponent(
                atob(base64)
                    .split("")
                    .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                    .join("")
            );
            const payload = JSON.parse(jsonPayload);

            if (!payload?.email) {
                throw new Error("Google account email not found.");
            }

            const name = payload.name || payload.given_name || payload.email.split("@")[0];
            const email = payload.email;
            const picture = payload.picture;

            // Authenticate with backend using verified Google credential ID token
            const { data } = await api.post(API_PATHS.AUTH.GOOGLE_LOGIN, {
                credential: response.credential,
                name,
                email,
                picture
            });
            login(data, data.token);
            toast.success(`Signed in as ${email}!`);
            navigate("/dashboard");
        } catch (err: any) {
            toast.error(err.response?.data?.message || err?.message || "Google sign-in failed.");
        } finally {
            setGoogleLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            navigate("/dashboard");
            return;
        }

        const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
        if (!googleClientId) {
            console.warn("VITE_GOOGLE_CLIENT_ID not set — Google Sign-In disabled.");
            return;
        }

        latestGoogleCallback = handleGoogleCredentialResponse;
        loadGoogleScript();

        let drawnWidth = 0;
        let observer: ResizeObserver | undefined;
        const setupGoogleBtn = () => {
            if ((window as any).google?.accounts?.id) {
                if (!isGsiInitialized) {
                    (window as any).google.accounts.id.initialize({
                        client_id: googleClientId,
                        callback: (response: any) => {
                            if (latestGoogleCallback) {
                                latestGoogleCallback(response);
                            }
                        },
                    });
                    isGsiInitialized = true;
                }

                const btnContainer = document.getElementById("googleSignInBtn");
                if (btnContainer) {
                    drawnWidth = btnContainer.clientWidth;
                    btnContainer.innerHTML = "";
                    (window as any).google.accounts.id.renderButton(btnContainer, {
                        theme: theme === "dark" ? "filled_black" : "outline",
                        size: "large",
                        width: String(Math.min(400, drawnWidth)),
                        logo_alignment: "center",
                        text: "continue_with",
                        shape: "pill",
                    });
                    // Google draws at a fixed pixel width, so follow the form when it changes
                    observer ??= new ResizeObserver(() => {
                        if (btnContainer.clientWidth !== drawnWidth) setupGoogleBtn();
                    });
                    observer.observe(btnContainer);
                }
            }
        };

        let timer: ReturnType<typeof setInterval> | undefined;
        if ((window as any).google?.accounts?.id) {
            setupGoogleBtn();
        } else {
            timer = setInterval(() => {
                if ((window as any).google?.accounts?.id) {
                    setupGoogleBtn();
                    clearInterval(timer);
                }
            }, 300);
        }
        return () => {
            clearInterval(timer);
            observer?.disconnect();
        };
    }, [user, theme]);

    return (
        <div className="mkt flex min-h-screen flex-col bg-ground font-body text-ink">
            <header className="mx-auto flex w-full max-w-[1100px] items-center justify-between px-5 pt-5 sm:px-8 lg:pt-3 short:pt-2">
                <Logo />
                <ThemeButton />
            </header>

            <main className="mx-auto flex w-full max-w-[1100px] flex-1 items-center px-4 py-8 sm:px-8 lg:py-4 short:py-2">
                <div className="pop-edge mx-auto grid w-full max-w-lg overflow-hidden rounded-3xl bg-surface lg:max-w-none lg:grid-cols-2">
                    <div className="flex flex-col justify-center px-5 py-8 sm:px-10 lg:py-5 short:py-3">
                        <div role="group" aria-label="Log in or sign up" className="mb-8 lg:mb-4 short:mb-2 grid grid-cols-2 gap-1 rounded-full border-2 border-outline p-1">
                            {MODES.map((mode) => (
                                <button
                                    key={mode.label}
                                    type="button"
                                    aria-pressed={mode.login === loginState}
                                    disabled={busy}
                                    onClick={() => setSearchParams(mode.login ? {} : { mode: "signup" }, { replace: true })}
                                    className={`h-11 lg:h-9 short:h-8 rounded-full font-semibold transition-colors ${mode.login === loginState ? `${mode.active} text-night` : "hover:bg-ink/8"}`}
                                >
                                    {mode.label}
                                </button>
                            ))}
                        </div>

                        <h1 className="mb-6 lg:mb-3 short:mb-2 text-center font-sans text-4xl lg:text-3xl short:text-2xl font-semibold tracking-tight">
                            {loginState ? "Welcome back" : "Start for free"}
                        </h1>

                        {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
                            <>
                                <div className="relative flex min-h-11 items-center justify-center">
                                    <div id="googleSignInBtn" className="google-button w-full" />
                                    {googleLoading && (
                                        <p role="status" className="absolute inset-0 z-10 flex items-center justify-center bg-surface font-semibold">Signing in with Google...</p>
                                    )}
                                </div>
                                <div className="my-6 lg:my-3 short:my-2 flex items-center gap-4 text-sm text-muted">
                                    <span className="h-0.5 flex-1 bg-line" />or<span className="h-0.5 flex-1 bg-line" />
                                </div>
                            </>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-2.5 short:space-y-1.5">
                            {!loginState && (
                                <div>
                                    <label htmlFor="login-name" className="mb-1.5 lg:mb-1 short:mb-0.5 block font-semibold lg:text-sm">Name</label>
                                    <div className="relative">
                                        <User2Icon className={FIELD_ICON} aria-hidden="true" />
                                        <input id="login-name" type="text" required autoComplete="name" disabled={busy} className={FIELD} value={name} onChange={(e) => setName(e.target.value)} />
                                    </div>
                                </div>
                            )}
                            <div>
                                <label htmlFor="login-email" className="mb-1.5 lg:mb-1 short:mb-0.5 block font-semibold lg:text-sm">Email</label>
                                <div className="relative">
                                    <MailIcon className={FIELD_ICON} aria-hidden="true" />
                                    <input id="login-email" type="email" required autoComplete="email" disabled={busy} placeholder="you@company.com" className={FIELD} value={email} onChange={(e) => setEmail(e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="login-password" className="mb-1.5 lg:mb-1 short:mb-0.5 block font-semibold lg:text-sm">Password</label>
                                <div className="relative">
                                    <LockIcon className={FIELD_ICON} aria-hidden="true" />
                                    <input
                                        id="login-password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        minLength={6}
                                        autoComplete={loginState ? "current-password" : "new-password"}
                                        disabled={busy}
                                        placeholder={loginState ? undefined : "At least 6 characters"}
                                        className={`${FIELD} pr-13`}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        disabled={busy}
                                        className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:text-ink disabled:opacity-60"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
                                    </button>
                                </div>
                            </div>

                            <button type="submit" disabled={busy} className="pop-edge pop-press mt-7 lg:mt-4 short:mt-3 flex h-14 lg:h-12 short:h-10 w-full items-center justify-center gap-2 rounded-full bg-brand text-lg font-semibold text-night disabled:cursor-not-allowed disabled:opacity-60">
                                {loading ? (
                                    loginState ? "Logging in..." : "Creating account..."
                                ) : (
                                    <>
                                        {loginState ? "Log in" : "Create account"} <ArrowRightIcon className="size-5" aria-hidden="true" />
                                    </>
                                )}
                            </button>
                        </form>
                    </div>

                    <div className="login-art hidden border-l-2 border-outline lg:block"><PostFlowPanel /></div>
                </div>
            </main>
                    </div>
    );
}
