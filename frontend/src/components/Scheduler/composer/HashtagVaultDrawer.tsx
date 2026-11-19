import React, { useState, useEffect } from "react";
import {
    HashIcon,
    XIcon,
    PlusIcon,
    Trash2Icon,
    SparklesIcon,
    CheckIcon,
    SearchIcon,
    FolderPlusIcon,
} from "lucide-react";
import { toast } from "sonner";

export interface HashtagVaultItem {
    id: string;
    title: string;
    tags: string[];
    category?: string;
    isCustom?: boolean;
}

const PRESET_VAULTS: HashtagVaultItem[] = [
    {
        id: "preset-tech",
        title: "Tech & AI Innovation",
        category: "Tech",
        tags: ["#Tech", "#AI", "#ArtificialIntelligence", "#MachineLearning", "#WebDev", "#Coding"],
    },
    {
        id: "preset-marketing",
        title: "Marketing & Growth",
        category: "Marketing",
        tags: ["#Marketing", "#GrowthHacking", "#DigitalMarketing", "#SocialMedia", "#SEO", "#Branding"],
    },
    {
        id: "preset-founder",
        title: "Founder & Build in Public",
        category: "Startup",
        tags: ["#Startup", "#SaaS", "#BuildInPublic", "#Entrepreneur", "#Founders", "#IndieHacker"],
    },
    {
        id: "preset-career",
        title: "Career & Leadership",
        category: "Career",
        tags: ["#CareerAdvice", "#Leadership", "#Networking", "#JobSearch", "#FutureOfWork", "#Hiring"],
    },
    {
        id: "preset-creator",
        title: "Creator Economy",
        category: "Creator",
        tags: ["#ContentCreator", "#Storytelling", "#Creativity", "#PersonalBrand", "#Design", "#Media"],
    },
];

interface HashtagVaultDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    content: string;
    onContentChange: (newContent: string) => void;
    selectedPlatforms: string[];
}

export const HashtagVaultDrawer: React.FC<HashtagVaultDrawerProps> = ({
    isOpen,
    onClose,
    content,
    onContentChange,
    selectedPlatforms,
}) => {
    const [searchQuery, setSearchQuery] = useState("");
    const [customVaults, setCustomVaults] = useState<HashtagVaultItem[]>(() => {
        try {
            const saved = localStorage.getItem("social_ai_hashtag_vaults");
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const [isCreatingCustom, setIsCreatingCustom] = useState(false);
    const [newVaultTitle, setNewVaultTitle] = useState("");
    const [newVaultTagsInput, setNewVaultTagsInput] = useState("");

    // Persist custom vaults to localStorage
    useEffect(() => {
        try {
            localStorage.setItem("social_ai_hashtag_vaults", JSON.stringify(customVaults));
        } catch (e) {
            console.error("Failed to save custom hashtag vaults:", e);
        }
    }, [customVaults]);

    // Close on Escape key
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Platform-tailored suggestions based on selectedPlatforms
    const getPlatformRecommendations = (): string[] => {
        const set = new Set<string>();
        if (selectedPlatforms.includes("twitter")) {
            set.add("#TechTwitter");
            set.add("#BuildInPublic");
            set.add("#DevCommunity");
        }
        if (selectedPlatforms.includes("linkedin")) {
            set.add("#Innovation");
            set.add("#Productivity");
            set.add("#Leadership");
            set.add("#FutureOfWork");
        }
        if (selectedPlatforms.includes("instagram")) {
            set.add("#CreatorEconomy");
            set.add("#ExplorePage");
            set.add("#DailyInspiration");
        }
        if (selectedPlatforms.includes("youtube")) {
            set.add("#Tutorial");
            set.add("#CodingLife");
            set.add("#FullStack");
        }
        if (set.size === 0) {
            return ["#SocialMedia", "#ContentCreator", "#Trending", "#Growth"];
        }
        return Array.from(set);
    };

    const platformRecommendations = getPlatformRecommendations();

    // Insertion helper: appends tags cleanly with proper spacing/newlines
    const handleInsertTags = (tagsToInsert: string[]) => {
        if (tagsToInsert.length === 0) return;
        const cleanTags = tagsToInsert.map((t) => (t.startsWith("#") ? t : `#${t}`)).join(" ");
        const needsLeadingNewline = content.length > 0 && !content.endsWith("\n") && !content.endsWith(" ");
        const separator = content.length === 0 ? "" : needsLeadingNewline ? "\n\n" : content.endsWith("\n") ? "" : " ";
        const updated = `${content}${separator}${cleanTags}`;
        onContentChange(updated);
        toast.success(`Inserted ${tagsToInsert.length} tag(s) into post`);
    };

    // Save a custom vault
    const handleSaveCustomVault = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedTitle = newVaultTitle.trim();
        if (!trimmedTitle) {
            toast.error("Please enter a collection name");
            return;
        }

        const parsedTags = newVaultTagsInput
            .split(/[\s,]+/)
            .map((t) => t.trim())
            .filter(Boolean)
            .map((t) => (t.startsWith("#") ? t : `#${t}`));

        if (parsedTags.length === 0) {
            toast.error("Please enter at least one hashtag");
            return;
        }

        const newVault: HashtagVaultItem = {
            id: `custom-${Date.now()}`,
            title: trimmedTitle,
            tags: parsedTags,
            category: "Custom",
            isCustom: true,
        };

        setCustomVaults((prev) => [newVault, ...prev]);
        setNewVaultTitle("");
        setNewVaultTagsInput("");
        setIsCreatingCustom(false);
        toast.success(`Saved collection: "${trimmedTitle}"`);
    };

    const handleDeleteCustomVault = (id: string, title: string) => {
        setCustomVaults((prev) => prev.filter((v) => v.id !== id));
        toast.info(`Deleted collection: "${title}"`);
    };

    // Filtered lists
    const allVaults = [...customVaults, ...PRESET_VAULTS];
    const filteredVaults = allVaults.filter((v) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
            v.title.toLowerCase().includes(q) ||
            v.tags.some((t) => t.toLowerCase().includes(q)) ||
            (v.category && v.category.toLowerCase().includes(q))
        );
    });

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                className="relative w-full max-w-2xl max-h-[88vh] bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-zinc-100 animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* DRAWER HEADER */}
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 px-4 sm:px-6 py-4 bg-slate-50/90 dark:bg-zinc-900/80 shrink-0">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 shrink-0">
                            <HashIcon className="size-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                                Hashtag Vault & Recommendations
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-zinc-400">
                                Single-click hashtag insertion & tailored platform recommendations
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        title="Close (Esc)"
                    >
                        <XIcon className="size-5" />
                    </button>
                </div>

                {/* SEARCH & ACTION BAR */}
                <div className="p-4 sm:px-6 border-b border-slate-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                    <div className="relative flex-1">
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search presets, tags, or categories..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-purple-500"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsCreatingCustom((prev) => !prev)}
                        className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
                    >
                        <PlusIcon className="size-3.5" />
                        <span>{isCreatingCustom ? "Cancel" : "New Collection"}</span>
                    </button>
                </div>

                {/* CREATE NEW CUSTOM COLLECTION FORM */}
                {isCreatingCustom && (
                    <form
                        onSubmit={handleSaveCustomVault}
                        className="p-4 sm:px-6 bg-purple-50/60 dark:bg-purple-950/20 border-b border-purple-200 dark:border-purple-900/40 space-y-3 shrink-0 animate-in slide-in-from-top-2 duration-150"
                    >
                        <div className="flex items-center gap-2">
                            <FolderPlusIcon className="size-4 text-purple-600 dark:text-purple-400 shrink-0" />
                            <h4 className="text-xs font-bold text-purple-950 dark:text-purple-200">
                                Create Saved Collection
                            </h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                                type="text"
                                placeholder="Collection Name (e.g. Weekly SaaS Tips)"
                                value={newVaultTitle}
                                onChange={(e) => setNewVaultTitle(e.target.value)}
                                className="px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500"
                                required
                            />
                            <input
                                type="text"
                                placeholder="Hashtags (space or comma separated, e.g. #SaaS #Growth)"
                                value={newVaultTagsInput}
                                onChange={(e) => setNewVaultTagsInput(e.target.value)}
                                className="px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-white outline-none focus:border-purple-500"
                                required
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setIsCreatingCustom(false)}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-200/50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                            >
                                Save Vault
                            </button>
                        </div>
                    </form>
                )}

                {/* MODAL BODY */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                    {/* Platform-Tailored Recommendations Section */}
                    {platformRecommendations.length > 0 && !searchQuery && (
                        <div className="p-4 rounded-2xl bg-linear-to-r from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30 border border-purple-200/80 dark:border-purple-800/40 space-y-2.5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                    <SparklesIcon className="size-4 text-purple-600 dark:text-purple-400" />
                                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                                        Tailored for {selectedPlatforms.length > 0 ? selectedPlatforms.map(p => p.toUpperCase()).join(" / ") : "Social Feeds"}
                                    </h4>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleInsertTags(platformRecommendations)}
                                    className="text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:underline cursor-pointer flex items-center gap-1"
                                >
                                    <span>Insert All</span>
                                    <CheckIcon className="size-3" />
                                </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {platformRecommendations.map((tag) => (
                                    <button
                                        key={`rec-${tag}`}
                                        type="button"
                                        onClick={() => handleInsertTags([tag])}
                                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-purple-200 dark:border-purple-800/60 hover:bg-purple-100/60 dark:hover:bg-purple-900/40 text-xs font-mono font-medium text-purple-900 dark:text-purple-200 transition-colors cursor-pointer shadow-2xs"
                                        title={`Click to insert ${tag}`}
                                    >
                                        {tag}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Vault Collections List */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                                {searchQuery ? "Search Results" : "Saved Collections & Presets"}
                            </h4>
                            <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                                {filteredVaults.length} collection(s)
                            </span>
                        </div>

                        {filteredVaults.length === 0 ? (
                            <div className="text-center py-10 text-xs text-slate-400 dark:text-zinc-500">
                                No hashtag collections matched &quot;{searchQuery}&quot;
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                {filteredVaults.map((vault) => (
                                    <div
                                        key={vault.id}
                                        className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 flex flex-col justify-between gap-3 hover:border-purple-300 dark:hover:border-purple-800/60 transition-colors"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-1.5">
                                                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                                                        {vault.title}
                                                    </h5>
                                                    {vault.isCustom && (
                                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                                                            Custom
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-0.5">
                                                    {vault.tags.length} hashtags
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                {vault.isCustom && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteCustomVault(vault.id, vault.title)}
                                                        className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                                        title="Delete custom collection"
                                                    >
                                                        <Trash2Icon className="size-3.5" />
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => handleInsertTags(vault.tags)}
                                                    className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-zinc-800 hover:bg-purple-600 hover:text-white text-slate-700 dark:text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer"
                                                    title="Insert all hashtags in collection"
                                                >
                                                    Insert All
                                                </button>
                                            </div>
                                        </div>

                                        {/* Individual Tags */}
                                        <div className="flex flex-wrap gap-1">
                                            {vault.tags.map((tag) => (
                                                <button
                                                    key={`${vault.id}-${tag}`}
                                                    type="button"
                                                    onClick={() => handleInsertTags([tag])}
                                                    className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 hover:bg-purple-100 dark:hover:bg-purple-950 border border-slate-200/80 dark:border-zinc-700 text-[11px] font-mono text-slate-700 dark:text-zinc-300 hover:text-purple-700 dark:hover:text-purple-300 transition-colors cursor-pointer"
                                                    title={`Click to insert ${tag}`}
                                                >
                                                    {tag}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* MODAL FOOTER */}
                <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 px-4 sm:px-6 py-3 bg-slate-50/80 dark:bg-zinc-900/60 shrink-0">
                    <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                        Tip: Click any single tag to insert it, or click &quot;Insert All&quot;.
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 text-white font-semibold text-xs transition-all shadow-xs cursor-pointer"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HashtagVaultDrawer;
