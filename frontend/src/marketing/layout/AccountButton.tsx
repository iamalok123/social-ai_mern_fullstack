import { SIGNUP_PATH } from "../content/navigation";
import { ButtonLink } from "../ui/Button";

export default function AccountButton({ signedIn, className }: { signedIn: boolean; className?: string }) {
    return (
        <ButtonLink to={signedIn ? "/dashboard" : SIGNUP_PATH} className={className}>
            {signedIn ? "Open dashboard" : "Start free"}
        </ButtonLink>
    );
}
