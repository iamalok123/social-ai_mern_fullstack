import { useEffect } from "react";

const setMeta = (selector: string, attribute: string, value: string) =>
    document.head.querySelector(selector)?.setAttribute(attribute, value);

/** Updates the tags declared in index.html for the current page. */
export function usePageMeta(title: string, description: string) {
    useEffect(() => {
        const url = `${window.location.origin}${window.location.pathname}`;
        document.title = title;
        setMeta('meta[name="description"]', "content", description);
        setMeta('meta[property="og:title"]', "content", title);
        setMeta('meta[property="og:description"]', "content", description);
        setMeta('meta[property="og:url"]', "content", url);
        setMeta('link[rel="canonical"]', "href", url);
        return () => {
            document.title = "Social AI";
        };
    }, [title, description]);
}
