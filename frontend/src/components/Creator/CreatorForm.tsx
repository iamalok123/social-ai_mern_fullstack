import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "../../api/axios";
import { useAppData, type CreatorProfile } from "../../context/AppDataContext";
import Button from "../ui/Button";
import { ChannelChoice, Choice, Group, TextField } from "./Fields";
import { GOALS, ROLES, TONES, WEEKLY_GOALS } from "./questions";

/** Keeps answers that are not among the offered ones, for example from an earlier version */
const withOwn = (options: string[], value: string[] = []) => [...options, ...value.filter((item) => !options.includes(item))];

export default function CreatorForm({ initial }: { initial: CreatorProfile }) {
    const { saveProfile } = useAppData();
    const [answers, setAnswers] = useState(initial);
    const [saving, setSaving] = useState(false);
    const set = (changes: CreatorProfile) => setAnswers((current) => ({ ...current, ...changes }));

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        try {
            await saveProfile(answers);
            toast.success("Saved. The AI uses this from now on.");
        } catch (error) {
            toast.error(errorMessage(error, "Your answers could not be saved. Please try again."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={save}>
            <Group>
                <Choice single label="I am a" options={withOwn(ROLES, answers.role ? [answers.role] : [])} value={answers.role ? [answers.role] : []} onChange={([role]) => set({ role: role ?? "" })} />
                <div className="grid gap-6 lg:grid-cols-2">
                    <TextField label="I post about" value={answers.niche ?? ""} onChange={(niche) => set({ niche })} maxLength={160} placeholder="Sourdough baking for beginners" />
                    <TextField label="I want to reach" value={answers.audience ?? ""} onChange={(audience) => set({ audience })} maxLength={200} placeholder="Busy people who want to bake at home" />
                </div>
                <Choice label="I want to" options={withOwn(GOALS, answers.goals)} value={answers.goals ?? []} onChange={(goals) => set({ goals })} color="bg-pop-sky" />
                <Choice label="My voice is" options={withOwn(TONES, answers.tones)} value={answers.tones ?? []} onChange={(tones) => set({ tones })} color="bg-pop-pink" />
                <TextField label="Anything else the AI should know" value={answers.about ?? ""} onChange={(about) => set({ about })} maxLength={600} rows={3} placeholder="What you offer, your story, phrases you like" />
                <div className="grid gap-6 lg:grid-cols-2">
                    <TextField label="Words or topics to avoid" value={answers.avoid ?? ""} onChange={(avoid) => set({ avoid })} maxLength={200} />
                    <TextField label="Language of my posts" value={answers.language ?? ""} onChange={(language) => set({ language })} maxLength={40} placeholder="English" />
                </div>
                <ChannelChoice label="I post on" value={answers.platforms ?? []} onChange={(platforms) => set({ platforms })} />
                <div id="goal"><Choice single label="Posts per week" options={withOwn(WEEKLY_GOALS.map(String), answers.weeklyGoal ? [String(answers.weeklyGoal)] : [])} value={answers.weeklyGoal ? [String(answers.weeklyGoal)] : []} onChange={([goal]) => set({ weeklyGoal: goal ? Number(goal) : undefined })} color="bg-pop-mint" /></div>
                <Button type="submit" variant="primary" loading={saving}>Save answers</Button>
            </Group>
        </form>
    );
}
