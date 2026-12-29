import axios from "axios";
import { toast } from "sonner";

export const BASE_URL = (import.meta.env.VITE_BACKEND_URL || import.meta.env.BACKEND_URL || "http://localhost:3000").replace(/\/$/, "");

export const API_PATHS = {
    AUTH: {
        REGISTER: "/api/auth/register",
        LOGIN: "/api/auth/login",
        GOOGLE_LOGIN: "/api/auth/google",
        CHANGE_PASSWORD: "/api/auth/change-password",
    },

    OAUTH: {
        GET_CONNECT_URL: (platform: string, loginMethod?: string) =>
            loginMethod ? `/api/oauth/${platform}/url?loginMethod=${encodeURIComponent(loginMethod)}` : `/api/oauth/${platform}/url`,
        SYNC: "/api/oauth/sync",
    },

    ACCOUNTS: {
        GET_ALL: "/api/accounts",
        CREATE: "/api/accounts",
        DELETE: (id: string) => `/api/accounts/${id}`,
        HEALTH: (id: string) => `/api/accounts/${id}/health`,
        INSTAGRAM_AUDIO_SEARCH: (q: string, accountId?: string) =>
            `/api/accounts/instagram/audio/search?q=${encodeURIComponent(q)}${accountId ? `&accountId=${accountId}` : ""}`,
        INSTAGRAM_AUDIO_ITEM: (audioId: string, accountId?: string) =>
            `/api/accounts/instagram/audio/${encodeURIComponent(audioId)}${accountId ? `?accountId=${accountId}` : ""}`,
        INSTAGRAM_STORIES: (id: string) => `/api/accounts/${id}/instagram/stories`,
        INSTAGRAM_STORY_INSIGHTS: (id: string, storyId: string) =>
            `/api/accounts/${id}/instagram/stories/${storyId}/insights`,
    },

    POSTS: {
        GET_ALL: "/api/posts",
        SCHEDULE: "/api/posts",
        SIGNED_UPLOAD_URL: "/api/posts/signed-upload-url",
        DELETE: (id: string) => `/api/posts/${id}`,
        UPDATE: (id: string) => `/api/posts/${id}`,
        RETRY: (id: string) => `/api/posts/${id}/retry`,
        BEST_TIMES: "/api/posts/best-times",
        RESCHEDULE: (id: string) => `/api/posts/${id}/reschedule`,
        ANALYTICS: (id: string) => `/api/posts/${id}/analytics`,
        ANALYTICS_SUMMARY: "/api/posts/analytics/summary",
        GENERATE: "/api/posts/generate",
        GENERATE_VARIATIONS: "/api/posts/generate-variations",
        GET_GENERATIONS: "/api/posts/generations",
        DELETE_GENERATION: (id: string) => `/api/posts/generations/${id}`,
    },

    PROFILE: "/api/profile",

    AI: {
        REWRITE: "/api/ai/rewrite",
        TAILOR: "/api/ai/tailor",
        PLAN: "/api/ai/plan",
        TEMPLATE: "/api/ai/template",
    },

    ACTIVITY: {
        GET_ALL: "/api/activity",
        HISTORY: "/api/activity/history",
    },

    IDEAS: {
        GET_ALL: "/api/ideas",
        CREATE: "/api/ideas",
        UPDATE: (id: string) => `/api/ideas/${id}`,
        DELETE: (id: string) => `/api/ideas/${id}`,
        GENERATE_AI: "/api/ideas/generate-ai",
        AI_ASSISTANT: "/api/ideas/ai-assistant",
    },
};

/** The message the server sent, or a plain fallback. */
export const errorMessage = (error: any, fallback: string): string =>
    error?.response?.data?.message || (error?.response ? fallback : "We couldn't reach the server. Check your connection and try again.");

export const api = axios.create({
    baseURL: BASE_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor to handle expired sessions and 401s centrally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const url = error?.config?.url || "";

        // Skip interceptor redirect for normal login/register attempt credential failures
        const isAuthAttempt = url.includes("/api/auth/login") || url.includes("/api/auth/register") || url.includes("/api/auth/google");
        const isUpstreamSocialAuth = error?.response?.data?.code === "UPSTREAM_SOCIAL_AUTH_EXPIRED";

        if (status === 401 && !isAuthAttempt && !isUpstreamSocialAuth) {
            // Clean up stored session
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            delete api.defaults.headers.common["Authorization"];

            // Notify application context
            if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("auth:session-expired"));

                // Show only a single deduplicated toast across all concurrent 401 responses
                toast.error("Your session has expired. Please sign in again.", {
                    id: "auth-session-expired",
                });

                // Redirect user to login page if on a protected route
                if (window.location.pathname !== "/login" && window.location.pathname !== "/") {
                    setTimeout(() => {
                        if (window.location.pathname !== "/login" && window.location.pathname !== "/") {
                            window.location.href = "/login";
                        }
                    }, 150);
                }
            }
        }

        return Promise.reject(error);
    }
);
