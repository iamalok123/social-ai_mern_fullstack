import { useId, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { SIGNUP_PATH } from "../content/navigation";
import { ButtonLink, SubmitButton } from "../ui/Button";

/** Hands the email to the signup page in memory, so it never appears in the URL. */
export default function SignupForm() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const id = useId();

    if (user) return <ButtonLink to="/dashboard" size="lg">Open dashboard</ButtonLink>;

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
        navigate(SIGNUP_PATH, { state: { email } });
    };

    return (
        <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-lg flex-col gap-3 sm:flex-row">
            <label htmlFor={id} className="sr-only">Email address</label>
            <input
                id={id}
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="h-14 min-w-0 shrink-0 sm:flex-1 rounded-full border-2 border-outline bg-surface px-6 text-lg text-ink placeholder:text-muted"
            />
            <SubmitButton size="lg">Start free <ArrowRight className="size-5" aria-hidden="true" /></SubmitButton>
        </form>
    );
}
