import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Starts new pages at the top and follows links such as /#questions. */
export default function ScrollManager() {
    const { pathname, hash } = useLocation();
    useEffect(() => {
        const target = hash ? document.getElementById(hash.slice(1)) : null;
        if (target) target.scrollIntoView();
        else window.scrollTo({ top: 0, behavior: "instant" });
    }, [pathname, hash]);
    return null;
}
