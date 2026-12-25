import { useState } from "react";
import { ArrowLeft, ArrowRight, Megaphone, MessageCircleHeart, Palette, Share2 } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "../../api/axios";
import { useAppData, type CreatorProfile } from "../../context/AppDataContext";
import { useAuth } from "../../context/AuthContext";
import Button from "../ui/Button";
import { ChannelChoice, Choice, Group, TextField } from "./Fields";
import { GOALS, ROLES, TONES, WEEKLY_GOALS } from "./questions";

const STEPS = [
    { title: "What do you make?", icon: Palette, color: "bg-pop-sun" },
    { title: "Who is it for?", icon: Megaphone, color: "bg-pop-sky" },
    { title: "How do you sound?", icon: MessageCircleHeart, color: "bg-pop-pink" },
    { title: "Where and how often?", icon: Share2, color: "bg-pop-mint" },
];

/** Asked once, right after a new account is made. The answers become context for every AI request. */
export default function Onboarding() {
    const { user } = useAuth();
    const { saveProfile, skipQuestions } = useAppData();
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState<CreatorProfile>({ weeklyGoal: 3 });
    const [saving, setSaving] = useState<"save" | "skip" | null>(null);
    const set = (changes: CreatorProfile) => setAnswers((current) => ({ ...current, ...changes }));
    const { title, icon: Icon, color } = STEPS[step];
    const last = step === STEPS.length - 1;

    const finish = async (kind: "save" | "skip") => {
        setSaving(kind);
        try {
            await (kind === "save" ? saveProfile(answers) : skipQuestions());
        } catch (error) {
            toast.error(errorMessage(error, "Your answers could not be saved. Please try again."));
            setSaving(null);
        }
    };

    return (
        <main className="flex h-full overflow-y-auto p-3 sm:p-6">
            <div className="m-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border-2 border-outline bg-surface md:grid-cols-[19rem_1fr]">
                <div className={`flex items-center justify-between gap-4 border-b-2 border-outline p-6 text-night transition-colors duration-300 md:flex-col md:items-start md:border-b-0 md:border-r-2 md:p-8 ${color}`}>
                    <p className="font-sans text-lg font-semibold">Hi {user?.name?.split(" ")[0]}!<span className="hidden md:inline"><br />Four quick questions, and the AI writes like you.</span></p>
                    <span key={step} className="panel-in relative flex size-16 shrink-0 items-center justify-center md:size-40 md:self-center" aria-hidden="true">
                        <span className="absolute inset-0 rotate-6 rounded-3xl border-2 border-night bg-white/60" />
                        <span className="absolute inset-0 -rotate-3 rounded-3xl border-2 border-night bg-white" />
                        <Icon className="relative size-8 md:size-20" strokeWidth={1.6} />
                    </span>
                    <ol className="hidden gap-2 md:flex" aria-label={`Question ${step + 1} of ${STEPS.length}`}>
                        {STEPS.map((item, index) => <li key={item.title} className={`h-2.5 rounded-full border-2 border-night transition-all ${index === step ? "w-9 bg-night" : index < step ? "w-2.5 bg-night" : "w-2.5"}`} />)}
                    </ol>
                </div>

                <form
                    className="flex min-h-[27rem] flex-col p-6 sm:p-8"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (last) void finish("save");
                        else setStep(step + 1);
                    }}
                >
                    <h1 className="mb-6 font-sans text-3xl font-semibold tracking-tight">{title}</h1>
                    <div key={step} className="panel-in flex-1">
                        {step === 0 && (
                            <Group>
                                <Choice single label="I am a" options={ROLES} value={answers.role ? [answers.role] : []} onChange={([role]) => set({ role: role ?? "" })} />
                                <TextField label="I post about" value={answers.niche ?? ""} onChange={(niche) => set({ niche })} maxLength={160} placeholder="Sourdough baking for beginners" />
                            </Group>
                        )}
                        {step === 1 && (
                            <Group>
                                <TextField label="I want to reach" value={answers.audience ?? ""} onChange={(audience) => set({ audience })} maxLength={200} placeholder="Busy people who want to bake at home" autoFocus />
                                <Choice label="I want to" options={GOALS} value={answers.goals ?? []} onChange={(goals) => set({ goals })} color="bg-pop-sky" />
                            </Group>
                        )}
                        {step === 2 && (
                            <Group>
                                <Choice label="My voice is" options={TONES} value={answers.tones ?? []} onChange={(tones) => set({ tones })} color="bg-pop-pink" />
                                <TextField label="Words or topics to avoid" value={answers.avoid ?? ""} onChange={(avoid) => set({ avoid })} maxLength={200} placeholder="Optional" />
                                <TextField label="Language of my posts" value={answers.language ?? ""} onChange={(language) => set({ language })} maxLength={40} placeholder="English" />
                            </Group>
                        )}
                        {step === 3 && (
                            <Group>
                                <ChannelChoice label="I post on" value={answers.platforms ?? []} onChange={(platforms) => set({ platforms })} />
                                <Choice single label="Posts per week" options={WEEKLY_GOALS.map(String)} value={answers.weeklyGoal ? [String(answers.weeklyGoal)] : []} onChange={([goal]) => set({ weeklyGoal: goal ? Number(goal) : undefined })} color="bg-pop-mint" />
                            </Group>
                        )}
                    </div>
                    <div className="mt-8 flex items-center gap-2.5">
                        {step > 0 && <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" aria-hidden="true" />Back</Button>}
                        <Button variant="ghost" className="text-muted" loading={saving === "skip"} disabled={saving !== null} onClick={() => finish("skip")}>Skip for now</Button>
                        <Button type="submit" variant="primary" className="ml-auto" loading={saving === "save"} disabled={saving !== null}>{last ? "Open my workspace" : "Next"}<ArrowRight className="size-4" aria-hidden="true" /></Button>
                    </div>
                </form>
            </div>
        </main>
    );
}
