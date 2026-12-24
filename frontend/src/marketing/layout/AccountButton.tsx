import { SIGNUP_PATH } from "../content/navigation";
import { ButtonLink } from "../ui/Button";

interface AccountButtonProps {
    signedIn: boolean;
    className?: string;
    size?: "md" | "lg";
}

export default function AccountButton({ signedIn, className, size }: AccountButtonProps) {
    return (
        <ButtonLink to={signedIn ? "/dashboard" : SIGNUP_PATH} className={className} size={size}>
            {signedIn ? "Open dashboard" : "Start free"}
        </ButtonLink>
    );
}
