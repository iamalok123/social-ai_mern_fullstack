import { useState } from "react";
import { Lightbulb, Sparkles, SquarePen } from "lucide-react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../api/axios";
import { useComposer } from "../context/ComposerContext";
import { CREATE_TABS } from "../components/Shell/nav";
import { TEMPLATE_GROUPS, TEMPLATES, type PostTemplate, type TemplateGroup } from "../components/Creator/templates";
import { TextField } from "../components/Creator/Fields";
import Button from "../components/ui/Button";
import Dialog from "../components/ui/Dialog";
import PageHeader, { PageBody } from "../components/ui/PageHeader";
import { LinkTabs, Segmented } from "../components/ui/Tabs";
import { PANEL } from "../components/ui/styles";

const COLORS: Record<TemplateGroup, string> = {
    Teach: "bg-pop-sky",
    "Tell a story": "bg-pop-sun",
    "Start a conversation": "bg-pop-mint",
    Sell: "bg-pop-pink",
};

export default function Templates() {
    const openComposer = useComposer();
    const [group, setGroup] = useState<TemplateGroup | "All">("All");
    const [filling, setFilling] = useState<PostTemplate | null>(null);
    const [topic, setTopic] = useState("");
    const [writing, setWriting] = useState(false);

    const write = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!filling) return;
        setWriting(true);
        try {
            const { data } = await api.post(API_PATHS.AI.TEMPLATE, { template: filling.text, topic });
            setFilling(null);
            setTopic("");
            openComposer({ content: data.content });
        } catch (error) {
            toast.error(errorMessage(error, "The AI couldn't write this right now. Please try again."));
        } finally {
            setWriting(false);
        }
    };

    return (
        <>
            <PageHeader
                icon={Lightbulb}
                color="bg-pop-violet"
                title="Create"
                actions={<Button variant="primary" className="max-sm:hidden" onClick={() => openComposer()}>New post</Button>}
                tabs={<LinkTabs label="Create" links={CREATE_TABS} />}
            />
            <PageBody>
                <div className="mb-5 max-w-full overflow-x-auto"><div className="w-max"><Segmented label="Kind of post" value={group} onChange={setGroup} options={(["All", ...TEMPLATE_GROUPS] as const).map((id) => ({ id, label: id }))} /></div></div>
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {TEMPLATES.filter((template) => group === "All" || template.group === group).map((template) => (
                        <li key={template.title} className={`${PANEL} flex flex-col overflow-hidden`}>
                            <h2 className={`px-4 py-3 font-sans text-lg font-semibold text-night ${COLORS[template.group]}`}>{template.title}</h2>
                            <div className="flex-1 px-4 py-3.5"><p className="line-clamp-7 whitespace-pre-line text-[15px] leading-relaxed">{template.text}</p></div>
                            <div className="flex flex-wrap gap-2 px-4 pb-4">
                                <Button size="sm" onClick={() => setFilling(template)}><Sparkles className="size-3.5" aria-hidden="true" />Write with AI</Button>
                                <Button size="sm" variant="ghost" onClick={() => openComposer({ content: template.text })}><SquarePen className="size-3.5" aria-hidden="true" />Fill in myself</Button>
                            </div>
                        </li>
                    ))}
                </ul>
            </PageBody>
            {filling && (
                <Dialog title={filling.title} onClose={() => !writing && setFilling(null)}>
                    <form onSubmit={write} className="space-y-5 p-5">
                        <TextField autoFocus label="What is the post about?" value={topic} onChange={setTopic} maxLength={300} placeholder="Leave empty to let the AI choose from your topics" />
                        <div className="flex justify-end"><Button type="submit" variant="primary" loading={writing}>Write the post</Button></div>
                    </form>
                </Dialog>
            )}
        </>
    );
}
