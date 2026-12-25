import { useState } from "react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../../api/axios";
import Button from "../ui/Button";
import { FIELD } from "../ui/styles";

const EMPTY = { current: "", next: "", repeat: "" };
const MIN_LENGTH = 6;

export default function PasswordForm() {
    const [values, setValues] = useState(EMPTY);
    const [visible, setVisible] = useState(false);
    const [saving, setSaving] = useState(false);

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        if (values.next !== values.repeat) {
            toast.error("The two new passwords are not the same.");
            return;
        }
        setSaving(true);
        try {
            await api.put(API_PATHS.AUTH.CHANGE_PASSWORD, { currentPassword: values.current, newPassword: values.next });
            toast.success("Password changed.");
            setValues(EMPTY);
        } catch (error) {
            toast.error(errorMessage(error, "The password could not be changed."));
        } finally {
            setSaving(false);
        }
    };

    const field = (name: keyof typeof EMPTY, label: string, autoComplete: string, minLength?: number) => (
        <label className="block font-semibold">
            <span className="mb-2 block">{label}</span>
            <input type={visible ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete} value={values[name]} onChange={(event) => setValues({ ...values, [name]: event.target.value })} className={`${FIELD} font-normal`} />
        </label>
    );

    return (
        <form onSubmit={save} className="max-w-md space-y-4">
            {field("current", "Current password", "current-password")}
            {field("next", `New password, at least ${MIN_LENGTH} characters`, "new-password", MIN_LENGTH)}
            {field("repeat", "New password again", "new-password", MIN_LENGTH)}
            <label className="flex items-center gap-2.5 text-[15px]"><input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} className="size-4.5 accent-[var(--mkt-accent)]" />Show passwords</label>
            <Button type="submit" loading={saving}>Change password</Button>
        </form>
    );
}
