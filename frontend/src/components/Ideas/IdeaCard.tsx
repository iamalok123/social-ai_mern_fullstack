import type { DragEvent, MouseEvent } from "react";
import { EllipsisIcon, PencilIcon, SendIcon, Trash2Icon, Wand2Icon } from "lucide-react";
import Button from "../ui/Button";
import { ICON_BUTTON, MENU, MENU_ITEM } from "../ui/styles";
import type { Idea } from "./types/idea";

interface IdeaCardProps {
    idea: Idea;
    columnId: string;
    isMenuOpen: boolean;
    isBeingDragged: boolean;
    isDragOverTarget?: boolean;
    onDragStart: (e: DragEvent, ideaId: string) => void;
    onDragOverCard?: (e: DragEvent, ideaId: string) => void;
    onDropOnCard?: (e: DragEvent, columnId: string, ideaId: string) => void;
    onCardClick: () => void;
    onToggleMenu: (e: MouseEvent) => void;
    onEditIdea: () => void;
    onSendToAIComposer: (idea: Idea) => void;
    onSendToScheduler: (idea: Idea) => void;
    onDeleteIdea: (columnId: string, ideaId: string) => void;
}

const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();

export const IdeaCard = ({ idea, columnId, isMenuOpen, isBeingDragged, isDragOverTarget = false, onDragStart, onDragOverCard, onDropOnCard, onCardClick, onToggleMenu, onEditIdea, onSendToAIComposer, onSendToScheduler, onDeleteIdea }: IdeaCardProps) => (
    <article
        draggable
        onDragStart={(event) => onDragStart(event, idea.id)}
        onDragOver={(event) => {
            if (!onDragOverCard) return;
            event.preventDefault();
            event.stopPropagation();
            onDragOverCard(event, idea.id);
        }}
        onDrop={(event) => {
            if (!onDropOnCard) return;
            event.preventDefault();
            event.stopPropagation();
            onDropOnCard(event, columnId, idea.id);
        }}
        onClick={onCardClick}
        className={`relative cursor-grab rounded-xl border-2 bg-surface p-3.5 transition-shadow hover:shadow-md active:cursor-grabbing ${isDragOverTarget ? "border-outline" : "border-line"} ${isBeingDragged ? "opacity-40" : ""}`}
    >
        <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug">
                <button type="button" onClick={(event) => { stop(event); onCardClick(); }} className="break-words text-left">{idea.title}</button>
            </h3>
            <div className="relative -mr-1.5 -mt-1.5" onClick={stop}>
                <button type="button" onClick={onToggleMenu} aria-label={`More for ${idea.title}`} aria-expanded={isMenuOpen} className={ICON_BUTTON}><EllipsisIcon className="size-5" /></button>
                {isMenuOpen && (
                    <div className={`${MENU} right-0 top-full`}>
                        <button type="button" className={MENU_ITEM} onClick={onEditIdea}><PencilIcon className="size-4" />Edit</button>
                        <button type="button" className={MENU_ITEM} onClick={() => onSendToAIComposer(idea)}><Wand2Icon className="size-4" />Write with AI</button>
                        <button type="button" className={`${MENU_ITEM} text-accent`} onClick={() => onDeleteIdea(columnId, idea.id)}><Trash2Icon className="size-4" />Delete</button>
                    </div>
                )}
            </div>
        </div>
        {idea.description && <p className="mt-1 line-clamp-3 break-words text-[15px] text-muted">{idea.description}</p>}
        {idea.images && idea.images.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-1.5">
                {idea.images.slice(0, 3).map((image) => <img key={image} src={image} alt="" loading="lazy" className="h-16 w-full rounded-lg object-cover" />)}
            </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5" onClick={stop}>
            {idea.tags?.map((tag) => <span key={tag} className="rounded-full bg-ink/8 px-2.5 py-0.5 text-sm font-medium">{tag}</span>)}
            <Button size="sm" className="ml-auto" onClick={() => onSendToScheduler(idea)}><SendIcon className="size-3.5" />Post it</Button>
        </div>
    </article>
);

export default IdeaCard;
