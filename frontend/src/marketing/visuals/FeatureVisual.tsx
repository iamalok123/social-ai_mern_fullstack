import type { FeatureSlug } from "../content/types";
import Scene from "../ui/Scene";
import IdeasBoard from "./IdeasBoard";
import PreviewPair from "./PreviewPair";
import PromptToPost from "./PromptToPost";
import WeekCalendar from "./WeekCalendar";

const VISUALS = { ideas: IdeasBoard, create: PromptToPost, previews: PreviewPair, publish: WeekCalendar };

/** Decorative: the text beside it says the same thing. */
export default function FeatureVisual({ slug }: { slug: FeatureSlug }) {
    const Visual = VISUALS[slug];
    return <Scene decorative className="flex min-h-80 w-full items-center justify-center text-night"><Visual /></Scene>;
}
