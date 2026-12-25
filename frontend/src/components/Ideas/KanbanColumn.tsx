import React from "react";
import { PlusIcon } from "lucide-react";
import type { Column, Idea } from "./types/idea";
import { COLUMN_CONFIG } from "./types/constants";
import { IdeaCard } from "./IdeaCard";
import { ICON_BUTTON } from "../ui/styles";

interface KanbanColumnProps {
    column: Column;
    dragOverColumnId: string | null;
    draggedIdeaId: string | null;
    dragOverIdeaId?: string | null;
    activeDropdownCardId: string | null;
    onDragOver: (e: React.DragEvent, columnId: string) => void;
    onDragOverCard?: (e: React.DragEvent, ideaId: string) => void;
    onDragLeave: (columnId: string) => void;
    onDrop: (e: React.DragEvent, columnId: string, targetIdeaId?: string) => void;
    onDragStart: (e: React.DragEvent, ideaId: string) => void;
    onOpenCreateModal: (columnId: string) => void;
    onOpenEditModal: (idea: Idea, columnId: string) => void;
    onToggleDropdown: (cardId: string | null) => void;
    onSendToAIComposer: (idea: Idea) => void;
    onSendToScheduler: (idea: Idea) => void;
    onDeleteIdea: (columnId: string, ideaId: string) => void;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
    column,
    dragOverColumnId,
    draggedIdeaId,
    dragOverIdeaId,
    activeDropdownCardId,
    onDragOver,
    onDragOverCard,
    onDragLeave,
    onDrop,
    onDragStart,
    onOpenCreateModal,
    onOpenEditModal,
    onToggleDropdown,
    onSendToAIComposer,
    onSendToScheduler,
    onDeleteIdea,
}) => {
    const meta = COLUMN_CONFIG[column.id] || COLUMN_CONFIG.backlog;
    const ColumnIcon = meta.icon;
    const isDragOver = dragOverColumnId === column.id && !dragOverIdeaId;

    return (
        <div
            onDragOver={(e) => onDragOver(e, column.id)}
            onDragLeave={() => onDragLeave(column.id)}
            onDrop={(e) => onDrop(e, column.id)}
            className={`flex min-w-65 flex-1 flex-col rounded-2xl border-2 p-3 transition-colors ${isDragOver ? "border-outline bg-pop-sun/25" : "border-transparent bg-ink/4"}`}
        >
            <div className="mb-3 flex items-center gap-2.5 px-1">
                <span className={`flex size-8 items-center justify-center rounded-lg text-night ${meta.color}`}><ColumnIcon className="size-4" /></span>
                <h2 className="font-sans text-lg font-semibold">{column.title}</h2>
                <span className="text-[15px] text-muted">{column.ideas.length}</span>
                <button type="button" onClick={() => onOpenCreateModal(column.id)} aria-label={`Add an idea to ${column.title}`} title="Add an idea" className={`${ICON_BUTTON} ml-auto`}><PlusIcon className="size-5" /></button>
            </div>

            {/* Cards Container */}
            <div className="flex min-h-48 flex-1 flex-col gap-3">
                {column.ideas.map((idea) => {
                    const isMenuOpen = activeDropdownCardId === idea.id;

                    return (
                        <IdeaCard
                            key={idea.id}
                            idea={idea}
                            columnId={column.id}
                            isMenuOpen={isMenuOpen}
                            isBeingDragged={draggedIdeaId === idea.id}
                            isDragOverTarget={dragOverIdeaId === idea.id}
                            onDragStart={onDragStart}
                            onDragOverCard={onDragOverCard}
                            onDropOnCard={(e, colId, targetIdeaId) => onDrop(e, colId, targetIdeaId)}
                            onCardClick={() => onOpenEditModal(idea, column.id)}
                            onToggleMenu={(e) => {
                                e.stopPropagation();
                                onToggleDropdown(isMenuOpen ? null : idea.id);
                            }}
                            onEditIdea={() => {
                                onToggleDropdown(null);
                                onOpenEditModal(idea, column.id);
                            }}
                            onSendToAIComposer={onSendToAIComposer}
                            onSendToScheduler={onSendToScheduler}
                            onDeleteIdea={onDeleteIdea}
                        />
                    );
                })}

                {column.ideas.length === 0 && (
                    <button type="button" onClick={() => onOpenCreateModal(column.id)} className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line p-6 text-[15px] font-semibold text-muted hover:border-outline hover:text-ink">
                        <PlusIcon className="size-5" aria-hidden="true" />Add an idea
                    </button>
                )}
            </div>
        </div>
    );
};

export default KanbanColumn;
