import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { readDeskRoute, setDeskVisiblePreviews } from "./dsh/desk.js";
import Desk from "./dsh/index.jsx";
import "./desk.css";
import "./dsh/host-theme.css";
import "./dsh/integration.css";

export default function DeskPage() {
    const location = useLocation();
    useEffect(() => readDeskRoute(), [location.pathname, location.search]);
    useEffect(() => {
        const root = document.getElementById("studio-content")!;
        const visible = new Set<Element>(), observed = new Set<Element>();
        let frame = 0;
        const publish = () => setDeskVisiblePreviews([...new Set([...visible].filter(element => element.isConnected).map(element => (element as HTMLElement).dataset.card!))], !document.hidden);
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) visible.add(entry.target); else visible.delete(entry.target);
            }
            publish();
        }, { root, rootMargin: "256px" });
        const scan = () => {
            for (const element of observed) if (!element.isConnected) { observer.unobserve(element); visible.delete(element); observed.delete(element); }
            for (const element of root.querySelectorAll("[data-card]")) if (!observed.has(element)) { observed.add(element); observer.observe(element); }
            publish();
        };
        const mutation = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(scan); });
        mutation.observe(root, { childList: true, subtree: true });
        document.addEventListener("visibilitychange", publish); scan();
        return () => { cancelAnimationFrame(frame); observer.disconnect(); mutation.disconnect(); document.removeEventListener("visibilitychange", publish); setDeskVisiblePreviews([], false); };
    }, []);
    return <Desk />;
}
