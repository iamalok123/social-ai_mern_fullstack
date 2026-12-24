import type { FeatureSlug } from "../content/types";
import IdeasBoard from "./IdeasBoard";
import PreviewPair from "./PreviewPair";
import PromptToPost from "./PromptToPost";
import WeekCalendar from "./WeekCalendar";

const VISUALS = { ideas: IdeasBoard, create: PromptToPost, previews: PreviewPair, publish: WeekCalendar };

/** Decorative: the text beside it says the same thing. */
export default function FeatureVisual({ slug }: { slug: FeatureSlug }) {
    const Visual = VISUALS[slug];
    return <div aria-hidden="true" className="flex min-h-72 w-full items-center justify-center text-night"><Visual /></div>;
}
