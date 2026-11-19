import { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRightIcon, CalendarDaysIcon, HistoryIcon, Loader2Icon, Wand2Icon, XIcon, ChevronDownIcon, Trash2Icon, SparklesIcon, CopyIcon, SendIcon } from "lucide-react";
import { toast } from "sonner";
import { api, API_PATHS } from "../api/axios";

const AIComposer = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [prompt, setPrompt] = useState("");
    const [tone, setTone] = useState("Professional");
    const [generateImage, setGenerateImage] = useState(true);
    const [loading, setLoading] = useState(false);
    const [generations, setGenerations] = useState<any[]>([]);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    // Variations state
    const [variations, setVariations] = useState<Array<{ angle: string; hook: string; content: string }>>([]);
    const [loadingVariations, setLoadingVariations] = useState(false);

    const [isToneDropdownOpen, setIsToneDropdownOpen] = useState(false);
    const toneDropdownRef = useRef<HTMLDivElement>(null);

    // Read location state when navigated from Kanban / Ideas board
    useEffect(() => {
        if (location.state) {
            const { prompt: statePrompt, title, description } = location.state as any;
            if (statePrompt) {
                setPrompt(statePrompt);
            } else if (title) {
                setPrompt(description ? `${title}\n\n${description}` : title);
            }
        }
    }, [location.state]);

    // Close tone dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (toneDropdownRef.current && !toneDropdownRef.current.contains(event.target as Node)) {
                setIsToneDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Scheduling modal state
    const [activeScheduler, setActiveScheduler] = useState<any>(null);

    const fetchGenerations = async () => {
        try {
            const { data } = await api.get(API_PATHS.POSTS.GET_GENERATIONS);
            setGenerations(Array.isArray(data) ? data : []);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error?.message);
        }
    }

    const handleDeleteGeneration = async (id: string) => {
        setDeletingId(id);
        try {
            await api.delete(API_PATHS.POSTS.DELETE_GENERATION(id));
            setGenerations((prev) => prev.filter((gen) => gen._id !== id));
            if (activeScheduler?._id === id) {
                setActiveScheduler(null);
            }
            toast.success("Generation deleted successfully");
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to delete generation");
        } finally {
            setDeletingId(null);
        }
    }

    const handleGenerate = async () => {
        if (!prompt) {
            toast.error("Please enter a prompt to generate post")
            return;
        }
        setLoading(true);
        try {
            const { data } = await api.post(API_PATHS.POSTS.GENERATE, { prompt, tone, generateImage });
            setGenerations([data, ...generations]);
            setActiveScheduler(data);
            toast.success("Post generated successfully");
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error?.message);
        } finally {
            setLoading(false);
        }
    }

    const handleProceedToScheduler = () => {
        if (!activeScheduler) return;
        const target = activeScheduler;
        setActiveScheduler(null);
        navigate("/schedule", {
            state: {
                content: target.content,
                mediaUrl: target.mediaUrl || null,
                prompt: target.prompt || "",
            },
        });
        toast.success("Loaded AI generation into Post Scheduler");
    };

    const handleGenerateVariations = async () => {
        if (!prompt.trim()) {
            toast.error("Please enter a topic or prompt first.");
            return;
        }
        setLoadingVariations(true);
        try {
            const { data } = await api.post(API_PATHS.POSTS.GENERATE_VARIATIONS, { prompt, tone });
            if (data?.variations && Array.isArray(data.variations)) {
                setVariations(data.variations);
                toast.success("Generated 3 Hook Variations!");
            }
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to generate hook variations");
        } finally {
            setLoadingVariations(false);
        }
    };

    const handleUseVariation = (variationContent: string, action: "composer" | "scheduler") => {
        if (action === "composer") {
            setPrompt(variationContent);
            toast.success("Applied variation to prompt composer");
        } else {
            navigate("/schedule", {
                state: {
                    content: variationContent,
                    prompt,
                },
            });
            toast.success("Sent hook variation to Post Scheduler");
        }
    };

    useEffect(() => {
        fetchGenerations();
    }, [])

    const tones = ["Professional", "Creative", "Funny", "Minimalist", "Excited"];


    return (
        <div className="max-w-3xl mx-auto space-y-8 sm:space-y-10 pb-16 sm:pb-20 px-2 sm:px-0 animate-in fade-in duration-700">
            {/* Input Section */}
            <div className="space-y-4 sm:space-y-5 text-center mt-4 sm:mt-6">
                <h1 className="text-2xl sm:text-3xl font-medium text-slate-900 dark:text-white tracking-tight">
                    What should we create today?
                </h1>

                <div className="relative group mt-4 sm:mt-6 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xs focus-within:border-red-400 dark:focus-within:border-red-500/50 transition">
                    <textarea
                        className="w-full px-4 sm:px-6 pt-4 sm:pt-5 pb-20 sm:pb-16 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 outline-none transition resize-none h-44 sm:h-36 text-sm leading-relaxed"
                        placeholder="Share your idea... (e.g. A post about the launch of our new eco-friendly coffee beans)"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                    />

                    {/* Chat Bar Integrated Controls Toolbar */}
                    <div className="absolute bottom-3 left-3 right-3 sm:left-5 sm:right-5 flex items-center justify-between gap-2">
                        {/* Left Side: Custom Theme/Tone Dropdown */}
                        <div className="relative" ref={toneDropdownRef}>
                            <button
                                type="button"
                                onClick={() => setIsToneDropdownOpen(!isToneDropdownOpen)}
                                className="flex items-center gap-1.5 sm:gap-2 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-semibold cursor-pointer hover:bg-slate-200/70 dark:hover:bg-zinc-800/80 transition-all shadow-xs"
                            >
                                <span>{tone}</span>
                                <ChevronDownIcon className={`w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 transition-transform duration-150 ${isToneDropdownOpen ? "rotate-180" : ""}`} />
                            </button>

                            {isToneDropdownOpen && (
                                <div className="absolute bottom-full mb-1.5 left-0 w-36 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-1 shadow-xl z-50 animate-in fade-in duration-150">
                                    {tones.map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => {
                                                setTone(t);
                                                setIsToneDropdownOpen(false);
                                            }}
                                            className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                                                tone === t
                                                    ? "bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 font-semibold"
                                                    : "text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                                            }`}
                                        >
                                            <span>{t}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Right Side: AI Image Toggle, Variations & Generate Button */}
                        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap justify-end">
                            <button
                                type="button"
                                onClick={handleGenerateVariations}
                                disabled={loadingVariations || loading}
                                className="flex items-center gap-1.5 bg-gradient-to-r from-red-500/10 to-amber-500/10 hover:from-red-500/20 hover:to-amber-500/20 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-semibold cursor-pointer transition disabled:opacity-50 shadow-2xs"
                                title="Generate 3 Hook Variations (Story-driven, Question-first, Contrarian)"
                            >
                                {loadingVariations ? (
                                    <>
                                        <Loader2Icon className="size-3.5 animate-spin" />
                                        <span className="hidden sm:inline">Crafting Hooks...</span>
                                    </>
                                ) : (
                                    <>
                                        <SparklesIcon className="size-3.5 text-amber-500" />
                                        <span className="hidden sm:inline">3 Hook Variations</span>
                                        <span className="sm:hidden">Hooks</span>
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => setGenerateImage(!generateImage)}
                                className="flex items-center gap-1.5 sm:gap-2 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-medium cursor-pointer hover:bg-slate-200 dark:hover:bg-zinc-800 transition"
                            >
                                <span>AI Image</span>
                                <div className={`relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${generateImage ? "bg-red-500" : "bg-slate-300 dark:bg-zinc-700"}`}>
                                    <span className={`pointer-events-none size-3 transform translate-y-0.5 rounded-full bg-white transition ${generateImage ? "translate-x-3.5" : "translate-x-0.5"}`} />
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={handleGenerate}
                                disabled={loading}
                                className="bg-slate-900 hover:bg-slate-800 dark:bg-red-600 dark:hover:bg-red-500 text-white flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer disabled:opacity-50 shadow-xs"
                            >
                                {loading ? (
                                    <>
                                        <Loader2Icon className="size-3.5 animate-spin" />
                                        <span className="hidden sm:inline">Generating...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Generate</span>
                                        <ArrowRightIcon className="size-3.5" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* 3 Hook Variations Cards Section */}
                {variations.length > 0 && (
                    <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-amber-50/50 to-white dark:from-zinc-900/60 dark:to-zinc-950 border border-amber-200/80 dark:border-zinc-800 text-left space-y-4 animate-in fade-in slide-in-from-top-2 duration-300 shadow-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-amber-200/50 dark:border-zinc-800">
                            <div className="flex items-center gap-2">
                                <SparklesIcon className="size-4 text-amber-500" />
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    AI Caption Hook Variations
                                </h3>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
                                    3 Angles Generated
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setVariations([])}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                title="Dismiss variations"
                            >
                                <XIcon className="size-4" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                            {variations.map((v, idx) => {
                                const badgeColor =
                                    idx === 0
                                        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-900/50"
                                        : idx === 1
                                        ? "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200 dark:border-purple-900/50"
                                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-900/50";

                                return (
                                    <div
                                        key={v.angle}
                                        className="flex flex-col justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-red-300 dark:hover:border-red-900/50 transition-all shadow-2xs hover:shadow-xs group"
                                    >
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${badgeColor}`}>
                                                    {v.angle}
                                                </span>
                                            </div>

                                            <p className="text-xs font-semibold text-slate-800 dark:text-zinc-100 italic border-l-2 border-red-400 pl-2">
                                                "{v.hook}"
                                            </p>

                                            <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed whitespace-pre-wrap line-clamp-4">
                                                {v.content}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1.5 pt-3 mt-2 border-t border-slate-100 dark:border-zinc-800/80">
                                            <button
                                                type="button"
                                                onClick={() => handleUseVariation(v.content, "composer")}
                                                className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer"
                                                title="Put this variation in prompt box"
                                            >
                                                <CopyIcon className="size-3 text-slate-500" />
                                                <span>Use Text</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleUseVariation(v.content, "scheduler")}
                                                className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs"
                                                title="Directly schedule this variation"
                                            >
                                                <SendIcon className="size-3" />
                                                <span>Schedule</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>



            {/* AI Generated Posts */}
            <div className="space-y-6 pt-10 sm:pt-12 border-t border-slate-200 dark:border-zinc-800">
                <div className="flex items-center justify-between text-slate-900 dark:text-white">
                    <div className="flex items-center gap-2">
                        <HistoryIcon className="size-5 text-slate-500 dark:text-zinc-400" />
                        <h2 className="text-lg sm:text-xl font-medium">
                            Recent Generations
                        </h2>
                    </div>
                    <span className="text-xs font-bold bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border border-slate-200/60 dark:border-zinc-800 px-2.5 py-1 rounded-full">
                        {generations.length} total
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {generations.map((gen) => (
                        <div key={gen._id} className="group bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200 dark:border-zinc-800 p-4 sm:p-5 hover:border-red-300 dark:hover:border-red-700/60 transition-all relative overflow-hidden shadow-xs">
                            <div className="flex flex-col h-full space-y-4">

                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-widest">{new Date(gen.createdAt).toLocaleDateString()}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/50 px-2 py-0.5 rounded-md font-medium">{gen.tone}</span>
                                        <button
                                            onClick={() => handleDeleteGeneration(gen._id)}
                                            disabled={deletingId === gen._id}
                                            title="Delete generation & media asset"
                                            className="p-1 text-slate-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            {deletingId === gen._id ? (
                                                <Loader2Icon className="size-3.5 animate-spin text-red-500" />
                                            ) : (
                                                <Trash2Icon className="size-3.5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <p className="flex-1 text-sm text-slate-700 dark:text-zinc-300 line-clamp-3 leading-relaxed wrap-break-word">
                                    {gen.content}
                                </p>

                                {gen.mediaUrl && (
                                    <div>
                                        <img src={gen.mediaUrl} alt="Gen" className="w-full aspect-video object-cover opacity-90 group-hover:opacity-100 transition-opacity rounded-lg" />
                                    </div>
                                )}

                                <div className="flex items-center gap-2 pt-2">
                                    <button
                                        onClick={() => setActiveScheduler(gen)}
                                        className="flex-1 bg-slate-100 dark:bg-zinc-900 hover:bg-red-500 dark:hover:bg-red-600 border border-slate-200/60 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:text-white dark:hover:text-white text-xs py-2.5 rounded-lg font-medium transition-all cursor-pointer"
                                    >
                                        Schedule Post
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}

                    {
                        generations.length === 0 && (
                            <div className="col-span-full py-16 sm:py-20 text-center space-y-2">
                                <div className="size-12 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl flex items-center justify-center mx-auto text-slate-400 dark:text-zinc-500">
                                    <Wand2Icon className="size-6" />
                                </div>
                                <p className="text-slate-400 dark:text-zinc-500 text-sm">No content generated yet. Try generating some content using the AI.</p>
                            </div>
                        )
                    }
                </div>
            </div>

            {/* Scheduler Modal */}
            {activeScheduler && (
                <div className="fixed inset-0 min-h-screen z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 dark:bg-black/70 backdrop-blur-md animate-in fade-in duration-300">
                    <div className="bg-white dark:bg-zinc-950 rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[92vh]">

                        <div className="flex items-center justify-between px-5 sm:px-8 py-3.5 sm:py-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/50 shrink-0">
                            <h3 className="text-slate-900 dark:text-white font-medium text-base sm:text-lg">Schedule Generation</h3>
                            <button onClick={() => setActiveScheduler(null)} className="p-1.5 sm:p-2 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 dark:text-zinc-500 transition-colors cursor-pointer">
                                <XIcon className="size-5" />
                            </button>
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-8 space-y-4 text-left">
                            <div className="bg-slate-50 dark:bg-zinc-900/60 rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-zinc-800 space-y-4">
                                <p className="text-slate-800 dark:text-zinc-200 text-sm leading-relaxed whitespace-pre-wrap wrap-break-word">
                                    {activeScheduler.prompt}
                                </p>
                            </div>

                            <div className="bg-slate-50 dark:bg-zinc-900/60 rounded-2xl p-4 sm:p-6 border border-slate-200 dark:border-zinc-800 space-y-4">
                                <p className="text-slate-800 dark:text-zinc-200 text-sm leading-relaxed whitespace-pre-wrap wrap-break-word">
                                    {activeScheduler.content}
                                </p>
                                {activeScheduler.mediaUrl && <img src={activeScheduler.mediaUrl} alt="preview" className="w-full aspect-video object-cover rounded-xl border border-slate-200 dark:border-zinc-800 shadow-sm" />}
                            </div>
                        </div>

                        <div className="px-5 sm:px-8 border-t bg-slate-50/50 dark:bg-zinc-900/50 border-slate-200 dark:border-zinc-800 py-4 sm:py-5 shrink-0">
                            <button
                                onClick={handleProceedToScheduler}
                                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 text-white font-medium text-sm transition-all cursor-pointer shadow-md shadow-red-500/20 active:scale-[0.99]"
                            >
                                <CalendarDaysIcon className="size-4" />
                                <span>Proceed to Schedule</span>
                                <ArrowRightIcon className="size-4 ml-0.5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}

export default AIComposer