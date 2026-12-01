import { useDeskStore } from "@/stores/use-desk-store";
import type { DeskDocument, DeskIdea } from "@/services/desk-types";

// Event handlers expose write failures through the desk's shared error banner.
// Critical workflows await the store action directly and stop on failure.
export function updateDesk(change: (current: DeskDocument) => DeskDocument, undoable = true) { return useDeskStore.getState().update(change, undoable).catch(() => {}); }
export function changeDeskIdea(id: string, change: (idea: DeskIdea) => void) {
    return updateDesk((current) => { const idea = current.ideas.find((item) => item.id === id); if (idea) { change(idea); idea.updatedAt = new Date().toISOString(); } return current; });
}
