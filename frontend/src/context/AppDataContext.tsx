import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, API_PATHS } from "../api/axios";
import { useAuth } from "./AuthContext";
import type { Post } from "../components/Scheduler/types";
import type { PostingTimes } from "../utils/postUtils";

export interface CreatorProfile {
    role?: string;
    niche?: string;
    audience?: string;
    goals?: string[];
    platforms?: string[];
    tones?: string[];
    about?: string;
    avoid?: string;
    language?: string;
    weeklyGoal?: number;
}

type LoadState = "loading" | "ready" | "error";

interface AppData {
    posts: Post[];
    postsState: LoadState;
    refreshPosts: () => Promise<void>;
    replacePost: (post: Post) => void;
    removePost: (id: string) => void;
    accounts: any[];
    accountsState: LoadState;
    setAccounts: (accounts: any[]) => void;
    times: PostingTimes | null;
    /** One date for every published post, oldest first. Kept by the server even when a post is deleted. */
    history: Date[];
    historyState: LoadState;
    refreshHistory: () => Promise<void>;
    profile: CreatorProfile | null;
    profileState: LoadState;
    saveProfile: (profile: CreatorProfile) => Promise<void>;
    skipQuestions: () => Promise<void>;
}

const AppDataContext = createContext<AppData | undefined>(undefined);

const IDLE_REFRESH = 60_000;
/** While a post is on its way to the networks, the result should show up soon. */
const BUSY_REFRESH = 10_000;

/** Posts, channels and the creator profile, loaded once and shared by every page. */
export function AppDataProvider({ children }: { children: ReactNode }) {
    const { updateUser } = useAuth();
    const [posts, setPosts] = useState<Post[]>([]);
    const [postsState, setPostsState] = useState<LoadState>("loading");
    const [accounts, setAccountList] = useState<any[]>([]);
    const [accountsState, setAccountsState] = useState<LoadState>("loading");
    const [times, setTimes] = useState<PostingTimes | null>(null);
    const [history, setHistory] = useState<Date[]>([]);
    const [historyState, setHistoryState] = useState<LoadState>("loading");
    const [profile, setProfile] = useState<CreatorProfile | null>(null);
    const [profileState, setProfileState] = useState<LoadState>("loading");

    const refreshPosts = useCallback(async () => {
        try {
            const { data } = await api.get(API_PATHS.POSTS.GET_ALL);
            setPosts(Array.isArray(data) ? data : []);
            setPostsState("ready");
        } catch {
            // Posts that are already on screen stay there
            setPostsState((state) => (state === "ready" ? state : "error"));
        }
    }, []);

    const setAccounts = useCallback((list: any[]) => {
        setAccountList(list);
        setAccountsState("ready");
    }, []);

    useEffect(() => {
        void refreshPosts();
        api.get(API_PATHS.ACCOUNTS.GET_ALL)
            .then(({ data }) => setAccounts(Array.isArray(data) ? data : []))
            .catch(() => setAccountsState("error"));
        api.get(API_PATHS.POSTS.BEST_TIMES).then(({ data }) => setTimes(data)).catch(() => setTimes(null));
        api.get(API_PATHS.PROFILE)
            .then(({ data }) => {
                setProfile(data?.creatorProfile ?? null);
                setProfileState("ready");
            })
            .catch(() => setProfileState("error"));
    }, [refreshPosts, setAccounts]);

    const refreshHistory = useCallback(async () => {
        try {
            const { data } = await api.get(API_PATHS.ACTIVITY.HISTORY);
            setHistory((data?.dates ?? []).map((date: string) => new Date(date)));
            setHistoryState("ready");
        } catch {
            setHistoryState((state) => (state === "ready" ? state : "error"));
        }
    }, []);

    // Loaded at the start, and again whenever another post has gone out
    const publishedCount = posts.filter((post) => post.status === "published" || post.status === "partially_published").length;
    useEffect(() => {
        void refreshHistory();
    }, [publishedCount, refreshHistory]);

    const busy = posts.some((post) => post.status === "publishing");
    useEffect(() => {
        const refresh = () => {
            if (document.visibilityState === "visible" && localStorage.getItem("token")) void refreshPosts();
        };
        const timer = setInterval(refresh, busy ? BUSY_REFRESH : IDLE_REFRESH);
        document.addEventListener("visibilitychange", refresh);
        return () => {
            clearInterval(timer);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, [busy, refreshPosts]);

    const replacePost = useCallback((post: Post) => {
        setPosts((list) => (list.some((item) => item._id === post._id) ? list.map((item) => (item._id === post._id ? post : item)) : [post, ...list]));
    }, []);

    const removePost = useCallback((id: string) => setPosts((list) => list.filter((post) => post._id !== id)), []);

    const saveProfile = async (changes: CreatorProfile) => {
        const { data } = await api.put(API_PATHS.PROFILE, changes);
        setProfile(data.creatorProfile);
        updateUser({ needsOnboarding: false });
    };

    const skipQuestions = async () => {
        await api.put(API_PATHS.PROFILE, { skip: true });
        updateUser({ needsOnboarding: false });
    };

    return (
        <AppDataContext.Provider
            value={{ posts, postsState, refreshPosts, replacePost, removePost, accounts, accountsState, setAccounts, times, history, historyState, refreshHistory, profile, profileState, saveProfile, skipQuestions }}
        >
            {children}
        </AppDataContext.Provider>
    );
}

export function useAppData() {
    const context = useContext(AppDataContext);
    if (!context) throw new Error("useAppData must be used within an AppDataProvider");
    return context;
}
