import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { sortBySize } from "../../utils/mediaLimits";
import { uploadError, uploadMedia } from "../../utils/uploadMedia";

interface IdeaImagesProps {
    images: string[];
    onChange: (images: string[]) => void;
    onBusyChange: (busy: boolean) => void;
}

export default function IdeaImages({ images, onChange, onBusyChange }: IdeaImagesProps) {
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);

    const upload = async (files: FileList | null) => {
        const picked = Array.from(files ?? []).filter((file) => file.type.startsWith("image/"));
        if (picked.length === 0) {
            if (files?.length) toast.error("Only pictures can be added to an idea.");
            return;
        }
        const { accepted: pictures, problem } = sortBySize(picked);
        if (problem) toast.error(problem);
        if (pictures.length === 0) return;
        setUploading(true);
        onBusyChange(true);
        const added: string[] = [];
        try {
            for (const picture of pictures) {
                added.push(...(await uploadMedia([picture], () => {})));
            }
        } catch (error) {
            toast.error(uploadError(error));
        } finally {
            if (added.length > 0) onChange([...images, ...added]);
            setUploading(false);
            onBusyChange(false);
        }
    };

    return (
        <div className="flex flex-wrap gap-2.5">
            {images.map((image, index) => (
                <div key={image} className="relative">
                    <img src={image} alt="" className="size-22 rounded-xl border border-line object-cover" />
                    <button type="button" aria-label={`Remove picture ${index + 1}`} onClick={() => onChange(images.filter((_, position) => position !== index))} className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border-2 border-outline bg-surface hover:bg-pop-coral hover:text-night"><X className="size-3.5" /></button>
                </div>
            ))}
            <label
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files); }}
                className={`flex h-22 min-w-22 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-[15px] font-semibold text-muted focus-within:border-outline hover:border-outline hover:text-ink ${dragging ? "border-outline bg-pop-sun/25" : "border-line"}`}
            >
                <ImagePlus className={`size-5 ${uploading ? "animate-pulse" : ""}`} aria-hidden="true" />
                {uploading ? "Uploading" : "Add pictures"}
                <input type="file" accept="image/*" multiple disabled={uploading} className="sr-only" onChange={(event) => { void upload(event.target.files); event.target.value = ""; }} />
            </label>
        </div>
    );
}
