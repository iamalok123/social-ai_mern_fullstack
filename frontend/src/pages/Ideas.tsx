import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LightbulbIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import {
    KanbanBoard,
    AiBrainstormModal,
    IdeaDialogModal,
    INITIAL_COLUMNS,
    LOCAL_STORAGE_KEY,
} from "../components/Ideas";
import type { Idea, Column } from "../components/Ideas";
import { api, API_PATHS, errorMessage } from "../api/axios";
import { CREATE_TABS } from "../components/Shell/nav";
import Button from "../components/ui/Button";
import PageHeader, { PageBody } from "../components/ui/PageHeader";
import { LinkTabs } from "../components/ui/Tabs";
import { useComposer } from "../context/ComposerContext";

export type { Idea, Column };
export { IdeaDialogModal };

/** Ideas from the server have a database id; new ones have a temporary one */
const isSaved = (id: string): boolean => /^[0-9a-f]{24}$/i.test(id);

export default function Ideas() {
    const navigate = useNavigate();
    const location = useLocation();
    const openComposer = useComposer();
    const { user } = useAuth();
    const userId = user?._id || user?.id;
    const storageKey = `social_ai_ideas_${userId || 'guest'}`;

    // Load initial state from LocalStorage or default mock data
    const [columns, setColumns] = useState<Column[]>(() => {
        try {
            const currentUserId = user?._id || user?.id;
            const key = `social_ai_ideas_${currentUserId || 'guest'}`;
            const saved = localStorage.getItem(key) || localStorage.getItem(LOCAL_STORAGE_KEY);
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.error("Failed to load ideas from local storage", e);
        }
        return INITIAL_COLUMNS;
    });

    // When active user changes, reload corresponding user-scoped ideas from storage
    useEffect(() => {
        if (!userId) return;
        try {
            const saved = localStorage.getItem(storageKey);
            if (saved) {
                setColumns(JSON.parse(saved));
            }
        } catch (e) {
            console.error("Failed to load user ideas from storage", e);
        }
    }, [userId, storageKey]);

    // Fetch user ideas from backend on mount or user switch
    useEffect(() => {
        const fetchBackendIdeas = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) return;

                const { data } = await api.get(API_PATHS.IDEAS.GET_ALL);
                if (Array.isArray(data)) {
                    const mappedIdeas: Idea[] = data.map((item: any) => ({
                        id: item._id || item.id,
                        title: item.title,
                        description: item.description || "",
                        columnId: item.columnId || "backlog",
                        images: item.images || [],
                        tags: item.tags || [],
                        createdAt: item.createdAt,
                    }));

                    setColumns((prevCols) =>
                        prevCols.map((col) => ({
                            ...col,
                            ideas: mappedIdeas.filter((i) => i.columnId === col.id),
                        }))
                    );
                }
            } catch (e: any) {
                if (e?.response?.status !== 401) {
                    toast.error("Your ideas didn't load. This may be an older copy from this device.");
                }
            }
        };

        fetchBackendIdeas();
    }, [userId]);

    // Save to user-scoped LocalStorage whenever columns state updates
    useEffect(() => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(columns));
        } catch (e) {
            console.error("Failed to persist ideas", e);
        }
    }, [columns, storageKey]);

    // Active Modal state for Create / Edit
    const [activeModal, setActiveModal] = useState<{
        open: boolean;
        idea?: Idea;
        columnId?: string;
    }>({ open: false });

    // "Idea" in the New menu leads here with a fresh card open
    useEffect(() => {
        if (!location.state?.newIdea) return;
        setActiveModal({ open: true, columnId: "backlog" });
        navigate(location.pathname, { replace: true });
    }, [location, navigate]);

    // AI Generation Popover Modal State
    const [aiPopoverOpen, setAiPopoverOpen] = useState(false);

    // Active Dropdown Menu state per card
    const [activeDropdownCardId, setActiveDropdownCardId] = useState<string | null>(null);

    // Drag and Drop State
    const [draggedIdeaId, setDraggedIdeaId] = useState<string | null>(null);
    const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
    const [dragOverIdeaId, setDragOverIdeaId] = useState<string | null>(null);

    // Close dropdown menu on outer click
    useEffect(() => {
        const handleGlobalClick = () => setActiveDropdownCardId(null);
        window.addEventListener("click", handleGlobalClick);
        return () => window.removeEventListener("click", handleGlobalClick);
    }, []);

    // Handlers
    /** Returns false when the server did not save it, so that the window can stay open */
    const handleSaveIdea = async (savedIdea: Idea): Promise<boolean> => {
        const body = {
            title: savedIdea.title,
            description: savedIdea.description,
            columnId: savedIdea.columnId,
            images: savedIdea.images,
            tags: savedIdea.tags,
        };
        let finalIdea = savedIdea;
        try {
            const { data } = isSaved(savedIdea.id)
                ? await api.put(API_PATHS.IDEAS.UPDATE(savedIdea.id), body)
                : await api.post(API_PATHS.IDEAS.CREATE, body);
            finalIdea = { ...savedIdea, id: data._id || data.id };
        } catch (error) {
            toast.error(errorMessage(error, "The idea could not be saved. Please try again."));
            return false;
        }

        setColumns((prevCols) => {
            const cleanedCols = prevCols.map((col) => ({
                ...col,
                ideas: col.ideas.filter((i) => i.id !== savedIdea.id && i.id !== finalIdea.id),
            }));

            return cleanedCols.map((col) => {
                if (col.id === finalIdea.columnId) {
                    return {
                        ...col,
                        ideas: [finalIdea, ...col.ideas],
                    };
                }
                return col;
            });
        });

        toast.success("Idea saved.");
        setActiveModal({ open: false });
        return true;
    };

    const handleDeleteIdea = async (columnId: string, ideaId: string) => {
        if (isSaved(ideaId)) {
            try {
                await api.delete(API_PATHS.IDEAS.DELETE(ideaId));
            } catch (error) {
                toast.error(errorMessage(error, "The idea could not be deleted. Please try again."));
                return;
            }
        }

        setColumns((prevCols) =>
            prevCols.map((col) =>
                col.id === columnId
                    ? { ...col, ideas: col.ideas.filter((i) => i.id !== ideaId) }
                    : col
            )
        );
        toast.info("Idea removed");
        setActiveDropdownCardId(null);
    };

    // Drag & Drop handlers
    const handleDragStart = (e: React.DragEvent, ideaId: string) => {
        e.dataTransfer.setData("text/plain", ideaId);
        setDraggedIdeaId(ideaId);
    };

    const handleDragOver = (e: React.DragEvent, columnId: string) => {
        e.preventDefault();
        if (dragOverColumnId !== columnId) {
            setDragOverColumnId(columnId);
        }
    };

    const handleDragOverCard = (e: React.DragEvent, ideaId: string) => {
        e.preventDefault();
        if (dragOverIdeaId !== ideaId) {
            setDragOverIdeaId(ideaId);
        }
    };

    const handleDragLeave = (columnId: string) => {
        if (dragOverColumnId === columnId) {
            setDragOverColumnId(null);
        }
        setDragOverIdeaId(null);
    };

    const handleDrop = async (e: React.DragEvent, targetColumnId: string, targetIdeaId?: string) => {
        e.preventDefault();
        const ideaId = e.dataTransfer.getData("text/plain") || draggedIdeaId;
        setDragOverColumnId(null);
        setDraggedIdeaId(null);
        setDragOverIdeaId(null);

        if (!ideaId) return;

        // Try API update if valid mongo ID
        const token = localStorage.getItem("token");
        if (token && /^[0-9a-fA-F]{24}$/.test(ideaId)) {
            try {
                await api.put(API_PATHS.IDEAS.UPDATE(ideaId), { columnId: targetColumnId });
            } catch (e) {
                console.warn("API drag-drop update error", e);
            }
        }

        setColumns((prevCols) => {
            let foundIdea: Idea | undefined;

            for (const col of prevCols) {
                const match = col.ideas.find((i) => i.id === ideaId);
                if (match) {
                    foundIdea = { ...match, columnId: targetColumnId };
                    break;
                }
            }

            if (!foundIdea) return prevCols;

            return prevCols.map((col) => {
                const filteredIdeas = col.ideas.filter((i) => i.id !== ideaId);

                if (col.id === targetColumnId) {
                    if (targetIdeaId && targetIdeaId !== ideaId) {
                        const targetIndex = filteredIdeas.findIndex((i) => i.id === targetIdeaId);
                        if (targetIndex !== -1) {
                            const newIdeas = [...filteredIdeas];
                            newIdeas.splice(targetIndex, 0, foundIdea!);
                            return { ...col, ideas: newIdeas };
                        }
                    }
                    return { ...col, ideas: [foundIdea!, ...filteredIdeas] };
                }

                return { ...col, ideas: filteredIdeas };
            });
        });
    };

    // Navigation actions
    const handleSendToAIComposer = (idea: Idea) => {
        setActiveDropdownCardId(null);
        navigate("/ai-composer", {
            state: {
                prompt: idea.description ? `${idea.title}\n\n${idea.description}` : idea.title,
                title: idea.title,
                images: idea.images || [],
                tags: idea.tags || [],
            },
        });
    };

    const handleSendToScheduler = (idea: Idea) => {
        setActiveDropdownCardId(null);
        openComposer({
            content: idea.description ? `${idea.title}\n\n${idea.description}` : idea.title,
            mediaUrls: idea.images || [],
            tags: (idea.tags || []).slice(0, 5),
        });
    };

    return (
        <>
            <PageHeader
                icon={LightbulbIcon}
                color="bg-pop-violet"
                title="Create"
                actions={
                    <>
                        <Button onClick={() => setAiPopoverOpen(true)}><SparklesIcon className="size-4" aria-hidden="true" />Ideas from AI</Button>
                        <Button variant="primary" onClick={() => setActiveModal({ open: true, columnId: columns[0]?.id || "backlog" })}>New idea</Button>
                    </>
                }
                tabs={<LinkTabs label="Create" links={CREATE_TABS} />}
            />
            <PageBody className="flex flex-col">
            {/* --- Kanban Board Columns Grid --- */}
            <KanbanBoard
                columns={columns}
                dragOverColumnId={dragOverColumnId}
                draggedIdeaId={draggedIdeaId}
                dragOverIdeaId={dragOverIdeaId}
                activeDropdownCardId={activeDropdownCardId}
                onDragOver={handleDragOver}
                onDragOverCard={handleDragOverCard}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onDragStart={handleDragStart}
                onOpenCreateModal={(columnId) => setActiveModal({ open: true, columnId })}
                onOpenEditModal={(idea, columnId) => setActiveModal({ open: true, idea, columnId })}
                onToggleDropdown={setActiveDropdownCardId}
                onSendToAIComposer={handleSendToAIComposer}
                onSendToScheduler={handleSendToScheduler}
                onDeleteIdea={handleDeleteIdea}
            />

            </PageBody>

            {/* --- AI Generation Popover Modal --- */}
            {aiPopoverOpen && (
                <AiBrainstormModal
                    onClose={() => setAiPopoverOpen(false)}
                    onSave={handleSaveIdea}
                    onEdit={(idea) => {
                        setAiPopoverOpen(false);
                        setActiveModal({ open: true, idea, columnId: idea.columnId });
                    }}
                />
            )}

            {/* --- Idea Edit / Create Modal Dialog --- */}
            {activeModal.open && (
                <IdeaDialogModal
                    idea={activeModal.idea}
                    columns={columns}
                    defaultColumnId={activeModal.columnId || columns[0].id}
                    onClose={() => setActiveModal({ open: false })}
                    onSave={handleSaveIdea}
                />
            )}
        </>
    );
}
