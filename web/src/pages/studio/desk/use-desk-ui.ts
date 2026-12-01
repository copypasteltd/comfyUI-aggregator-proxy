import type { WriterTask } from "@/services/api/desk-writer";
import { create } from "zustand";
import { useSearchParams } from "react-router-dom";

export const deskViews = ["home", "content", "schedule", "insights", "styles"] as const;
export type DeskView = typeof deskViews[number];
export const useDeskUi = create<{ settings: boolean; customize: boolean; capture: boolean; assistant: boolean; media: boolean; assistantTask: WriterTask; assistantPrompt: string }>(() => ({ settings: false, customize: false, capture: false, assistant: false, media: false, assistantTask: "produce", assistantPrompt: "" }));
export function useDeskRoute() {
    const [params, setParams] = useSearchParams();
    const candidate = params.get("view") as DeskView, view = deskViews.includes(candidate) ? candidate : "home";
    return { view, ideaId: params.get("idea") || "", setView: (next: DeskView) => setParams({ view: next }), openIdea: (id: string) => setParams({ view, idea: id }), closeIdea: () => setParams({ view }) };
}
