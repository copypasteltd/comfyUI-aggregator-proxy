import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Route tools live in the persistent workspace header; their state and handlers
// stay with the editor that owns them. Portals preserve context and cleanup.
export const StudioToolbarContext = createContext<HTMLElement | null>(null);

export function StudioWorkspaceToolbar({ children }: { children: ReactNode }) {
    const target = useContext(StudioToolbarContext);
    return target ? createPortal(children, target) : null;
}
