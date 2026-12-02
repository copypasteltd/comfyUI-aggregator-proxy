import type { WriterTask } from "@/services/api/desk-writer";
import { create } from "zustand";
import { useSearchParams } from "react-router-dom";
import type { DeskMetricScope } from "@/lib/desk";
import { useEffect, useRef } from "react";

// Capture before the portal mounts. Conditional lazy drawers otherwise unmount
// while still open, so the underlying library cannot restore their trigger.
export function useDeskFocusReturn(open: boolean) {
    const previous = useRef(false), target = useRef<HTMLElement | null>(null);
    if (open && !previous.current) target.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previous.current = open;
    useEffect(() => {
        if (!open) return;
        const trigger = target.current;
        const route = location.pathname;
        return () => { const closingFocus = document.activeElement; requestAnimationFrame(() => { if (document.activeElement !== closingFocus && document.activeElement !== document.body) return; const destination = location.pathname === route && trigger?.isConnected ? trigger : document.getElementById("studio-content"); destination?.focus({ preventScroll: true }); }); };
    }, [open]);
}

export const deskViews = ["home", "content", "schedule", "insights", "styles"] as const;
export type DeskView = typeof deskViews[number];
export const useDeskUi = create<{ settings: boolean; customize: boolean; capture: boolean; assistant: boolean; media: boolean; details: boolean; mediaTarget?: string; assistantTask: WriterTask; assistantPrompt: string; metricScope?: DeskMetricScope }>(() => ({ settings: false, customize: false, capture: false, assistant: false, media: false, details: false, assistantTask: "produce", assistantPrompt: "" }));
export function useDeskRoute() {
    const [params, setParams] = useSearchParams();
    const candidate = params.get("view") as DeskView, view = deskViews.includes(candidate) ? candidate : "home";
    return { view, ideaId: params.get("idea") || "", setView: (next: DeskView) => setParams({ view: next }), openIdea: (id: string) => setParams({ view, idea: id }), closeIdea: () => setParams({ view }) };
}
